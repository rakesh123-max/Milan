-- MVP UX & Account Flow Hardening Migration
-- 1. Support one-sided chat deletion
ALTER TABLE public.matches 
ADD COLUMN IF NOT EXISTS deleted_by UUID[] DEFAULT '{}';

-- 2. Add RPC to delete chat for a user
CREATE OR REPLACE FUNCTION public.delete_chat(chat_match_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.matches
  SET deleted_by = array_append(deleted_by, auth.uid())
  WHERE id = chat_match_id 
    AND (user_one_id = auth.uid() OR user_two_id = auth.uid())
    AND NOT (auth.uid() = ANY(deleted_by));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Harden messages table against blocked users
-- Drop existing insert policy
DROP POLICY IF EXISTS "Allow authenticated to insert messages" ON public.messages;

-- Create hardened policy that checks for blocks
CREATE POLICY "Allow authenticated to insert messages" ON public.messages 
FOR INSERT WITH CHECK (
  auth.uid() = sender_id 
  AND NOT EXISTS (
    SELECT 1 FROM public.chats c
    JOIN public.matches m ON c.match_id = m.id
    JOIN public.blocked_users b ON 
      (b.blocker_user_id = m.user_one_id AND b.blocked_user_id = m.user_two_id) OR
      (b.blocker_user_id = m.user_two_id AND b.blocked_user_id = m.user_one_id)
    WHERE c.id = chat_id
  )
);
