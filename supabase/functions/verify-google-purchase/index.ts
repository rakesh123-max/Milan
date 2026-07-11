import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.10.0"
import { google } from "npm:googleapis@126.0.0"

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' } })
  }

  const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };

  try {
    const { purchaseToken, productId, userId, packageName = 'com.Milan.android' } = await req.json()

    if (!purchaseToken || !productId || !userId) {
      return new Response(JSON.stringify({ error: 'Missing parameters' }), { status: 400, headers })
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )
    
    // 1. Check for replay attack
    const { data: existingLog } = await supabaseAdmin
      .from('purchase_logs')
      .select('id, status')
      .eq('purchase_token', purchaseToken)
      .single()
      
    if (existingLog && existingLog.status === 'success') {
       return new Response(JSON.stringify({ error: 'Purchase token already processed' }), { status: 400, headers })
    }

    // 2. Authenticate Google Play Developer API
    const serviceAccountJson = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON');
    if (!serviceAccountJson) {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON secret is not set.');
    }

    const credentials = JSON.parse(serviceAccountJson);
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    const playDeveloper = google.androidpublisher({
      version: 'v3',
      auth: auth,
    });

    let googleResponse;
    let isStarPurchase = productId.includes('star') || productId.includes('Star');
    
    if (isStarPurchase) {
       // Consumable (in-app product)
       const res = await playDeveloper.purchases.products.get({
         packageName,
         productId,
         token: purchaseToken
       });
       googleResponse = res.data;
       
       if (googleResponse.purchaseState !== 0) { // 0 = Purchased
         throw new Error(`Product purchase state is not valid: ${googleResponse.purchaseState}`);
       }
    } else {
       // Subscription
       const res = await playDeveloper.purchases.subscriptions.get({
         packageName,
         subscriptionId: productId,
         token: purchaseToken
       });
       googleResponse = res.data;
       
       // Note: paymentState 1 = Payment received. We will accept if it didn't throw an error and is valid.
    }

    // Log the verification attempt
    const { data: logData, error: logError } = await supabaseAdmin.from('purchase_logs').insert({
       user_id: userId,
       purchase_token: purchaseToken,
       order_id: googleResponse.orderId,
       product_id: productId,
       platform: 'google',
       status: 'success',
       google_response: googleResponse
    }).select().single();

    // 3. Update Database based on purchase
    const now = new Date();
    let expiresAt: Date | null = new Date();
    let newStars = 0;
    let newRewinds = 0;
    let mappedPlanType = 'plus';

    if (isStarPurchase) {
      expiresAt = null;
      const match = productId.match(/star_(\d+)/i) || productId.match(/(\d+)_stars/i);
      newStars = match ? parseInt(match[1], 10) : 10;
    } else {
      if (productId.includes('annual') || productId.includes('yearly')) {
        expiresAt = googleResponse.expiryTimeMillis ? new Date(parseInt(googleResponse.expiryTimeMillis)) : new Date(now.setFullYear(now.getFullYear() + 1));
        mappedPlanType = 'annual';
        newStars = 150;
        newRewinds = 9999;
      } else if (productId.includes('quarterly') || productId.includes('3months')) {
        expiresAt = googleResponse.expiryTimeMillis ? new Date(parseInt(googleResponse.expiryTimeMillis)) : new Date(now.setMonth(now.getMonth() + 3));
        mappedPlanType = 'premium';
        newStars = 30;
        newRewinds = 9999;
      } else if (productId.includes('plus') || productId.includes('monthly')) {
        expiresAt = googleResponse.expiryTimeMillis ? new Date(parseInt(googleResponse.expiryTimeMillis)) : new Date(now.setMonth(now.getMonth() + 1));
        mappedPlanType = 'plus';
        newStars = 10;
        newRewinds = 5;
      }
    }

    // Insert or Update Subscriptions
    const { data: sub, error: subError } = await supabaseAdmin
      .from('subscriptions')
      .insert({
        user_id: userId,
        plan_type: productId,
        status: isStarPurchase ? 'completed' : 'active',
        subscription_source: 'google_play',
        start_date: googleResponse.startTimeMillis ? new Date(parseInt(googleResponse.startTimeMillis)).toISOString() : now.toISOString(),
        end_date: expiresAt ? expiresAt.toISOString() : null,
        purchase_token: purchaseToken,
        order_id: googleResponse.orderId,
        platform: 'google',
        original_response: googleResponse,
        razorpay_payment_id: googleResponse.orderId || `google_${purchaseToken.substring(0, 20)}` 
      }) 
      .select()
      .single()

    if (subError && subError.code !== '23505') { // Ignore unique violation if we already have it
       console.error('Subscription insert error:', subError);
    }

    const { data: user } = await supabaseAdmin.from('users').select('star_balance, rewinds_remaining').eq('id', userId).single();
    const currentStars = user?.star_balance || 0;
    const currentRewinds = user?.rewinds_remaining || 0;

    if (isStarPurchase) {
      // Check if product is already acknowledged. If not, acknowledge it.
      if (googleResponse.acknowledgementState === 0) {
        await playDeveloper.purchases.products.acknowledge({
          packageName,
          productId,
          token: purchaseToken
        });
      }

      await supabaseAdmin
        .from('users')
        .update({
          star_balance: currentStars + newStars
        })
        .eq('id', userId)

      await supabaseAdmin
        .from('star_transactions')
        .insert({
          user_id: userId,
          amount: newStars,
          transaction_type: 'purchase',
          reference: googleResponse.orderId || `google_play_${purchaseToken.substring(0, 10)}`
        })
    } else {
      await supabaseAdmin
        .from('users')
        .update({
          is_premium: true,
          premium_plan_type: mappedPlanType,
          premium_expires_at: expiresAt ? expiresAt.toISOString() : null,
          star_balance: currentStars + newStars,
          rewinds_remaining: mappedPlanType === 'premium' || mappedPlanType === 'annual' ? 9999 : currentRewinds + newRewinds
        })
        .eq('id', userId)
    }

    return new Response(JSON.stringify({ status: 'success', sub, googleResponse }), { status: 200, headers })

  } catch (err: any) {
    console.error('Purchase verification error:', err.message)
    
    // Log failure if possible
    try {
      const { purchaseToken, productId, userId } = await req.clone().json();
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      )
      await supabaseAdmin.from('purchase_logs').insert({
         user_id: userId,
         purchase_token: purchaseToken,
         product_id: productId,
         platform: 'google',
         status: 'failed',
         google_response: { error: err.message }
      });
    } catch(e) {}
    
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers })
  }
})
