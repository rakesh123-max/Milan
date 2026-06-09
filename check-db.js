const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env', 'utf8');
const urlMatch = envFile.match(/EXPO_PUBLIC_SUPABASE_URL=(.*)/);
const keyMatch = envFile.match(/EXPO_PUBLIC_SUPABASE_ANON_KEY=(.*)/);

const supabase = createClient(urlMatch[1].trim(), keyMatch[1].trim());

async function test() {
  const { data: users, error: uErr } = await supabase.from('users').select('id').limit(5);
  console.log('Users:', users);
  
  // Login as a specific user to test RLS
  // Wait, we don't have password. We can't test RLS accurately using supabase-js without auth.
  // BUT we can use the service_role key to check the raw data!
  const serviceKeyMatch = envFile.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/);
  if (serviceKeyMatch) {
    const adminSupabase = createClient(urlMatch[1].trim(), serviceKeyMatch[1].trim());
    const { data: chats } = await adminSupabase.from('chats').select('*, matches(*)').limit(1);
    console.log('Chats:', JSON.stringify(chats, null, 2));
    
    if (chats && chats.length > 0) {
      const { data: msgs, error } = await adminSupabase.from('messages').select('*').eq('chat_id', chats[0].id);
      console.log('Messages Error:', error);
      console.log('Messages:', JSON.stringify(msgs, null, 2));
    }
  } else {
    console.log('No service key found');
  }
}

test();
