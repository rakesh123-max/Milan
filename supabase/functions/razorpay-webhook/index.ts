import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.10.0"

async function calculateHMAC(payload: string, secret: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const hashArray = Array.from(new Uint8Array(signatureBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  try {
    const rawBody = await req.text()
    const signature = req.headers.get('x-razorpay-signature')
    
    if (!signature) {
      return new Response('Missing signature', { status: 400 })
    }

    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')
    if (!webhookSecret) {
      console.error('RAZORPAY_WEBHOOK_SECRET not configured')
      return new Response('Server Error', { status: 500 })
    }

    const expectedSignature = await calculateHMAC(rawBody, webhookSecret)

    if (expectedSignature !== signature) {
      console.error('Invalid signature')
      return new Response('Invalid signature', { status: 400 })
    }

    const payload = JSON.parse(rawBody)
    const event = payload.event

    if (event === 'payment_link.paid') {
      const paymentLinkObj = payload.payload.payment_link.entity
      const paymentLinkId = paymentLinkObj.id
      const paymentId = paymentLinkObj.payment_id

      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      )

      // Fetch the subscription linked to this payment link
      const { data: sub, error: subError } = await supabaseAdmin
        .from('subscriptions')
        .select('user_id, plan_type')
        .eq('razorpay_payment_link_id', paymentLinkId)
        .single()

      if (subError || !sub) {
        console.error('Subscription not found for link:', paymentLinkId)
        return new Response('Subscription not found', { status: 404 })
      }

      const userId = sub.user_id
      const planType = sub.plan_type
      
      // Calculate expiration date based on plan
      const now = new Date();
      let expiresAt: Date | null = new Date();
      let newStars = 0;
      let newRewinds = 0;
      let mappedPlanType = 'plus';
      let isStarPurchase = false;

      if (planType.startsWith('star_')) {
        isStarPurchase = true;
        expiresAt = null;
        newStars = parseInt(planType.replace('star_', ''), 10) || 0;
      } else {
        if (planType.includes('yearly') || planType === 'premium_yearly') {
          expiresAt.setFullYear(now.getFullYear() + 1);
          mappedPlanType = 'annual';
          newStars = 150;
          newRewinds = 9999;
        } else if (planType.includes('3months') || planType === 'premium_quarterly') {
          expiresAt.setMonth(now.getMonth() + 3);
          mappedPlanType = 'premium';
          newStars = 30;
          newRewinds = 9999;
        } else if (planType === 'plus_monthly') {
          expiresAt.setMonth(now.getMonth() + 1);
          mappedPlanType = 'plus';
          newStars = 10;
          newRewinds = 5;
        } else {
          // Fallback legacy support
          expiresAt.setMonth(now.getMonth() + 1);
          if (planType.includes('classic')) {
            mappedPlanType = 'plus';
            newStars = 10;
            newRewinds = 5;
          } else if (planType.includes('elite') || planType.includes('gold')) {
            mappedPlanType = 'premium';
            newStars = 30;
            newRewinds = 9999;
          } else {
            mappedPlanType = 'annual';
            newStars = 150;
            newRewinds = 9999;
          }
        }
      }

      // Update subscription
      await supabaseAdmin
        .from('subscriptions')
        .update({
          status: isStarPurchase ? 'completed' : 'active',
          razorpay_payment_id: paymentId,
          start_date: now.toISOString(),
          end_date: expiresAt ? expiresAt.toISOString() : null
        })
        .eq('razorpay_payment_link_id', paymentLinkId)

      // Fetch user to add credits
      const { data: user } = await supabaseAdmin.from('users').select('star_balance, rewinds_remaining').eq('id', userId).single();
      const currentStars = user?.star_balance || 0;
      const currentRewinds = user?.rewinds_remaining || 0;

      // Update user
      if (isStarPurchase) {
        // Just credit stars, do not modify premium subscription status
        await supabaseAdmin
          .from('users')
          .update({
            star_balance: currentStars + newStars
          })
          .eq('id', userId)

        // Record the transaction in star_transactions
        await supabaseAdmin
          .from('star_transactions')
          .insert({
            user_id: userId,
            amount: newStars,
            transaction_type: 'purchase',
            reference: paymentLinkId
          })
      } else {
        // Update user to premium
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

      return new Response(JSON.stringify({ status: 'success' }), { status: 200 })
    }

    return new Response(JSON.stringify({ status: 'ignored' }), { status: 200 })
  } catch (error: any) {
    console.error('Webhook error:', error.message)
    return new Response('Webhook Error', { status: 400 })
  }
})
