import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function run() {
  const email = `uploader.test.${Date.now()}@hook.com`;
  const password = 'Password123!';

  console.log(`1. Signing up test user: ${email}...`);
  const { data: authData, error: authErr } = await supabase.auth.signUp({
    email,
    password
  });

  if (authErr) {
    console.error('Sign-up failed:', authErr.message);
    return;
  }

  const userId = authData.user?.id;
  console.log(`Sign-up successful. User ID: ${userId}`);

  // Create a dummy blob/buffer
  const dummyContent = 'Hello World - Test Image Content';
  const buffer = Buffer.from(dummyContent, 'utf-8');

  console.log('2. Attempting to upload to verification-documents storage bucket...');
  const path = `${userId}/test_upload_${Date.now()}.txt`;
  
  const { data: uploadData, error: uploadErr } = await supabase.storage
    .from('verification-documents')
    .upload(path, buffer, {
      contentType: 'text/plain',
      upsert: true
    });

  if (uploadErr) {
    console.error('❌ Upload failed:', uploadErr);
  } else {
    console.log('✅ Upload succeeded!', uploadData);
    
    // Get public URL
    const publicUrl = supabase.storage
      .from('verification-documents')
      .getPublicUrl(path).data.publicUrl;
    console.log('Public URL:', publicUrl);
    
    // Attempt to fetch it
    console.log('3. Attempting to fetch public URL...');
    try {
      const fetchRes = await fetch(publicUrl);
      const text = await fetchRes.text();
      console.log(`Fetch response status: ${fetchRes.status}`);
      console.log(`Fetch content: ${text.substring(0, 100)}`);
    } catch (fetchErr) {
      console.error('Fetch failed:', fetchErr);
    }
  }

  // Clean up auth user if possible
  console.log('4. Signing out.');
  await supabase.auth.signOut();
}

run();
