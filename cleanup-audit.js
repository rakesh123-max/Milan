import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function cleanup() {
  console.log('Querying test users...');
  const { data: users, error } = await supabase
    .from('users')
    .select('email')
    .or('email.like.test.aarav%,email.like.test.ananya%');

  if (error) {
    console.error('Error fetching users:', error);
    return;
  }

  console.log(`Found ${users.length} test users to clean up.`);

  for (const u of users) {
    try {
      const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
      
      const { data: authData, error: authErr } = await client.auth.signInWithPassword({
        email: u.email,
        password: 'Password123!'
      });

      if (authErr) {
        console.error(`Failed to log in as ${u.email}:`, authErr.message);
        continue;
      }

      const { error: updateErr } = await client
        .from('users')
        .update({ verification_status: 'pending' })
        .eq('id', authData.user.id);

      if (updateErr) {
        console.error(`Failed to update ${u.email}:`, updateErr.message);
      } else {
        console.log(`Successfully set ${u.email} verification_status to pending.`);
      }
    } catch (err) {
      console.error(`Error processing ${u.email}:`, err);
    }
  }

  console.log('Cleanup completed.');
}

cleanup();
