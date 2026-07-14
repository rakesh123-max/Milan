-- Monetization Enhancements

-- 1. Create purchase_logs table
CREATE TABLE IF NOT EXISTS public.purchase_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    purchase_token text NOT NULL,
    order_id text,
    product_id text NOT NULL,
    platform text NOT NULL, -- 'google', 'apple', 'stripe', 'razorpay'
    status text NOT NULL, -- 'success', 'failed', 'pending', 'refunded', 'expired'
    google_response jsonb,
    created_at timestamptz DEFAULT now()
);

-- Enable RLS for purchase_logs
ALTER TABLE public.purchase_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own purchase logs" ON public.purchase_logs;
CREATE POLICY "Users can view own purchase logs" ON public.purchase_logs
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can insert purchase logs" ON public.purchase_logs;
CREATE POLICY "Service role can insert purchase logs" ON public.purchase_logs
    FOR ALL USING (auth.uid() IN (SELECT user_id FROM public.admin_users) OR current_setting('role', true) = 'service_role');


-- 2. Create offers table
CREATE TABLE IF NOT EXISTS public.offers (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    title text NOT NULL,
    description text,
    discount_percentage integer DEFAULT 0,
    valid_from timestamptz DEFAULT now(),
    valid_until timestamptz,
    is_active boolean DEFAULT true,
    applicable_plans text[], -- array of plan_keys
    created_at timestamptz DEFAULT now()
);

ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on offers" ON public.offers;
CREATE POLICY "Allow public read on offers" ON public.offers FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow admin all on offers" ON public.offers;
CREATE POLICY "Allow admin all on offers" ON public.offers FOR ALL USING (auth.uid() IN (SELECT user_id FROM public.admin_users));


-- 3. Create coupon_codes table
CREATE TABLE IF NOT EXISTS public.coupon_codes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    code text UNIQUE NOT NULL,
    discount_percentage integer,
    discount_amount numeric,
    max_uses integer DEFAULT 1,
    times_used integer DEFAULT 0,
    valid_from timestamptz DEFAULT now(),
    valid_until timestamptz,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now()
);

ALTER TABLE public.coupon_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated read on coupon_codes" ON public.coupon_codes;
CREATE POLICY "Allow authenticated read on coupon_codes" ON public.coupon_codes FOR SELECT USING (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Allow admin all on coupon_codes" ON public.coupon_codes;
CREATE POLICY "Allow admin all on coupon_codes" ON public.coupon_codes FOR ALL USING (auth.uid() IN (SELECT user_id FROM public.admin_users));


-- 4. Alter subscriptions table
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS purchase_token text;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS order_id text;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS platform text DEFAULT 'google'; -- 'google', 'apple', 'stripe', 'razorpay'
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS original_response jsonb;
