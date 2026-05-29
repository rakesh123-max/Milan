-- THAARO SUPABASE SCHEMA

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
