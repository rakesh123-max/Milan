-- MILAN Dynamic Pricing System Migration



-- 1. Subscription Plans Table
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_key text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  price numeric NOT NULL,
  original_price numeric,
  billing_cycle text NOT NULL,
  offer_title text,
  offer_description text,
  discount_percentage integer DEFAULT 0,
  is_popular boolean DEFAULT false,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  features jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS for Subscription Plans
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on subscription_plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Allow admin all on subscription_plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Allow admin update on subscription_plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Allow admin insert on subscription_plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Allow admin delete on subscription_plans" ON public.subscription_plans;

CREATE POLICY "Allow public read on subscription_plans" ON public.subscription_plans FOR SELECT USING (true);
CREATE POLICY "Allow admin update on subscription_plans" ON public.subscription_plans FOR UPDATE USING (auth.uid() IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "Allow admin insert on subscription_plans" ON public.subscription_plans FOR INSERT WITH CHECK (auth.uid() IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "Allow admin delete on subscription_plans" ON public.subscription_plans FOR DELETE USING (auth.uid() IN (SELECT user_id FROM public.admin_users));

-- Seed Data for Subscription Plans
INSERT INTO public.subscription_plans (plan_key, name, description, price, billing_cycle, sort_order, features) VALUES
('Milan_plus_monthly', 'Plus', 'Basic premium features.', 199, 'month', 1, '[
  {"text": "Unlimited Likes", "active": true, "highlighted": false},
  {"text": "10 Stars per month", "active": true, "highlighted": false},
  {"text": "5 Rewinds per month", "active": true, "highlighted": false},
  {"text": "Location Filter", "active": true, "highlighted": false},
  {"text": "Premium Theme Pack", "active": true, "highlighted": false},
  {"text": "Premium Badge", "active": true, "highlighted": false}
]'::jsonb),
('Milan_premium_quarterly', 'Premium', 'The gold standard in matchmaking.', 499, '3 Months', 2, '[
  {"text": "Everything in Plus", "active": true, "highlighted": true},
  {"text": "30 Stars per month", "active": true, "highlighted": false},
  {"text": "Unlimited Rewinds", "active": true, "highlighted": false},
  {"text": "Location Change", "active": true, "highlighted": false},
  {"text": "AI Chat Assistant", "active": true, "highlighted": false},
  {"text": "AI Conversation Starters", "active": true, "highlighted": false},
  {"text": "Visibility Score Boost", "active": true, "highlighted": false},
  {"text": "Premium Theme Pack", "active": true, "highlighted": false},
  {"text": "Premium Badge", "active": true, "highlighted": false}
]'::jsonb),
('Milan_premium_annual', 'Premium Annual', 'Maximum value and features.', 1499, 'year', 3, '[
  {"text": "Everything in Premium", "active": true, "highlighted": true},
  {"text": "50 Stars per month", "active": true, "highlighted": false},
  {"text": "Increased Visibility Boosts", "active": true, "highlighted": false},
  {"text": "Exclusive Theme Pack", "active": true, "highlighted": false},
  {"text": "Early Access Features", "active": true, "highlighted": false},
  {"text": "Premium Annual Badge", "active": true, "highlighted": false}
]'::jsonb)
ON CONFLICT (plan_key) DO NOTHING;

UPDATE public.subscription_plans SET is_popular = true, offer_title = '🔥 MOST POPULAR' WHERE plan_key = 'Milan_premium_quarterly';
UPDATE public.subscription_plans SET offer_title = '👑 BEST VALUE', original_price = 1996 WHERE plan_key = 'Milan_premium_annual';


-- 2. Star Packages Table
CREATE TABLE IF NOT EXISTS public.star_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  stars integer NOT NULL,
  price numeric NOT NULL,
  original_price numeric,
  offer_title text,
  discount_percentage integer DEFAULT 0,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- RLS for Star Packages
ALTER TABLE public.star_packages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on star_packages" ON public.star_packages;
DROP POLICY IF EXISTS "Allow admin all on star_packages" ON public.star_packages;
DROP POLICY IF EXISTS "Allow admin update on star_packages" ON public.star_packages;
DROP POLICY IF EXISTS "Allow admin insert on star_packages" ON public.star_packages;
DROP POLICY IF EXISTS "Allow admin delete on star_packages" ON public.star_packages;

CREATE POLICY "Allow public read on star_packages" ON public.star_packages FOR SELECT USING (true);
CREATE POLICY "Allow admin update on star_packages" ON public.star_packages FOR UPDATE USING (auth.uid() IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "Allow admin insert on star_packages" ON public.star_packages FOR INSERT WITH CHECK (auth.uid() IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "Allow admin delete on star_packages" ON public.star_packages FOR DELETE USING (auth.uid() IN (SELECT user_id FROM public.admin_users));

-- Seed Data for Star Packages
INSERT INTO public.star_packages (name, stars, price, sort_order) VALUES
('5 Stars Pack', 5, 49, 1),
('10 Stars Pack', 10, 89, 2),
('20 Stars Pack', 20, 169, 3),
('50 Stars Pack', 50, 399, 4);
UPDATE public.star_packages SET offer_title = 'Most Popular' WHERE stars = 20;
UPDATE public.star_packages SET offer_title = 'Best Value' WHERE stars = 50;


-- 3. App Config Table
CREATE TABLE IF NOT EXISTS public.app_config (
  config_key text PRIMARY KEY,
  config_value jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- RLS for App Config
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on app_config" ON public.app_config;
DROP POLICY IF EXISTS "Allow admin all on app_config" ON public.app_config;
DROP POLICY IF EXISTS "Allow admin update on app_config" ON public.app_config;
DROP POLICY IF EXISTS "Allow admin insert on app_config" ON public.app_config;
DROP POLICY IF EXISTS "Allow admin delete on app_config" ON public.app_config;

CREATE POLICY "Allow public read on app_config" ON public.app_config FOR SELECT USING (true);
CREATE POLICY "Allow admin update on app_config" ON public.app_config FOR UPDATE USING (auth.uid() IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "Allow admin insert on app_config" ON public.app_config FOR INSERT WITH CHECK (auth.uid() IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "Allow admin delete on app_config" ON public.app_config FOR DELETE USING (auth.uid() IN (SELECT user_id FROM public.admin_users));

-- Seed Data for App Config
INSERT INTO public.app_config (config_key, config_value) VALUES
('features_enabled', '{"boost": true, "ai_chat": true, "rewind": true, "maintenance_mode": false}'::jsonb),
('launch_banner', '{"show": false, "title": "Welcome to Hook!", "subtitle": "Find your soulmate today."}'::jsonb)
ON CONFLICT DO NOTHING;

-- 4. Permissions Setup
GRANT ALL ON public.subscription_plans TO authenticated;
GRANT ALL ON public.star_packages TO authenticated;
GRANT ALL ON public.app_config TO authenticated;

DROP POLICY IF EXISTS "Allow admins to read admin_users" ON public.admin_users;
CREATE POLICY "Allow admins to read admin_users" ON public.admin_users FOR SELECT USING (auth.uid() = user_id);
