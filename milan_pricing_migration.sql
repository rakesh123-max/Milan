-- MILAN Dynamic Pricing System Migration

-- 0. Ensure Admin Role Column Exists
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role text DEFAULT 'user';

-- 1. Subscription Plans Table
CREATE TABLE public.subscription_plans (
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
CREATE POLICY "Allow public read on subscription_plans" ON public.subscription_plans FOR SELECT USING (true);
CREATE POLICY "Allow admin all on subscription_plans" ON public.subscription_plans USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

-- Seed Data for Subscription Plans
INSERT INTO public.subscription_plans (plan_key, name, price, billing_cycle, sort_order, features) VALUES
('Milan_plus_monthly', 'Plus', 249, 'month', 1, '[
  {"text": "Unlimited Likes", "active": true, "highlighted": true},
  {"text": "See who liked you", "active": true, "highlighted": false},
  {"text": "Advanced Filters", "active": true, "highlighted": false},
  {"text": "5 Super Likes per month", "active": true, "highlighted": false},
  {"text": "Profile Boost", "active": false, "highlighted": false},
  {"text": "Location Change", "active": false, "highlighted": false}
]'::jsonb),
('Milan_premium_quarterly', 'Premium', 499, 'quarter', 2, '[
  {"text": "Everything in Plus", "active": true, "highlighted": true},
  {"text": "Location Change", "active": true, "highlighted": false},
  {"text": "1 Free Profile Boost/mo", "active": true, "highlighted": true},
  {"text": "AI Chat Suggestions", "active": true, "highlighted": false},
  {"text": "15 Super Likes per month", "active": true, "highlighted": false},
  {"text": "Rewind accidental swipes", "active": true, "highlighted": false}
]'::jsonb),
('Milan_premium_annual', 'Premium Annual', 1499, 'year', 3, '[
  {"text": "Everything in Premium", "active": true, "highlighted": true},
  {"text": "Huge savings", "active": true, "highlighted": false},
  {"text": "Priority Customer Support", "active": true, "highlighted": true},
  {"text": "Read Receipts", "active": true, "highlighted": false},
  {"text": "30 Super Likes per month", "active": true, "highlighted": false},
  {"text": "VIP Profile Badge", "active": true, "highlighted": true}
]'::jsonb);
UPDATE public.subscription_plans SET is_popular = true, offer_title = 'Most Popular' WHERE plan_key = 'Milan_premium_quarterly';
UPDATE public.subscription_plans SET offer_title = 'Best Value', original_price = 1996 WHERE plan_key = 'Milan_premium_annual';


-- 2. Star Packages Table
CREATE TABLE public.star_packages (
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
CREATE POLICY "Allow public read on star_packages" ON public.star_packages FOR SELECT USING (true);
CREATE POLICY "Allow admin all on star_packages" ON public.star_packages USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

-- Seed Data for Star Packages
INSERT INTO public.star_packages (name, stars, price, sort_order) VALUES
('5 Stars Pack', 5, 49, 1),
('10 Stars Pack', 10, 89, 2),
('20 Stars Pack', 20, 169, 3),
('50 Stars Pack', 50, 399, 4);
UPDATE public.star_packages SET offer_title = 'Most Popular' WHERE stars = 20;
UPDATE public.star_packages SET offer_title = 'Best Value' WHERE stars = 50;


-- 3. App Config Table
CREATE TABLE public.app_config (
  config_key text PRIMARY KEY,
  config_value jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- RLS for App Config
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on app_config" ON public.app_config FOR SELECT USING (true);
CREATE POLICY "Allow admin all on app_config" ON public.app_config USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

-- Seed Data for App Config
INSERT INTO public.app_config (config_key, config_value) VALUES
('features_enabled', '{"boost": true, "ai_chat": true, "rewind": true, "maintenance_mode": false}'::jsonb),
('launch_banner', '{"show": false, "title": "Welcome to Hook!", "subtitle": "Find your soulmate today."}'::jsonb);
