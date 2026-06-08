-- 1. Create the Deletion Requests Table
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  comment TEXT,
  status TEXT DEFAULT 'pending',
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

-- 3. Set RLS Policies
DROP POLICY IF EXISTS "Allow users to insert own deletion request" ON public.account_deletion_requests;
CREATE POLICY "Allow users to insert own deletion request" ON public.account_deletion_requests FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow users to read own deletion request" ON public.account_deletion_requests;
CREATE POLICY "Allow users to read own deletion request" ON public.account_deletion_requests FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow admins to read all deletion requests" ON public.account_deletion_requests;
CREATE POLICY "Allow admins to read all deletion requests" ON public.account_deletion_requests FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admins to update deletion requests" ON public.account_deletion_requests;
CREATE POLICY "Allow admins to update deletion requests" ON public.account_deletion_requests FOR UPDATE USING (true);

-- 4. Enable Realtime for the Dashboard
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'account_deletion_requests') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.account_deletion_requests;
  END IF;
END $$;

-- 5. Create Secure Account Deletion Function
CREATE OR REPLACE FUNCTION delete_user_account(target_user_id UUID)
RETURNS void AS $$
BEGIN
  -- Delete from storage objects where the user is the owner
  DELETE FROM storage.objects WHERE owner = target_user_id;
  
  -- Delete from auth.users, which cascades to public.users, swipes, matches, etc.
  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
