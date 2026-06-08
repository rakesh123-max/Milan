import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

async function check() {
  const { data, error } = await supabase.rpc('get_schema_info_missing', {});
  console.log('We will query using postgrest or just select all fields');
  
  const { data: row, error: rowErr } = await supabase.from('notifications').select('*').limit(1);
  console.log('Row data keys:', row ? Object.keys(row[0] || {}) : 'no row');
}
check();
