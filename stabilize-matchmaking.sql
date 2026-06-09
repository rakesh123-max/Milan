-- stabilize-matchmaking.sql

-- 1. Ensure columns for proper limits exist
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS stars_used_month INTEGER DEFAULT 0;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_star_reset_date DATE;

-- 2. Create the process_swipe RPC
CREATE OR REPLACE FUNCTION public.process_swipe(
    target_user_id UUID,
    swipe_action TEXT -- 'like', 'super_like', 'dislike'
) RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_premium_plan TEXT;
    v_likes_today INT;
    v_last_like_date DATE;
    v_stars_used INT;
    v_last_star_date DATE;
    v_star_balance INT;
    v_match_id UUID;
    v_chat_id UUID;
    v_mutual_swipe BOOLEAN := FALSE;
    v_current_date DATE := CURRENT_DATE;
    v_current_month DATE := date_trunc('month', CURRENT_DATE)::DATE;
    v_max_likes INT := 15;
    v_max_stars INT := 10;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF v_user_id = target_user_id THEN
        RAISE EXCEPTION 'Cannot swipe on yourself. v_user_id: %, target_user_id: %', v_user_id, target_user_id;
    END IF;

    -- Lock the user row for concurrent updates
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
    IF swipe_action IN ('like', 'super_like') THEN
        -- Check likes quota
        IF v_premium_plan = 'free' AND v_likes_today >= v_max_likes THEN
            RAISE EXCEPTION 'Daily like limit reached.';
        END IF;

        IF swipe_action = 'super_like' THEN
            -- Check stars quota
            IF v_stars_used >= v_max_stars THEN
                -- Try to use star_balance (purchased stars)
                IF v_star_balance > 0 THEN
                    v_star_balance := v_star_balance - 1;
                    -- Log transaction
                    INSERT INTO public.star_transactions (user_id, amount, transaction_type, reference)
                    VALUES (v_user_id, -1, 'super_like', target_user_id::text);
                ELSE
                    RAISE EXCEPTION 'Monthly star limit reached and no star balance available.';
                END IF;
            ELSE
                v_stars_used := v_stars_used + 1;
            END IF;
        END IF;

        -- Increment like quota for free users (and others just for tracking)
        v_likes_today := v_likes_today + 1;
    END IF;

    -- Upsert the swipe
    INSERT INTO public.swipes (swiper_user_id, swiped_user_id, action)
    VALUES (v_user_id, target_user_id, swipe_action)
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
            WHERE swiper_user_id = target_user_id 
              AND swiped_user_id = v_user_id 
              AND action IN ('like', 'super_like')
        ) INTO v_mutual_swipe;

        IF v_mutual_swipe THEN
            -- Check if match already exists
            SELECT id INTO v_match_id FROM public.matches 
            WHERE (user_one_id = v_user_id AND user_two_id = target_user_id)
               OR (user_one_id = target_user_id AND user_two_id = v_user_id);

            IF v_match_id IS NULL THEN
                -- Create Match Atomically
                INSERT INTO public.matches (user_one_id, user_two_id)
                VALUES (v_user_id, target_user_id)
                RETURNING id INTO v_match_id;

                -- Create Chat Thread Atomically
                INSERT INTO public.chats (match_id, last_message, last_message_at)
                VALUES (v_match_id, 'Namaste! You both shared mutual interest. Start your conversation!', NOW())
                RETURNING id INTO v_chat_id;

                -- Create initial system message
                INSERT INTO public.messages (chat_id, sender_id, message_type, message_content)
                VALUES (v_chat_id, v_user_id, 'system', 'Namaste! You both shared mutual interest. Start your conversation!');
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

-- 3. Restrict frontend from direct inserts to enforcement tables
-- We want to force clients to use process_swipe
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated to insert swipes" ON public.swipes;
-- The above policy is removed, so clients cannot insert directly.
-- Reading and updating their own is still allowed if needed, though they shouldn't need to update.

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated to insert matches" ON public.matches;

ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated to insert chats" ON public.chats;

-- Ensure clients can still select
-- They already have SELECT policies in schema.sql
