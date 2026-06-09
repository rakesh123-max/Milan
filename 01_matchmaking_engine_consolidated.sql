-- ==============================================================================
-- 01_matchmaking_engine_consolidated.sql
-- 
-- DESCRIPTION:
-- Consolidated schema for the Matchmaking Engine. 
-- This file implements column updates, the notifications table, realtime 
-- configuration, the secure process_swipe RPC, and robust RLS policies.
-- ==============================================================================

---------------------------------------------------------------------------------
-- 1. TRACKING COLUMNS
---------------------------------------------------------------------------------
-- Ensure all required columns for limits and tracking exist
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS stars_used_month INTEGER DEFAULT 0;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_star_reset_date DATE;
ALTER TABLE public.swipes ADD COLUMN IF NOT EXISTS message TEXT;

CREATE TABLE IF NOT EXISTS public.star_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    amount INT NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('purchase', 'usage', 'admin_grant', 'refund')),
    reference_id TEXT,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on star_transactions
ALTER TABLE public.star_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own star transactions" ON public.star_transactions;
CREATE POLICY "Users can view their own star transactions"
ON public.star_transactions FOR SELECT
USING (auth.uid() = user_id);

---------------------------------------------------------------------------------
-- 2. NOTIFICATIONS TABLE
---------------------------------------------------------------------------------
-- Ensure a clean slate for the notifications table
DROP TABLE IF EXISTS public.notifications CASCADE;

CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('super_like', 'match', 'super_match', 'message', 'system')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast lookup by user_id
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);

-- Enable RLS on notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Allow users to view and update their own notifications
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id);

-- Allow authenticated users to insert notifications (e.g. sending a Super Like to someone else)
DROP POLICY IF EXISTS "Users can insert notifications" ON public.notifications;
CREATE POLICY "Users can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

---------------------------------------------------------------------------------
-- 3. REALTIME CONFIGURATION
---------------------------------------------------------------------------------
-- Ensure supabase_realtime publication exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        CREATE PUBLICATION supabase_realtime;
    END IF;
END $$;

-- Add required tables to Realtime Publication safely
DO $$
DECLARE
    t text;
    tables_to_add text[] := ARRAY['public.messages', 'public.chats', 'public.matches', 'public.users', 'public.notifications'];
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

-- Set Replica Identity FULL to ensure clients receive complete row data on UPDATE/DELETE
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.chats REPLICA IDENTITY FULL;
ALTER TABLE public.matches REPLICA IDENTITY FULL;
ALTER TABLE public.users REPLICA IDENTITY FULL;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

---------------------------------------------------------------------------------
-- 4. PROCESS_SWIPE RPC (The Core Matchmaking Logic)
---------------------------------------------------------------------------------
-- Note: We use TEXT for target_user_id to prevent PostgREST type casting errors.
CREATE OR REPLACE FUNCTION public.process_swipe(
    target_user_id TEXT, -- Use TEXT to avoid "could not find function" schema cache issues in JS client
    swipe_action TEXT    -- 'like', 'super_like', 'dislike'
) RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_target_uuid UUID := target_user_id::UUID; -- Cast internally
    v_premium_plan TEXT;
    v_likes_today INT;
    v_last_like_date DATE;
    v_stars_used INT;
    v_last_star_date DATE;
    v_star_balance INT;
    v_match_id UUID;
    v_chat_id UUID;
    v_mutual_swipe BOOLEAN := FALSE;
    v_current_date DATE := (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::DATE;
    v_current_month DATE := date_trunc('month', (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata'))::DATE;
    v_max_likes INT := 15;
    v_max_stars INT := 10;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF v_user_id = v_target_uuid THEN
        RAISE EXCEPTION 'Cannot swipe on yourself. v_user_id: %, v_target_uuid: %', v_user_id, v_target_uuid;
    END IF;

    -- Lock the user row for concurrent updates to prevent race conditions
    SELECT premium_plan_type, likes_today, last_like_date, stars_used_month, last_star_reset_date, star_balance
    INTO v_premium_plan, v_likes_today, v_last_like_date, v_stars_used, v_last_star_date, v_star_balance
    FROM public.users
    WHERE id = v_user_id
    FOR UPDATE;

    -- Plan limits
    IF v_premium_plan = 'plus' THEN
        v_max_stars := 20;
    ELSIF v_premium_plan = 'premium' OR v_premium_plan = 'annual' THEN
        v_max_stars := 30;
    ELSE
        v_max_stars := 10; -- Free
    END IF;

    -- Reset Likes if a new day
    IF v_last_like_date IS NULL OR v_last_like_date < v_current_date THEN
        v_likes_today := 0;
    END IF;

    -- Reset Stars if a new month
    IF v_last_star_date IS NULL OR v_last_star_date < v_current_month THEN
        v_stars_used := 0;
    END IF;

    -- Validations
    IF swipe_action = 'like' THEN
        -- Check likes quota (only for Free users)
        IF v_premium_plan = 'free' AND v_likes_today >= v_max_likes THEN
            RAISE EXCEPTION 'Daily like limit reached.';
        END IF;
        -- Increment like quota
        v_likes_today := v_likes_today + 1;
    END IF;

    IF swipe_action = 'super_like' THEN
        -- Check stars quota
        IF v_stars_used >= v_max_stars THEN
            -- Try to use star_balance (purchased stars)
            IF v_star_balance > 0 THEN
                v_star_balance := v_star_balance - 1;
                -- Log transaction
                INSERT INTO public.star_transactions (user_id, amount, transaction_type, reference_id, description)
                VALUES (v_user_id, -1, 'usage', target_user_id, 'super_like');
            ELSE
                RAISE EXCEPTION 'Monthly star limit reached and no star balance available.';
            END IF;
        ELSE
            v_stars_used := v_stars_used + 1;
        END IF;

        -- Trigger notification for super like
        INSERT INTO public.notifications (user_id, sender_id, type, title, message)
        VALUES (v_target_uuid, v_user_id, 'super_like', 'Super Like!', 'Someone super liked your profile!');
    END IF;

    -- Upsert the swipe
    INSERT INTO public.swipes (swiper_user_id, swiped_user_id, action)
    VALUES (v_user_id, v_target_uuid, swipe_action)
    ON CONFLICT (swiper_user_id, swiped_user_id) 
    DO UPDATE SET action = EXCLUDED.action, created_at = NOW();

    -- Update User state
    UPDATE public.users
    SET likes_today = v_likes_today,
        last_like_date = v_current_date,
        stars_used_month = v_stars_used,
        last_star_reset_date = v_current_month,
        star_balance = v_star_balance
    WHERE id = v_user_id;

    -- Check for mutual match
    IF swipe_action IN ('like', 'super_like') THEN
        SELECT EXISTS (
            SELECT 1 FROM public.swipes 
            WHERE swiper_user_id = v_target_uuid 
              AND swiped_user_id = v_user_id 
              AND action IN ('like', 'super_like')
        ) INTO v_mutual_swipe;

        IF v_mutual_swipe THEN
            -- Check if match already exists
            SELECT id INTO v_match_id FROM public.matches 
            WHERE (user_one_id = v_user_id AND user_two_id = v_target_uuid)
               OR (user_one_id = v_target_uuid AND user_two_id = v_user_id);

            IF v_match_id IS NULL THEN
                -- Create Match Atomically
                INSERT INTO public.matches (user_one_id, user_two_id)
                VALUES (v_user_id, v_target_uuid)
                RETURNING id INTO v_match_id;

                -- Create Chat Thread Atomically
                INSERT INTO public.chats (match_id, last_message, last_message_at)
                VALUES (v_match_id, 'Namaste! You both shared mutual interest. Start your conversation!', NOW())
                RETURNING id INTO v_chat_id;

                -- Create initial system message
                INSERT INTO public.messages (chat_id, sender_id, message_type, message_content)
                VALUES (v_chat_id, v_user_id, 'system', 'Namaste! You both shared mutual interest. Start your conversation!');

                -- Trigger notification for match (for both users)
                INSERT INTO public.notifications (user_id, sender_id, type, title, message)
                VALUES 
                  (v_target_uuid, v_user_id, 'match', 'New Match!', 'You matched with someone! Start chatting now.'),
                  (v_user_id, v_target_uuid, 'match', 'New Match!', 'You matched with someone! Start chatting now.');
            END IF;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'mutual_match', v_mutual_swipe,
        'match_id', v_match_id,
        'chat_id', v_chat_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

---------------------------------------------------------------------------------
-- 5. SECURE ROW LEVEL SECURITY (RLS)
---------------------------------------------------------------------------------
-- Force clients to use process_swipe for creating swipes/matches/chats.
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated to insert swipes" ON public.swipes;

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated to insert matches" ON public.matches;

ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated to insert chats" ON public.chats;

-- Ensure read access remains so UI can fetch the data
-- Create secure function to check if a user is part of a chat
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

-- Secure Messages Table RLS (Prevent the global firehose issue)
DROP POLICY IF EXISTS "Allow authenticated to read messages" ON public.messages;
CREATE POLICY "Allow authenticated to read messages" ON public.messages FOR SELECT USING (public.is_user_in_chat(chat_id));

DROP POLICY IF EXISTS "Allow authenticated to update messages" ON public.messages;
CREATE POLICY "Allow authenticated to update messages" ON public.messages FOR UPDATE USING (public.is_user_in_chat(chat_id));

DROP POLICY IF EXISTS "Allow authenticated to insert messages" ON public.messages;
CREATE POLICY "Allow authenticated to insert messages" ON public.messages FOR INSERT WITH CHECK (public.is_user_in_chat(chat_id) AND auth.uid() = sender_id);

-- Trigger to automatically update chats.last_message when a new message is inserted
CREATE OR REPLACE FUNCTION public.update_chat_last_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.chats
    SET last_message = NEW.message_content,
        last_message_at = NEW.created_at
    WHERE id = NEW.chat_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS update_chat_on_message ON public.messages;
CREATE TRIGGER update_chat_on_message
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.update_chat_last_message();

-- Secure Chats Table RLS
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
