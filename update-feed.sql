-- Update matchmaking feed function to strictly filter by gender
DROP FUNCTION IF EXISTS public.get_matchmaking_feed(uuid, text, text, text, text, integer, integer, integer, integer);

CREATE OR REPLACE FUNCTION public.get_matchmaking_feed(
  current_user_id UUID,
  filter_city TEXT DEFAULT 'All',
  filter_diet TEXT DEFAULT 'All',
  filter_community TEXT DEFAULT 'All',
  filter_gender TEXT DEFAULT 'All',
  filter_age_min INT DEFAULT 18,
  filter_age_max INT DEFAULT 35,
  limit_val INT DEFAULT 20,
  offset_val INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  gender TEXT,
  age INT,
  city TEXT,
  native_place TEXT,
  community TEXT,
  gothra TEXT,
  education TEXT,
  occupation TEXT,
  height TEXT,
  bio TEXT,
  relationship_intention TEXT,
  lifestyle_preferences TEXT,
  interests JSONB,
  profile_image TEXT,
  additional_images JSONB,
  verification_status TEXT,
  profile_completed BOOLEAN,
  compatibility_score INT,
  priority_level INT,
  has_super_liked_me BOOLEAN,
  super_like_message TEXT,
  ranking_score INT,
  is_boosted BOOLEAN,
  boost_started_at TIMESTAMPTZ,
  boost_expires_at TIMESTAMPTZ
) AS $$
DECLARE
  current_user_city TEXT;
  current_user_state TEXT;
  current_user_community TEXT;
  current_user_gender TEXT;
  current_user_age_min INT;
  current_user_age_max INT;
  current_user_relation TEXT;
  current_user_education TEXT;
  current_user_age INT;
BEGIN
  -- 1. Fetch current user's profile and matchmaking preferences
  SELECT 
    u.city, 
    COALESCE(substring(u.native_place from ', \s*([a-zA-Z\s]+)$'), substring(u.city from ', \s*([a-zA-Z\s]+)$'), 'Rajasthan') AS state,
    u.community,
    u.gender,
    COALESCE(p.preferred_age_min, 18),
    COALESCE(p.preferred_age_max, 80),
    u.relationship_intention,
    u.education,
    u.age
  INTO 
    current_user_city, 
    current_user_state,
    current_user_community,
    current_user_gender,
    current_user_age_min,
    current_user_age_max,
    current_user_relation,
    current_user_education,
    current_user_age
  FROM public.users u
  LEFT JOIN public.user_preferences p ON p.user_id = u.id
  WHERE u.id = current_user_id;

  -- 2. Build the feed with prioritization and scoring
  RETURN QUERY
  SELECT 
    sub.id,
    sub.full_name,
    sub.gender,
    sub.age,
    sub.city,
    sub.native_place,
    sub.community,
    sub.gothra,
    sub.education,
    sub.occupation,
    sub.height,
    sub.bio,
    sub.relationship_intention,
    sub.lifestyle_preferences,
    sub.interests,
    sub.profile_image,
    sub.additional_images,
    sub.verification_status,
    sub.profile_completed,
    sub.compatibility_score,
    sub.priority_level,
    sub.has_super_liked_me,
    sub.super_like_message,
    (100 + sub.compatibility_score + (CASE WHEN sub.is_boosted THEN 50 ELSE 0 END))::INT AS ranking_score,
    sub.is_boosted,
    sub.boost_started_at,
    sub.boost_expires_at
  FROM (
    SELECT 
      u.id,
      u.full_name,
      u.gender,
      u.age,
      u.city,
      u.native_place,
      u.community,
      u.gothra,
      u.education,
      u.occupation,
      u.height,
      u.bio,
      u.relationship_intention,
      u.lifestyle_preferences,
      u.interests,
      u.profile_image,
      u.additional_images,
      u.verification_status,
      u.profile_completed,
      u.boost_started_at,
      u.boost_expires_at,
      (u.boost_expires_at > NOW()) AS is_boosted,
      u.created_at,
      
      -- COMPATIBILITY SCORE CALCULATION (Capped at 99)
      LEAST((
        -- Age Proximity Score (+30 points for strict within +/- 2 years, +15 for within +/- 5 years, -20 for large differences > 8 years)
        (CASE 
          WHEN abs(u.age - current_user_age) <= 2 THEN 30
          WHEN abs(u.age - current_user_age) <= 5 THEN 15
          WHEN abs(u.age - current_user_age) > 8 THEN -20
          ELSE 0 
         END) +
         
        -- City Proximity Score (+40 points for same city)
        (CASE WHEN u.city = current_user_city THEN 40 ELSE 0 END) +
        
        -- Native State/Overlap Proximity (+20 points for same state / native place similarity)
        (CASE WHEN u.native_place ILIKE '%' || current_user_state || '%' OR u.city ILIKE '%' || current_user_state || '%' THEN 20 ELSE 0 END) +
        
        -- Community Preference Match (+15 points for same sub-community)
        (CASE WHEN u.community = current_user_community THEN 15 ELSE 0 END) +
        
        -- Profile Quality (Verification boost +15 points)
        (CASE WHEN u.verification_status = 'approved' THEN 15 ELSE 0 END) +
        
        -- Profile Quality (Completed boost +15 points)
        (CASE WHEN u.profile_completed = true THEN 15 ELSE 0 END) +
        
        -- Recent Activity boost (active in 24h: +20 points, active in 7 days: +10 points)
        (CASE 
          WHEN u.updated_at >= NOW() - INTERVAL '24 HOURS' THEN 20 
          WHEN u.updated_at >= NOW() - INTERVAL '7 DAYS' THEN 10 
          ELSE 0 
         END)
      ), 99)::INT AS compatibility_score,

      -- FEED PRIORITIZATION LEVEL
      (
        CASE 
          -- Priority 0: Super Liked Me
          WHEN sl.has_super_liked THEN 0
          -- Priority 1: Same city users
          WHEN u.city = current_user_city THEN 1
          -- Priority 2: Same state users (checking substring overlap)
          WHEN u.native_place ILIKE '%' || current_user_state || '%' OR u.city ILIKE '%' || current_user_state || '%' THEN 2
          -- Priority 3: Nearby Rajasthan/Maharashtra cities regional check
          WHEN (current_user_city IN ('Jaipur', 'Jodhpur', 'Udaipur', 'Ajmer', 'Kota', 'Bikaner') AND u.city IN ('Jaipur', 'Jodhpur', 'Udaipur', 'Ajmer', 'Kota', 'Bikaner')) OR
               (current_user_city IN ('Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Thane') AND u.city IN ('Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Thane')) THEN 3
          -- Priority 4: Remaining India
          ELSE 4
        END
      )::INT AS priority_level,

      -- SUPER LIKED ME FLAG
      COALESCE(sl.has_super_liked, false) AS has_super_liked_me,

      -- SUPER LIKE MESSAGE
      sl.super_like_message

    FROM public.users u
    LEFT JOIN LATERAL (
      SELECT true AS has_super_liked, s.message AS super_like_message
      FROM public.swipes s
      WHERE s.swiper_user_id = u.id AND s.swiped_user_id = current_user_id AND s.action = 'super_like'
      ORDER BY s.created_at DESC LIMIT 1
    ) sl ON true
    WHERE 
      -- EXCLUSIONS
      u.id != current_user_id
      AND u.verification_status = 'approved'
      AND u.is_blocked = false
      
      -- Exclude swipes by current user
      AND NOT EXISTS (
        SELECT 1 FROM public.swipes s 
        WHERE s.swiper_user_id = current_user_id AND s.swiped_user_id = u.id
      )
      
      -- Exclude blocks (both directions)
      AND NOT EXISTS (
        SELECT 1 FROM public.blocked_users b 
        WHERE (b.blocker_user_id = current_user_id AND b.blocked_user_id = u.id) 
           OR (b.blocker_user_id = u.id AND b.blocked_user_id = current_user_id)
      )

      -- DYNAMIC FILTERS FROM CLIENT
      AND (filter_city = 'All' OR u.city = filter_city)
      AND (filter_diet = 'All' OR u.lifestyle_preferences = filter_diet)
      AND (filter_community = 'All' OR u.community = filter_community)
      AND (
        (filter_gender != 'All' AND u.gender = filter_gender) OR
        (filter_gender = 'All' AND current_user_gender IS NOT NULL AND u.gender != current_user_gender) OR
        (filter_gender = 'All' AND current_user_gender IS NULL)
      )
      AND (u.age >= filter_age_min AND u.age <= filter_age_max)
  ) sub
  -- SORT BY SUPER LIKES FIRST (Priority 0), THEN BY TOTAL RANKING SCORE DESC, THEN RANDOM
  ORDER BY 
    (CASE WHEN sub.priority_level = 0 THEN 0 ELSE 1 END) ASC,
    ranking_score DESC,
    COALESCE(sub.boost_started_at, '1970-01-01'::TIMESTAMPTZ) DESC,
    sub.created_at DESC,
    random()
  LIMIT limit_val 
  OFFSET offset_val;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;