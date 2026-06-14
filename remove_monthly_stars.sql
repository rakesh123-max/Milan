ALTER TABLE public.users ALTER COLUMN star_balance SET DEFAULT 5;
UPDATE public.users SET star_balance = 5 WHERE star_balance < 5;

CREATE OR REPLACE FUNCTION public.process_swipe(
    target_user_id TEXT, 
    swipe_action TEXT    
) RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_target_uuid UUID := target_user_id::UUID; 
    v_premium_plan TEXT;
    v_likes_today INT;
    v_last_like_date DATE;
    v_star_balance INT;
    v_match_id UUID;
    v_chat_id UUID;
    v_mutual_swipe BOOLEAN := FALSE;
    v_current_date DATE := (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::DATE;
    v_max_likes INT := 15;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF v_user_id = v_target_uuid THEN
        RAISE EXCEPTION 'Cannot swipe on yourself.';
    END IF;

    -- Lock the user row for concurrent updates to prevent race conditions
    SELECT premium_plan_type, likes_today, last_like_date, star_balance
    INTO v_premium_plan, v_likes_today, v_last_like_date, v_star_balance
    FROM public.users
    WHERE id = v_user_id
    FOR UPDATE;

    -- Reset Likes if a new day
    IF v_last_like_date IS NULL OR v_last_like_date < v_current_date THEN
        v_likes_today := 0;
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
        IF v_star_balance > 0 THEN
            v_star_balance := v_star_balance - 1;
            -- Log transaction
            INSERT INTO public.star_transactions (user_id, amount, transaction_type, reference_id, description)
            VALUES (v_user_id, -1, 'usage', target_user_id, 'super_like');
        ELSE
            RAISE EXCEPTION 'No star balance available.';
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
