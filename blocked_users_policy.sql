-- Fix RLS policy for blocked_users table to allow users to block others
DROP POLICY IF EXISTS "Allow users to insert blocks" ON public.blocked_users;
CREATE POLICY "Allow users to insert blocks" 
ON public.blocked_users 
FOR INSERT 
WITH CHECK (auth.uid() = blocker_user_id);

-- Also allow users to read their own blocks
DROP POLICY IF EXISTS "Allow users to read their own blocks" ON public.blocked_users;
CREATE POLICY "Allow users to read their own blocks" 
ON public.blocked_users 
FOR SELECT 
USING (auth.uid() = blocker_user_id OR auth.uid() = blocked_user_id);

-- Optional: Allow users to unblock
DROP POLICY IF EXISTS "Allow users to delete their own blocks" ON public.blocked_users;
CREATE POLICY "Allow users to delete their own blocks" 
ON public.blocked_users 
FOR DELETE 
USING (auth.uid() = blocker_user_id);
