import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function run() {
  const users = [
    { email: 'dummy1@hook.com', password: 'Password123!' },
    { email: 'rakeshseervi6321@gmail.com', password: 'Password123!' },
    { email: 'rakeshseervi6321@gmail.com', password: 'Password123' },
    { email: 'rkolucifer08@gmail.com', password: 'Password123!' }
  ];

  for (const u of users) {
    console.log(`\nTrying to sign in as ${u.email}...`);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: u.email,
      password: u.password
    });

    if (error) {
      console.log(`Sign-in failed: ${error.message}`);
    } else {
      console.log(`Successfully signed in! User ID: ${data.user.id}`);
      
      // Try to fetch verification documents
      const { data: docs, error: docsErr } = await supabase
        .from('verification_documents')
        .select('*');
        
      if (docsErr) {
        console.error('Error fetching docs:', docsErr);
      } else {
        console.log(`Docs fetched (${docs.length}):`, JSON.stringify(docs, null, 2));
      }
      
      // Sign out
      await supabase.auth.signOut();
    }
  }
}

run();
