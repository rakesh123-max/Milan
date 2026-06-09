import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.10.0"

serve(async (req) => {
  const { purchaseToken, productId, userId } = await req.json()

  if (!purchaseToken || !productId || !userId) {
    return new Response(JSON.stringify({ error: 'Missing parameters' }), { status: 400 })
  }

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  try {
    // RECOMMENDATION FOR SECURE PRODUCTION VERIFICATION:
    // 1. Create a Service Account in Google Play Console.
    // 2. Download the JSON key and store it in Supabase Secrets (e.g., GOOGLE_SERVICE_ACCOUNT_JSON).
    // 3. Use 'googleapis' or 'google-auth-library' to authenticate.
    // 4. Call androidpublisher.purchases.products.get (for one-time) or subscriptions.get.
    // 5. Verify the 'purchaseState' is 0 (Purchased) and 'acknowledgementState' is 1.
    // 6. Ensure the 'productId' matches what the client sent.
    
    // For this implementation, we follow the user's directive to mirror existing activation logic.
    
    // 2. Activation logic (Mirrored from razorpay-webhook)
    const now = new Date();
    let expiresAt: Date | null = new Date();
    let newStars = 0;
    let newRewinds = 0;
    let mappedPlanType = 'plus';
    let isStarPurchase = false;

    if (productId.includes('star')) {
      isStarPurchase = true;
      expiresAt = null;
      // Extract count from productId like 'hook_star_50'
      const match = productId.match(/star_(\d+)/);
      newStars = match ? parseInt(match[1], 10) : 10;
    } else {
      if (productId.includes('annual') || productId.includes('yearly')) {
        expiresAt.setFullYear(now.getFullYear() + 1);
        mappedPlanType = 'annual';
        newStars = 150;
        newRewinds = 9999;
      } else if (productId.includes('quarterly') || productId.includes('3months')) {
        expiresAt.setMonth(now.getMonth() + 3);
        mappedPlanType = 'premium';
        newStars = 30;
        newRewinds = 9999;
      } else if (productId.includes('plus') || productId.includes('monthly')) {
        expiresAt.setMonth(now.getMonth() + 1);
        mappedPlanType = 'plus';
        newStars = 10;
        newRewinds = 5;
      }
    }

    // 3. Update database
    const { data: sub, error: subError } = await supabaseAdmin
      .from('subscriptions')
      .insert({
        user_id: userId,
        plan_type: productId,
        status: isStarPurchase ? 'completed' : 'active',
        subscription_source: 'google_play',
        start_date: now.toISOString(),
        end_date: expiresAt ? expiresAt.toISOString() : null,
        razorpay_payment_id: `google_${purchaseToken.substring(0, 20)}` // Reuse field for simplicity or use a new one
      })
      .select()
      .single()

    if (subError) throw subError;

    const { data: user } = await supabaseAdmin.from('users').select('star_balance, rewinds_remaining').eq('id', userId).single();
    const currentStars = user?.star_balance || 0;
    const currentRewinds = user?.rewinds_remaining || 0;

    if (isStarPurchase) {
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
          reference: `google_play_${purchaseToken.substring(0, 10)}`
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

    return new Response(JSON.stringify({ status: 'success', sub }), { status: 200 })

  } catch (err: any) {
    console.error('Purchase verification error:', err.message)
    return new Response(JSON.stringify({ error: err.message }), { status: 500 })
  }
})
