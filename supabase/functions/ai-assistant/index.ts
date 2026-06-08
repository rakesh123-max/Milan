import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.10.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Unauthorized: No Authorization header provided');
    const token = authHeader.replace('Bearer ', '');

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError || !user) throw new Error(`Unauthorized: ${userError?.message || 'No user found'}`);

    const { feature_type, context } = await req.json();

    // Check premium status
    const { data: profile } = await supabaseClient
      .from('users')
      .select('premium_plan_type')
      .eq('id', user.id)
      .single();

    if (!profile || profile.premium_plan_type === 'free') {
      throw new Error('This AI feature requires a Premium plan.');
    }

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiKey) throw new Error('Gemini API key not configured');

    let prompt = '';
    
    if (feature_type === 'starter') {
      prompt = `Act as an expert dating coach. Based on this user profile context: ${JSON.stringify(context)}. Generate a charming, respectful, and culturally appropriate conversation starter (max 2 sentences) for a Marwadi dating app. Do not include quotes or pleasantries, just the message.`;
    } else if (feature_type === 'reply_suggestion') {
      prompt = `Act as an expert dating coach. Here is the recent chat history: ${JSON.stringify(context)}. Suggest 3 short, engaging, and culturally appropriate replies for the user. Separate the 3 suggestions with a newline character. Do not include any other text.`;
    } else {
      throw new Error('Invalid feature type');
    }

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Gemini Error:', errText);
      throw new Error('Failed to generate AI response');
    }

    const data = await res.json();
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Log AI usage using service role to bypass RLS
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    await supabaseAdmin.from('ai_usage_logs').insert({
      user_id: user.id,
      feature_type: feature_type,
      prompt_tokens: generatedText.length // naive estimation
    });

    return new Response(JSON.stringify({ result: generatedText.trim() }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    console.error('AI Assistant Error:', error);
    return new Response(JSON.stringify({ error: error.message || 'Unknown error occurred' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  }
});
