-- 1. Make the verification-documents bucket public
UPDATE storage.buckets SET public = true WHERE id = 'verification-documents';

-- 2. Add the missing back document image URL column
ALTER TABLE public.verification_documents ADD COLUMN IF NOT EXISTS back_document_image_url TEXT;

-- 3. Storage select policy for everyone to read verification documents easily
DROP POLICY IF EXISTS "Public Verification Docs" ON storage.objects;
CREATE POLICY "Public Verification Docs" ON storage.objects FOR SELECT USING (
  bucket_id = 'verification-documents'
);

-- 4. Re-apply Admin RLS bypasses for users table without recursion
DROP POLICY IF EXISTS "Allow read users" ON public.users;
CREATE POLICY "Allow read users" ON public.users FOR SELECT USING (
  verification_status = 'approved' 
  OR auth.uid() = id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);

DROP POLICY IF EXISTS "Allow update users" ON public.users;
CREATE POLICY "Allow update users" ON public.users FOR UPDATE USING (
  auth.uid() = id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);

-- 5. Re-apply Admin RLS bypasses for verification_documents table
DROP POLICY IF EXISTS "Allow read verification docs" ON public.verification_documents;
CREATE POLICY "Allow read verification docs" ON public.verification_documents FOR SELECT USING (
  auth.uid() = user_id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);

DROP POLICY IF EXISTS "Allow update verification docs" ON public.verification_documents;
CREATE POLICY "Allow update verification docs" ON public.verification_documents FOR UPDATE USING (
  auth.uid() = user_id 
  OR (auth.jwt() ->> 'email') = 'admin@soulbound.com'
);
