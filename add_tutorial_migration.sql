-- Migration: Add has_seen_tutorial to users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS has_seen_tutorial BOOLEAN DEFAULT false;
