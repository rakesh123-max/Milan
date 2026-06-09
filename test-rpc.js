const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkRPCs() {
  const { data, error } = await supabase.rpc('get_matchmaking_feed', {
    current_user_id: '72d23592-9d41-427a-8888-d17ff42e6a70'
  });
  console.log('Result:', error || 'Success');
}

checkRPCs();
