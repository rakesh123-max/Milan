import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function check() {
  console.log('Fetching users count and emails...');
  const { data: users, error } = await supabase.from('users').select('id, email, full_name, verification_status');
  if (error) {
    console.error('Error fetching users:', error);
  } else {
    console.log('Total users:', users.length);
    console.log('Users list:', users);
  }
}

check();
