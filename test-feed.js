const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testFeed() {
  console.log('Testing get_matchmaking_feed...');
  
  // Get an existing user
  const { data: users, error: userError } = await supabase.from('users').select('id').limit(1);
  if (userError) {
    console.error('Error getting user:', userError);
    return;
  }
  if (!users || users.length === 0) {
    console.log('No users found.');
    return;
  }
  
  const userId = users[0].id;
  console.log(`Using test user ID: ${userId}`);

  const { data, error } = await supabase.rpc('get_matchmaking_feed', {
    current_user_id: userId,
    filter_city: 'All',
    filter_diet: 'All',
    filter_community: 'All',
    filter_gender: 'All',
    filter_age_min: 18,
    filter_age_max: 80,
    limit_val: 20,
    offset_val: 0
  });

  if (error) {
    console.error('\nRPC Error:', error);
  } else {
    console.log('\nSuccess! Fetched rows:', data?.length);
    if (data?.length > 0) {
      console.log('First profile fields:', Object.keys(data[0]));
      console.log('Returned IDs:', data.map(d => d.id));
      console.log('Is user in feed?', data.some(d => d.id === userId));
    }
  }
}

testFeed();
