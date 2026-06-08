-- monetization-schema.sql
-- Run this script to enhance the schema for monetization, stars, and AI features

-- 1. Extend the users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS star_balance int DEFAULT 0;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS rewinds_remaining int DEFAULT 0;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS boosts_remaining int DEFAULT 0;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS boost_start_time timestamptz;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS boost_end_time timestamptz;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS premium_plan_type text DEFAULT 'free'; -- free, plus, premium, annual
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS likes_today int DEFAULT 0;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_like_date date;

-- 2. Create star_transactions table
CREATE TABLE IF NOT EXISTS public.star_transactions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    amount int NOT NULL, -- positive for purchase, negative for usage
    transaction_type text NOT NULL, -- 'purchase', 'super_like', 'refund'
    reference text, -- e.g., razorpay order ID or swiped user ID
    created_at timestamptz DEFAULT now()
);

-- Enable RLS for star_transactions
ALTER TABLE public.star_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own star transactions" ON public.star_transactions;
CREATE POLICY "Users can view own star transactions" ON public.star_transactions
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert star usage transactions" ON public.star_transactions;
CREATE POLICY "Users can insert star usage transactions" ON public.star_transactions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 3. Create ai_usage_logs table
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    feature_type text NOT NULL, -- 'starter', 'reply_suggestion', 'chat_analysis'
    prompt_tokens int DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

-- Enable RLS for ai_usage_logs
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own ai logs" ON public.ai_usage_logs;
CREATE POLICY "Users can view own ai logs" ON public.ai_usage_logs
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can insert ai logs" ON public.ai_usage_logs;
CREATE POLICY "Service role can insert ai logs" ON public.ai_usage_logs
    FOR INSERT WITH CHECK (true);

-- 4. Create boost_history table (optional but good for tracking)
CREATE TABLE IF NOT EXISTS public.boost_history (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    start_time timestamptz DEFAULT now(),
    end_time timestamptz,
    created_at timestamptz DEFAULT now()
);

-- Enable RLS for boost_history
ALTER TABLE public.boost_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own boost history" ON public.boost_history;
CREATE POLICY "Users can view own boost history" ON public.boost_history
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert boost history" ON public.boost_history;
CREATE POLICY "Users can insert boost history" ON public.boost_history
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 5. Modify subscriptions table to include more details
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS subscription_source text DEFAULT 'razorpay';
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS renewal_status text DEFAULT 'active';
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Update existing trigger or add function for updated_at
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_subscriptions_modtime ON public.subscriptions;
CREATE TRIGGER update_subscriptions_modtime
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- Update realtime publications to include the new tables if necessary
ALTER PUBLICATION supabase_realtime ADD TABLE star_transactions;
