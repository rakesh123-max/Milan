const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testFetchAndSwipe() {
  // Use email/password to login to get a real session if possible, 
  // or we can just call RPC with anon key (which we did earlier, and it worked).
  
  // Let's get the first user in the database
  const { data: users } = await supabase.from('users').select('id, full_name').limit(1);
  if (!users || users.length === 0) return console.log('no users');
  
  const current_user_id = users[0].id;
  console.log(`Simulating for user: ${current_user_id} (${users[0].full_name})`);

  // Fetch feed
  const { data: feedProfiles, error: feedError } = await supabase.rpc('get_matchmaking_feed', {
    current_user_id: current_user_id,
    filter_city: 'All',
    filter_diet: 'All',
    filter_community: 'All',
    filter_gender: 'All',
    filter_age_min: 18,
    filter_age_max: 80,
    limit_val: 20,
    offset_val: 0
  });

  if (feedError) return console.error('Feed error:', feedError);

  console.log('Feed returned', feedProfiles.length, 'profiles');
  
  if (feedProfiles.length > 0) {
    console.log('First profile in feed:', feedProfiles[0].id, feedProfiles[0].full_name);
    console.log('Is it the same as current_user_id?', feedProfiles[0].id === current_user_id);
    
    // Now try to swipe on the first profile
    // Note: without auth, process_swipe will throw "Not authenticated".
    // But we can check if the feed contains the current_user_id anywhere.
    const hasSelf = feedProfiles.some(p => p.id === current_user_id);
    console.log('Does feed contain current user anywhere?', hasSelf);
  }
}

testFetchAndSwipe();
