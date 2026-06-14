-- Milan SUPABASE SCHEMA

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

---------------------------------------------------------
-- 1. TABLES
---------------------------------------------------------

-- USERS TABLE
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  gender TEXT,
  preferred_gender TEXT,
  age INTEGER,
  date_of_birth DATE,
  phone_number TEXT,
  email TEXT,
  city TEXT,
  native_place TEXT,
  gothra TEXT,
  community TEXT,
  father_name TEXT,
  education TEXT,
  occupation TEXT,
  height TEXT,
  bio TEXT,
  relationship_intention TEXT,
  lifestyle_preferences TEXT,
  interests JSONB DEFAULT '[]'::jsonb,
  profile_image TEXT,
  additional_images JSONB DEFAULT '[]'::jsonb,
  verification_status TEXT DEFAULT 'pending', -- pending, approved, rejected
  profile_completed BOOLEAN DEFAULT false,
  has_seen_tutorial BOOLEAN DEFAULT false,
  is_blocked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- USER PREFERENCES TABLE
CREATE TABLE public.user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  preferred_age_min INTEGER DEFAULT 18,
  preferred_age_max INTEGER DEFAULT 80,
  preferred_city TEXT DEFAULT 'All',
  preferred_community TEXT DEFAULT 'All',
  preferred_relationship_intention TEXT DEFAULT 'All',
  preferred_distance INTEGER DEFAULT 100,
  show_only_verified_profiles BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- VERIFICATION DOCUMENTS TABLE
CREATE TABLE public.verification_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  document_type TEXT,
  document_image_url TEXT,
  selfie_image_url TEXT,
  admin_notes TEXT,
  rejection_reason TEXT,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SWIPES TABLE
CREATE TABLE public.swipes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  swiper_user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  swiped_user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- like, dislike, super_like
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(swiper_user_id, swiped_user_id)
);

-- MATCHES TABLE
CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_one_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  user_two_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  matched_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true,
  last_message_at TIMESTAMPTZ,
  UNIQUE(user_one_id, user_two_id)
);

-- CHATS TABLE
CREATE TABLE public.chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE UNIQUE,
  last_message TEXT,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- MESSAGES TABLE
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.users(id) ON DELETE CASCADE, -- can be null if system message, but we'll manage that
  message_type TEXT DEFAULT 'text', -- text, image, voice
  message_content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- BLOCKED USERS TABLE
CREATE TABLE public.blocked_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(blocker_user_id, blocked_user_id)
);

-- REPORTS TABLE
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  reported_user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  additional_notes TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- NOTIFICATIONS TABLE
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ADMIN ACTIONS TABLE
CREATE TABLE public.admin_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID REFERENCES auth.users(id),
  action_type TEXT NOT NULL,
  target_user_id UUID REFERENCES public.users(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

---------------------------------------------------------
-- 2. STORAGE BUCKETS
---------------------------------------------------------
-- Note: You may need to enable Storage in your Supabase dashboard if it's not enabled.

INSERT INTO storage.buckets (id, name, public) VALUES ('profile-images', 'profile-images', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('verification-documents', 'verification-documents', false) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('chat-media', 'chat-media', false) ON CONFLICT DO NOTHING;

---------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
---------------------------------------------------------

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- For ease of development/testing, we will allow read/write to authenticated users.
-- In a strict production environment, these policies should be tightened (e.g. only read your own matches, etc.)

CREATE POLICY "Allow public read of approved users" ON public.users FOR SELECT USING (verification_status = 'approved' OR auth.uid() = id);
CREATE POLICY "Allow user to update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Allow user to insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Allow user to read own preferences" ON public.user_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow user to insert own preferences" ON public.user_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow user to update own preferences" ON public.user_preferences FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Allow authenticated to insert swipes" ON public.swipes FOR INSERT WITH CHECK (auth.uid() = swiper_user_id);
CREATE POLICY "Allow authenticated to read their swipes" ON public.swipes FOR SELECT USING (auth.uid() = swiper_user_id OR auth.uid() = swiped_user_id);
CREATE POLICY "Allow authenticated to update their swipes" ON public.swipes FOR UPDATE USING (auth.uid() = swiper_user_id);
CREATE POLICY "Allow authenticated to delete their swipes" ON public.swipes FOR DELETE USING (auth.uid() = swiper_user_id);

CREATE POLICY "Allow authenticated to read matches" ON public.matches FOR SELECT USING (auth.uid() = user_one_id OR auth.uid() = user_two_id);
CREATE POLICY "Allow authenticated to insert matches" ON public.matches FOR INSERT WITH CHECK (auth.uid() = user_one_id OR auth.uid() = user_two_id);
CREATE POLICY "Allow authenticated to update matches" ON public.matches FOR UPDATE USING (auth.uid() = user_one_id OR auth.uid() = user_two_id);

CREATE POLICY "Allow authenticated to read chats" ON public.chats FOR SELECT USING (true);
CREATE POLICY "Allow authenticated to insert chats" ON public.chats FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow authenticated to update chats" ON public.chats FOR UPDATE USING (true);

CREATE POLICY "Allow authenticated to read messages" ON public.messages FOR SELECT USING (true);
CREATE POLICY "Allow authenticated to insert messages" ON public.messages FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Allow authenticated to update messages" ON public.messages FOR UPDATE USING (true);

CREATE POLICY "Allow user to read own verification docs" ON public.verification_documents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow user to insert own verification docs" ON public.verification_documents FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Storage Policies
-- Profile Images (Public)
CREATE POLICY "Public Profile Images" ON storage.objects FOR SELECT USING (bucket_id = 'profile-images');
CREATE POLICY "User can upload profile images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'profile-images' AND auth.role() = 'authenticated');
CREATE POLICY "User can update own profile images" ON storage.objects FOR UPDATE USING (bucket_id = 'profile-images' AND auth.role() = 'authenticated');
CREATE POLICY "User can delete own profile images" ON storage.objects FOR DELETE USING (bucket_id = 'profile-images' AND auth.role() = 'authenticated');

-- Verification Docs (Private)
CREATE POLICY "User can upload verification docs" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'verification-documents' AND auth.role() = 'authenticated');
CREATE POLICY "User can read own verification docs" ON storage.objects FOR SELECT USING (bucket_id = 'verification-documents' AND (auth.uid()::text = (storage.foldername(name))[1]));

---------------------------------------------------------
-- 4. LEGAL COMPLIANCE SCHEMA (user_consents)
---------------------------------------------------------

-- Create user_consents table
CREATE TABLE public.user_consents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  privacy_policy_version TEXT NOT NULL,
  terms_version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Ensure unique consent entry per user per version combo
  UNIQUE(user_id, privacy_policy_version, terms_version)
);

-- Enable RLS
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Allow users to read their own consents" 
  ON public.user_consents FOR SELECT 
  TO authenticated 
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Allow users to insert their own consents" 
  ON public.user_consents FOR INSERT 
  TO authenticated 
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Enforce consent before a user can set profile_completed to true
CREATE OR REPLACE FUNCTION public.check_user_consent() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.profile_completed = true THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.user_consents 
      WHERE user_id = NEW.id 
        AND privacy_policy_version = 'v1.0.0' 
        AND terms_version = 'v1.0.0'
    ) THEN
      RAISE EXCEPTION 'Registration consent (Privacy Policy and Terms of Service v1.0.0) is required to complete profile onboarding.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER enforce_user_consent_before_completion
  BEFORE INSERT OR UPDATE OF profile_completed ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.check_user_consent();


---------------------------------------------------------
-- 5. MATCHMAKING ENGINE (get_matchmaking_feed)
---------------------------------------------------------

-- Create indexes to optimize query performance and search
CREATE INDEX IF NOT EXISTS idx_swipes_swiper ON public.swipes(swiper_user_id);
CREATE INDEX IF NOT EXISTS idx_blocked_users_blocker ON public.blocked_users(blocker_user_id);
CREATE INDEX IF NOT EXISTS idx_blocked_users_blocked ON public.blocked_users(blocked_user_id);
CREATE INDEX IF NOT EXISTS idx_users_discover_eligible ON public.users(verification_status, is_blocked);
CREATE INDEX IF NOT EXISTS idx_users_city ON public.users(city);
CREATE INDEX IF NOT EXISTS idx_users_community ON public.users(community);
CREATE INDEX IF NOT EXISTS idx_users_age ON public.users(age);
CREATE INDEX IF NOT EXISTS idx_users_active_time ON public.users(updated_at DESC);

-- Matchmaking Feed Database Function (RPC)
CREATE OR REPLACE FUNCTION public.get_matchmaking_feed(
  current_user_id UUID,
  filter_city TEXT DEFAULT 'All',
  filter_diet TEXT DEFAULT 'All',
  filter_community TEXT DEFAULT 'All',
  filter_gender TEXT DEFAULT 'All',
  filter_age_min INT DEFAULT 18,
  filter_age_max INT DEFAULT 80,
  limit_val INT DEFAULT 20,
  offset_val INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  gender TEXT,
  age INT,
  city TEXT,
  native_place TEXT,
  community TEXT,
  gothra TEXT,
  education TEXT,
  occupation TEXT,
  height TEXT,
  bio TEXT,
  relationship_intention TEXT,
  lifestyle_preferences TEXT,
  interests JSONB,
  profile_image TEXT,
  additional_images JSONB,
  verification_status TEXT,
  profile_completed BOOLEAN,
  compatibility_score INT,
  priority_level INT
) AS $$
DECLARE
  current_user_city TEXT;
  current_user_state TEXT;
  current_user_community TEXT;
  current_user_gender TEXT;
  current_user_age_min INT;
  current_user_age_max INT;
  current_user_relation TEXT;
  current_user_education TEXT;
  current_user_age INT;
BEGIN
  -- 1. Fetch current user's profile and matchmaking preferences
  SELECT 
    u.city, 
    COALESCE(substring(u.native_place from ', \s*([a-zA-Z\s]+)$'), substring(u.city from ', \s*([a-zA-Z\s]+)$'), 'Rajasthan') AS state,
    u.community,
    u.gender,
    COALESCE(p.preferred_age_min, 18),
    COALESCE(p.preferred_age_max, 80),
    u.relationship_intention,
    u.education,
    u.age
  INTO 
    current_user_city, 
    current_user_state,
    current_user_community,
    current_user_gender,
    current_user_age_min,
    current_user_age_max,
    current_user_relation,
    current_user_education,
    current_user_age
  FROM public.users u
  LEFT JOIN public.user_preferences p ON p.user_id = u.id
  WHERE u.id = current_user_id;

  -- 2. Build the feed with prioritization and scoring
  RETURN QUERY
  SELECT 
    u.id,
    u.full_name,
    u.gender,
    u.age,
    u.city,
    u.native_place,
    u.community,
    u.gothra,
    u.education,
    u.occupation,
    u.height,
    u.bio,
    u.relationship_intention,
    u.lifestyle_preferences,
    u.interests,
    u.profile_image,
    u.additional_images,
    u.verification_status,
    u.profile_completed,
    
    -- COMPATIBILITY SCORE CALCULATION
    (
      -- Age Proximity Score (+30 points for strict within +/- 2 years, +15 for within +/- 5 years, -20 for large differences > 8 years)
      (CASE 
        WHEN abs(u.age - current_user_age) <= 2 THEN 30
        WHEN abs(u.age - current_user_age) <= 5 THEN 15
        WHEN abs(u.age - current_user_age) > 8 THEN -20
        ELSE 0 
       END) +
       
      -- City Proximity Score (+40 points for same city)
      (CASE WHEN u.city = current_user_city THEN 40 ELSE 0 END) +
      
      -- Native State/Overlap Proximity (+20 points for same state / native place similarity)
      (CASE WHEN u.native_place ILIKE '%' || current_user_state || '%' OR u.city ILIKE '%' || current_user_state || '%' THEN 20 ELSE 0 END) +
      
      -- Community Preference Match (+15 points for same sub-community)
      (CASE WHEN u.community = current_user_community THEN 15 ELSE 0 END) +
      
      -- Profile Quality (Verification boost +15 points)
      (CASE WHEN u.verification_status = 'approved' THEN 15 ELSE 0 END) +
      
      -- Profile Quality (Completed boost +15 points)
      (CASE WHEN u.profile_completed = true THEN 15 ELSE 0 END) +
      
      -- Recent Activity boost (active in 24h: +20 points, active in 7 days: +10 points)
      (CASE 
        WHEN u.updated_at >= NOW() - INTERVAL '24 HOURS' THEN 20 
        WHEN u.updated_at >= NOW() - INTERVAL '7 DAYS' THEN 10 
        ELSE 0 
       END)
    )::INT AS compatibility_score,

    -- FEED PRIORITIZATION LEVEL
    (
      CASE 
        -- Priority 1: Same city users
        WHEN u.city = current_user_city THEN 1
        -- Priority 2: Same state users (checking substring overlap)
        WHEN u.native_place ILIKE '%' || current_user_state || '%' OR u.city ILIKE '%' || current_user_state || '%' THEN 2
        -- Priority 3: Nearby Rajasthan/Maharashtra cities regional check
        WHEN (current_user_city IN ('Jaipur', 'Jodhpur', 'Udaipur', 'Ajmer', 'Kota', 'Bikaner') AND u.city IN ('Jaipur', 'Jodhpur', 'Udaipur', 'Ajmer', 'Kota', 'Bikaner')) OR
             (current_user_city IN ('Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Thane') AND u.city IN ('Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Thane')) THEN 3
        -- Priority 4: Remaining India
        ELSE 4
      END
    )::INT AS priority_level

  FROM public.users u
  WHERE 
    -- EXCLUSIONS
    u.id != current_user_id
    AND u.verification_status = 'approved'
    AND u.is_blocked = false
    
    -- Exclude swipes by current user
    AND NOT EXISTS (
      SELECT 1 FROM public.swipes s 
      WHERE s.swiper_user_id = current_user_id AND s.swiped_user_id = u.id
    )
    
    -- Exclude blocks (both directions)
    AND NOT EXISTS (
      SELECT 1 FROM public.blocked_users b 
      WHERE (b.blocker_user_id = current_user_id AND b.blocked_user_id = u.id) 
         OR (b.blocker_user_id = u.id AND b.blocked_user_id = current_user_id)
    )

    -- DYNAMIC FILTERS FROM CLIENT
    AND (filter_city = 'All' OR u.city = filter_city)
    AND (filter_diet = 'All' OR u.lifestyle_preferences = filter_diet)
    AND (filter_community = 'All' OR u.community = filter_community)
    AND (
      (filter_gender != 'All' AND u.gender = filter_gender) OR
      (filter_gender = 'All' AND current_user_gender IS NOT NULL AND u.gender != current_user_gender) OR
      (filter_gender = 'All' AND current_user_gender IS NULL)
    )
    AND (u.age >= filter_age_min AND u.age <= filter_age_max)

  -- SORT BY COMPATIBILITY SCORE BUCKET (grouping by 15-point range) DESC, THEN RANDOM WITHIN BRACKET
  ORDER BY 
    ((
      (CASE 
        WHEN abs(u.age - current_user_age) <= 2 THEN 30
        WHEN abs(u.age - current_user_age) <= 5 THEN 15
        WHEN abs(u.age - current_user_age) > 8 THEN -20
        ELSE 0 
       END) +
       
      (CASE WHEN u.city = current_user_city THEN 40 ELSE 0 END) +
      
      (CASE WHEN u.native_place ILIKE '%' || current_user_state || '%' OR u.city ILIKE '%' || current_user_state || '%' THEN 20 ELSE 0 END) +
      
      (CASE WHEN u.community = current_user_community THEN 15 ELSE 0 END) +
      
      (CASE WHEN u.verification_status = 'approved' THEN 15 ELSE 0 END) +
      
      (CASE WHEN u.profile_completed = true THEN 15 ELSE 0 END) +
      
      (CASE 
        WHEN u.updated_at >= NOW() - INTERVAL '24 HOURS' THEN 20 
        WHEN u.updated_at >= NOW() - INTERVAL '7 DAYS' THEN 10 
        ELSE 0 
       END)
    ) / 15)::INT DESC,
    random()
  
  -- PAGINATION (Avoid N+1, load only chunks)
  LIMIT limit_val 
  OFFSET offset_val;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;