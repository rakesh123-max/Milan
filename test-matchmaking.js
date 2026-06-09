import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

// We need valid user credentials to test. 
// You can supply these via environment variables or hardcode dummy users.
const USER_A_EMAIL = 'dummy1@hook.com'; // Replace with a real Free User A
const USER_B_EMAIL = 'rakeshseervi6321@gmail.com'; // Replace with a real Free User B
const PASSWORD = 'Password123!'; 

async function runTests() {
  console.log('--- STARTING MATCHMAKING ENGINE TESTS ---');
  
  // 1. Sign in User A
  console.log(`\nSigning in as ${USER_A_EMAIL}...`);
  const { data: authA, error: errA } = await supabase.auth.signInWithPassword({
    email: USER_A_EMAIL,
    password: PASSWORD
  });

  if (errA) {
    console.error('Failed to sign in User A. Please ensure the user exists and credentials are correct.');
    return;
  }
  
  const userAId = authA.user.id;
  console.log('User A Signed In. ID:', userAId);

  // Phase 2: Test Likes Limit (Assuming we use a dummy target)
  console.log('\n--- PHASE 2: LIKES LIMIT TEST (Free User) ---');
  let likesSuccess = 0;
  let likesFailed = 0;
  const dummyTargetId = '00000000-0000-0000-0000-000000000000'; // We might get a foreign key constraint error if we use 000. Let's fetch some random users.

  const { data: otherUsers } = await supabase.from('users').select('id').neq('id', userAId).limit(20);
  
  if (!otherUsers || otherUsers.length < 16) {
    console.log('Not enough other users in the DB to test 16 likes. Please seed more users or run manually.');
  } else {
    for (let i = 0; i < 16; i++) {
      const targetId = otherUsers[i].id;
      const { data, error } = await supabase.rpc('process_swipe', {
        target_user_id: targetId,
        swipe_action: 'like'
      });

      if (error) {
        console.log(`Like ${i+1}: FAILED (Expected if > 15) - ${error.message}`);
        likesFailed++;
      } else {
        console.log(`Like ${i+1}: SUCCESS`);
        likesSuccess++;
      }
    }
    console.log(`RESULT: ${likesSuccess} succeeded, ${likesFailed} failed. Expected: 15 / 1.`);
  }

  // Phase 3: Test Stars Limit
  console.log('\n--- PHASE 3: STARS LIMIT TEST (Free User) ---');
  let starsSuccess = 0;
  let starsFailed = 0;

  for (let i = 0; i < 12; i++) {
    // Pick another user to super_like
    const targetId = otherUsers[i % otherUsers.length].id;
    const { data, error } = await supabase.rpc('process_swipe', {
      target_user_id: targetId,
      swipe_action: 'super_like'
    });

    if (error) {
      console.log(`Star ${i+1}: FAILED (Expected if > 10) - ${error.message}`);
      starsFailed++;
    } else {
      console.log(`Star ${i+1}: SUCCESS`);
      starsSuccess++;
    }
  }
  console.log(`RESULT: ${starsSuccess} succeeded, ${starsFailed} failed. Expected: 10 / 2 (Assuming Free user with 0 star balance).`);

  // Phase 4 & 5: Match & Chat Creation
  console.log('\n--- PHASE 4 & 5: MUTUAL MATCH & CHAT TEST ---');
  
  // Sign out User A, Sign in User B
  await supabase.auth.signOut();
  
  const { data: authB, error: errB } = await supabase.auth.signInWithPassword({
    email: USER_B_EMAIL,
    password: PASSWORD
  });

  if (errB) {
    console.error('Failed to sign in User B.');
    return;
  }
  
  const userBId = authB.user.id;
  console.log(`User B Signed In. ID: ${userBId}`);

  // User B likes User A
  console.log('User B swiping Like on User A...');
  const { data: matchData, error: matchErr } = await supabase.rpc('process_swipe', {
    target_user_id: userAId,
    swipe_action: 'like'
  });

  if (matchErr) {
    console.log('Error User B liking User A:', matchErr.message);
  } else {
    console.log('Swipe RPC returned:', matchData);
    if (matchData.mutual_match) {
      console.log('Mutual Match Detected by server!');
      console.log(`Match ID: ${matchData.match_id}, Chat ID: ${matchData.chat_id}`);
    } else {
      console.log('No mutual match yet. (User A must like User B for this test to succeed).');
    }
  }

  console.log('\n--- TEST EXECUTION COMPLETE ---');
  console.log('Please cross-verify the results in the Supabase Dashboard.');
  process.exit(0);
}

runTests();
