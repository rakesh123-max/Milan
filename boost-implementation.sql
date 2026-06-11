-- 1. Add missing columns to users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS boost_started_at TIMESTAMPTZ;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS boost_expires_at TIMESTAMPTZ;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_boost_date DATE;

-- 2. Create the activate_boost RPC
CREATE OR REPLACE FUNCTION public.activate_boost()
RETURNS BOOLEAN AS $$
DECLARE
    v_user_id UUID;
    v_plan_type TEXT;
    v_last_boost_date DATE;
    v_boost_expires_at TIMESTAMPTZ;
    v_duration_mins INT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Fetch user plan and boost details
    SELECT premium_plan_type, last_boost_date, boost_expires_at 
    INTO v_plan_type, v_last_boost_date, v_boost_expires_at
    FROM public.users
    WHERE id = v_user_id;

    -- Verify Tier
    IF v_plan_type = 'free' OR v_plan_type IS NULL THEN
        RAISE EXCEPTION 'Boost is a Premium feature';
    END IF;

    -- Check if a boost is already active right now
    IF v_boost_expires_at IS NOT NULL AND v_boost_expires_at > NOW() THEN
        RAISE EXCEPTION 'Boost already active';
    END IF;

    -- Check daily limit
    IF v_last_boost_date = CURRENT_DATE THEN
        RAISE EXCEPTION 'Daily boost limit reached. Come back tomorrow!';
    END IF;

    -- Determine duration
    IF v_plan_type = 'plus_monthly' OR v_plan_type = 'Milan_plus_monthly' THEN
        v_duration_mins := 15;
    ELSIF v_plan_type = 'premium_quarterly' OR v_plan_type = 'Milan_premium_quarterly' OR v_plan_type = 'premium_annual' OR v_plan_type = 'Milan_premium_annual' THEN
        v_duration_mins := 30;
    ELSE
        -- Fallback for any other valid premium tier
        v_duration_mins := 15;
    END IF;

    -- Update User Record
    UPDATE public.users
    SET 
        boost_started_at = NOW(),
        boost_expires_at = NOW() + (v_duration_mins || ' minutes')::INTERVAL,
        last_boost_date = CURRENT_DATE
    WHERE id = v_user_id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
