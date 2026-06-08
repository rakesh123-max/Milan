-- 1. Ensure supabase_realtime publication exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        CREATE PUBLICATION supabase_realtime;
    END IF;
END $$;

-- 2. Add required tables to Realtime Publication safely
DO $$
DECLARE
    t text;
    tables_to_add text[] := ARRAY['public.messages', 'public.chats', 'public.matches', 'public.users'];
BEGIN
    FOREACH t IN ARRAY tables_to_add
    LOOP
        IF NOT EXISTS (
            SELECT 1
            FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
            AND schemaname = split_part(t, '.', 1)
            AND tablename = split_part(t, '.', 2)
        ) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE %s', t);
        END IF;
    END LOOP;
END $$;

-- 3. Set Replica Identity FULL to ensure clients receive complete row data on UPDATE/DELETE
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.chats REPLICA IDENTITY FULL;
ALTER TABLE public.matches REPLICA IDENTITY FULL;
ALTER TABLE public.users REPLICA IDENTITY FULL;

-- 4. Create secure function to check if a user is part of a chat
CREATE OR REPLACE FUNCTION public.is_user_in_chat(chat_id_val UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.chats c
        JOIN public.matches m ON c.match_id = m.id
        WHERE c.id = chat_id_val
        AND (m.user_one_id = auth.uid() OR m.user_two_id = auth.uid())
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Secure Messages Table RLS (Prevent the global firehose issue)
DROP POLICY IF EXISTS "Allow authenticated to read messages" ON public.messages;
CREATE POLICY "Allow authenticated to read messages" ON public.messages FOR SELECT USING (public.is_user_in_chat(chat_id));

DROP POLICY IF EXISTS "Allow authenticated to update messages" ON public.messages;
CREATE POLICY "Allow authenticated to update messages" ON public.messages FOR UPDATE USING (public.is_user_in_chat(chat_id));

-- 6. Secure Chats Table RLS
DROP POLICY IF EXISTS "Allow authenticated to read chats" ON public.chats;
CREATE POLICY "Allow authenticated to read chats" ON public.chats FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.matches m
        WHERE m.id = match_id
        AND (m.user_one_id = auth.uid() OR m.user_two_id = auth.uid())
    )
);

DROP POLICY IF EXISTS "Allow authenticated to update chats" ON public.chats;
CREATE POLICY "Allow authenticated to update chats" ON public.chats FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM public.matches m
        WHERE m.id = match_id
        AND (m.user_one_id = auth.uid() OR m.user_two_id = auth.uid())
    )
);