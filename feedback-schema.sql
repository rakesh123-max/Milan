-- Feedback table for user-submitted support tickets
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('bug_report', 'feature_request', 'general_feedback', 'account_issue', 'payment_issue')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  screenshot_url TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for admin queries
CREATE INDEX IF NOT EXISTS idx_feedback_status ON public.feedback(status);
CREATE INDEX IF NOT EXISTS idx_feedback_user ON public.feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON public.feedback(created_at DESC);

-- RLS policies
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Users can insert their own feedback
CREATE POLICY "Users can insert own feedback"
  ON public.feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Any authenticated user can read feedback
-- (Admin Console access is gated client-side; this lets admins query all rows)
CREATE POLICY "Authenticated users can read feedback"
  ON public.feedback FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Any authenticated user can update feedback status
-- (Only admin UI exposes these controls)
CREATE POLICY "Authenticated users can update feedback"
  ON public.feedback FOR UPDATE
  USING (auth.uid() IS NOT NULL);
