import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function check() {
  console.log('--- USERS ---');
  const { data: users, error: err1 } = await supabase.from('users').select('*');
  if (err1) {
    console.error('Error fetching users:', err1);
  } else {
    console.log(users.map(u => ({ id: u.id, name: u.full_name, email: u.email, profile_image: u.profile_image, verification_status: u.verification_status })));
  }

  console.log('\n--- VERIFICATION DOCUMENTS ---');
  const { data: docs, error: err2 } = await supabase.from('verification_documents').select('*');
  if (err2) {
    console.error('Error fetching verification documents:', err2);
  } else {
    console.log(docs);
  }
}

check();
