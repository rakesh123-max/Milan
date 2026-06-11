-- Milan - Verification System & Admin Access Migration
-- DO NOT RUN IF THESE POLICIES ALREADY EXIST.

-- 1. Create admin_users table
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- 2. Create is_admin function (SECURITY DEFINER allows it to bypass RLS to check the admin table)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Create missing tables if they do not exist
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  feedback_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  screenshot_url TEXT,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow user to read own feedback" ON public.feedback FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow user to insert own feedback" ON public.feedback FOR INSERT WITH CHECK (auth.uid() = user_id);


CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow user to read own deletion requests" ON public.account_deletion_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow user to insert own deletion requests" ON public.account_deletion_requests FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 4. Add Admin RLS Policies (Appending to existing tables)

-- Users table
CREATE POLICY "Allow admins to select all users" ON public.users FOR SELECT USING (public.is_admin());
CREATE POLICY "Allow admins to update all users" ON public.users FOR UPDATE USING (public.is_admin());

-- Verification documents table
CREATE POLICY "Allow admins to select all verification docs" ON public.verification_documents FOR SELECT USING (public.is_admin());
CREATE POLICY "Allow admins to update all verification docs" ON public.verification_documents FOR UPDATE USING (public.is_admin());

-- Feedback table
CREATE POLICY "Allow admins to select all feedback" ON public.feedback FOR SELECT USING (public.is_admin());
CREATE POLICY "Allow admins to update all feedback" ON public.feedback FOR UPDATE USING (public.is_admin());

-- Account Deletion Requests table
CREATE POLICY "Allow admins to select all deletion requests" ON public.account_deletion_requests FOR SELECT USING (public.is_admin());
CREATE POLICY "Allow admins to update all deletion requests" ON public.account_deletion_requests FOR UPDATE USING (public.is_admin());

-- Reports table
CREATE POLICY "Allow admins to select all reports" ON public.reports FOR SELECT USING (public.is_admin());
CREATE POLICY "Allow admins to update all reports" ON public.reports FOR UPDATE USING (public.is_admin());

-- Admin Actions table
CREATE POLICY "Allow admins to select admin actions" ON public.admin_actions FOR SELECT USING (public.is_admin());
CREATE POLICY "Allow admins to insert admin actions" ON public.admin_actions FOR INSERT WITH CHECK (public.is_admin());

-- 5. Storage RLS Policies
-- Allow admins to securely read verification documents through signed URLs or downloads
CREATE POLICY "Allow admins to read verification docs" ON storage.objects FOR SELECT USING (bucket_id = 'verification-documents' AND public.is_admin());

-- 6. RPC Function for Deleting User Account securely
CREATE OR REPLACE FUNCTION public.delete_user_account(target_user_id UUID)
RETURNS void AS $$
BEGIN
  -- Ensure caller is admin
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied. Must be an admin to perform this action.';
  END IF;

  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
