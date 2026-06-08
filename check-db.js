import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function check() {
  console.log('Fetching all swipes...');
  const { data: swipes } = await supabase.from('swipes').select('*');
  console.log('Swipes:', swipes?.length);
  console.log(swipes);

  console.log('\nFetching all matches...');
  const { data: matches } = await supabase.from('matches').select('*');
  console.log('Matches:', matches?.length);
  console.log(matches);
}

check();
