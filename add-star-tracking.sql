-- Add daily star tracking columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS stars_today INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_star_date DATE;
