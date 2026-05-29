-- Give admin@soulbound.com full read/write access without causing infinite recursion

-- 1. USERS TABLE POLICIES
DROP POLICY IF EXISTS "Allow public read of approved users" ON public.users;
CREATE POLICY "Allow read users" ON public.users FOR SELECT USING (
  verification_status = 'approved' 
  OR auth.uid() = id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);

DROP POLICY IF EXISTS "Allow user to update own profile" ON public.users;
CREATE POLICY "Allow update users" ON public.users FOR UPDATE USING (
  auth.uid() = id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);

-- 2. VERIFICATION DOCUMENTS POLICIES
DROP POLICY IF EXISTS "Allow user to read own verification docs" ON public.verification_documents;
CREATE POLICY "Allow read verification docs" ON public.verification_documents FOR SELECT USING (
  auth.uid() = user_id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);

-- We didn't have an update policy for verification docs before, but Admin needs it!
DROP POLICY IF EXISTS "Allow update verification docs" ON public.verification_documents;
CREATE POLICY "Allow update verification docs" ON public.verification_documents FOR UPDATE USING (
  auth.uid() = user_id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);
