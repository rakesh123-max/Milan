-- Add message column to swipes table
ALTER TABLE public.swipes ADD COLUMN IF NOT EXISTS message TEXT;
