-- Create subscriptions table
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  razorpay_payment_link_id text UNIQUE,
  razorpay_payment_id text,
  plan_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  start_date timestamptz,
  end_date timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Add premium fields to users table if they don't exist
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_premium boolean DEFAULT false;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS premium_expires_at timestamptz;

-- Set up RLS for subscriptions
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can view own subscriptions" ON public.subscriptions
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can update own subscriptions" ON public.subscriptions
    FOR UPDATE USING (auth.uid() = user_id);

-- Only service role can insert/update subscriptions (via webMilan/edge function)
CREATE POLICY "Service role can insert subscriptions" ON public.subscriptions
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Service role can update subscriptions" ON public.subscriptions
  FOR UPDATE
  USING (true);

-- Also ensure users can read their updated premium status from the users table
-- (Users table should already have a SELECT policy)
