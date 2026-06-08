import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function check() {
  console.log('Querying function definition...');
  // We can select the definition from pg_proc using a raw SQL or we can query information_schema or run a RPC
  // Wait, let's do a simple query to see if we can read the function definition using Postgres catalog
  const { data, error } = await supabase.rpc('get_schema_info_missing', {});
  
  // Since we don't have get_schema_info_missing defined or it might fail, let's execute a direct query on pg_proc.
  // Wait, does Postgrest allow querying pg_catalog?
  // Let's try querying using postgrest:
  const { data: proc, error: procErr } = await supabase
    .from('pg_proc')
    .select('proname, prosrc')
    .eq('proname', 'get_matchmaking_feed');

  console.log('Error:', procErr);
  console.log('Proc:', proc);
}

check();
