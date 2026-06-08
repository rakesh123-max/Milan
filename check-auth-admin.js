import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function run() {
  const adminEmail = 'admin@hook.com';
  const passwords = ['AdminPassword123!', 'Password123!', 'Password123'];
  
  let loggedIn = false;
  for (const pwd of passwords) {
    console.log(`Trying to sign in with password: ${pwd}`);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: pwd
    });
    
    if (error) {
      console.log(`Failed: ${error.message}`);
    } else {
      console.log(`Success! Logged in as: ${data.user.email}`);
      loggedIn = true;
      break;
    }
  }

  if (!loggedIn) {
    console.error('Could not authenticate as admin in Supabase.');
    return;
  }

  // Fetch documents and users now that we're authenticated
  console.log('\nFetching verification_documents...');
  const { data: docs, error: docsErr } = await supabase
    .from('verification_documents')
    .select('*');
    
  if (docsErr) {
    console.error('Error fetching docs:', docsErr);
  } else {
    console.log('Docs found:', JSON.stringify(docs, null, 2));
  }
}

run();
