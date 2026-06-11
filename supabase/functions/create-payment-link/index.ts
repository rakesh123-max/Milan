import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.10.0"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const authHeader = req.headers.get('Authorization') || ''
    const token = authHeader.replace('Bearer ', '').trim()

    let user: any = null
    let userError: any = null

    if (token) {
      const { data: { user: u }, error: err } = await supabaseClient.auth.getUser(token)
      user = u
      userError = err
    }

    if (!user) {
      const { data: { user: u }, error: err } = await supabaseClient.auth.getUser()
      user = u
      userError = err
    }

    if (userError || !user) {
      const tokenStatus = req.headers.get('Authorization') ? 'Token Provided' : 'No Token'
      throw new Error(`Unauthorized: ${userError?.message || 'No user found'} | ${tokenStatus}`)
    }

    const { plan_type, coupon_code, redirect_url } = await req.json()

    let baseAmount = 0
    let planName = ''
    if (plan_type === 'classic_monthly') { baseAmount = 249900; planName = 'Classic Monthly' }
    else if (plan_type === 'classic_yearly') { baseAmount = 199900; planName = 'Classic Yearly' }
    else if (plan_type === 'elite_monthly') { baseAmount = 799900; planName = 'Elite Monthly' }
    else if (plan_type === 'elite_yearly') { baseAmount = 639900; planName = 'Elite Yearly' }
    else if (plan_type === 'gold_monthly') { baseAmount = 499900; planName = 'Gold Monthly' }
    else if (plan_type === 'gold_yearly') { baseAmount = 399900; planName = 'Gold Yearly' }
    else if (plan_type === 'plus_monthly') { baseAmount = 19900; planName = 'Classic Plus' }
    else if (plan_type === 'premium_quarterly') { baseAmount = 49900; planName = 'Elite Premium (3 Months)' }
    else if (plan_type === 'premium_yearly') { baseAmount = 149900; planName = 'Elite Premium (1 Year)' }
    else if (plan_type === 'star_5') { baseAmount = 4900; planName = '5 Star Pack' }
    else if (plan_type === 'star_10') { baseAmount = 8900; planName = '10 Star Pack' }
    else if (plan_type === 'star_20') { baseAmount = 16900; planName = '20 Star Pack' }
    else if (plan_type === 'star_50') { baseAmount = 39900; planName = '50 Star Pack' }
    else { throw new Error(`Invalid plan type: ${plan_type}`) }

    // Apply Coupon
    let amount = baseAmount
    if (coupon_code) {
      const code = coupon_code.toUpperCase().trim()
      if (code === 'WELCOME20') {
        amount = Math.round(baseAmount * 0.8)
      } else if (code === 'Milan50') {
        if (plan_type.startsWith('star_')) {
          throw new Error('Milan50 coupon is not applicable for star packs')
        }
        amount = Math.round(baseAmount * 0.5)
      } else if (code === 'ROYAL100') {
        amount = Math.max(100, baseAmount - 10000)
      } else {
        throw new Error('Invalid coupon code')
      }
    }

    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')

    if (!razorpayKeyId || !razorpayKeySecret) {
      throw new Error('Razorpay keys not configured in Supabase Secrets')
    }

    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`)

    const payload = {
      amount,
      currency: "INR",
      accept_partial: false,
      description: `Milan Premium - ${planName}`,
      customer: {
        name: user.user_metadata?.full_name || 'Milan User',
        email: user.email || 'user@Milanapp.com',
      },
      options: {
        checkout: {
          config_id: "config_Sy153wrnHpt0XR"
        }
      },
      notify: {
        sms: false,
        email: !!user.email
      },
      reminder_enable: false,
      callback_url: redirect_url || "Milan-matchmaker://payment-complete",
      callback_method: "get"
    }

    const response = await fetch('https://api.razorpay.com/v1/payment_links', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${basicAuth}`
      },
      body: JSON.stringify(payload)
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('Razorpay Error:', data)
      throw new Error(data.error?.description || 'Failed to create payment link')
    }

    // Insert pending subscription record using a Service Role Client to bypass RLS if needed
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { error: dbError } = await supabaseAdmin
      .from('subscriptions')
      .insert({
        user_id: user.id,
        razorpay_payment_link_id: data.id,
        plan_type,
        status: 'pending'
      })

    if (dbError) {
      console.error('DB Insert Error:', dbError)
      throw new Error(`Failed to save subscription record: ${dbError.message} (code: ${dbError.code})`)
    }

    return new Response(
      JSON.stringify({ short_url: data.short_url, id: data.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (error: any) {
    console.error('Edge Function Error:', error.message)
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 },
    )
  }
})
