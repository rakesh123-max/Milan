import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://txhgpvsxlzyypjtynhjb.supabase.co';
const supabaseAnonKey = 'sb_publishable_UBGPKb5oS3Jh_SQJmf55xg_h9LDl9VI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Expo requires AsyncStorage for persistence if we were setting it up deeply,
    // but default works for web/basic tests. 
    // We'll let Supabase handle default persistence for now.
    persistSession: true,
  },
});
