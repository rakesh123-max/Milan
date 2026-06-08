import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function testInsert() {
  const { data: users } = await supabase.from('users').select('id').limit(2);
  if (!users || users.length < 2) {
    console.log('Not enough users');
    return;
  }
  
  const user1 = users[0].id;
  const user2 = users[1].id;

  console.log(`Testing upsert from ${user1} to ${user2}`);
  const { data, error, status } = await supabase.from('swipes').upsert({
    swiper_user_id: user1,
    swiped_user_id: user2,
    action: 'like'
  }).select();

  console.log('Error:', error);
  console.log('Data:', data);
  console.log('Status:', status);
}

testInsert();
