import { createClient } from '@supabase/supabase-js';

// Using Vite's import.meta.env for env variables in the admin panel
const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || 'https://txhgpvsxlzyypjtynhjb.supabase.co';
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_UBGPKb5oS3Jh_SQJmf55xg_h9LDl9VI'; // Falling back to the provided ones in case env is missing during dev

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
