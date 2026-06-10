import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const supabaseUrl = 'https://txhgpvsxlzyypjtynhjb.supabase.co';
const supabaseAnonKey = 'sb_publishable_UBGPKb5oS3Jh_SQJmf55xg_h9LDl9VI';

export let supabase: any = null;
export let supabaseStartupError: any = null;

try {
  supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: Platform.OS !== 'web' ? AsyncStorage : undefined,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
} catch (error) {
  supabaseStartupError = { module: 'Supabase', error };
  console.error("Supabase Initialization Failed:", error);
  // Fallback to prevent immediate crash on import
  supabase = {
    auth: { getSession: async () => ({ data: { session: null }, error: null }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }) },
    from: () => ({ select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: null }) }) }) }),
    rpc: () => Promise.resolve({ data: null, error: null })
  } as any;
}

console.log("Supabase Initialized");
