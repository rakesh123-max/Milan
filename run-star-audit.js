import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

async function createAuthenticatedUser(email, profileData) {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  
  const { data: authData, error: authError } = await client.auth.signUp({
    email,
    password: 'Password123!'
  });
  if (authError) throw authError;

  const id = authData.user.id;

  await client.from('users').insert({
    id,
    email,
    verification_status: 'approved',
    profile_completed: false,
    ...profileData
  });

  await client.from('user_consents').insert({
    user_id: id,
    privacy_policy_version: 'v1.0.0',
    terms_version: 'v1.0.0'
  });

  await client.from('users').update({
    profile_completed: true
  }).eq('id', id);

  return { client, userId: id };
}

async function runAudit() {
  try {
    console.log('--- HOOK Audit & Boost Simulation Started ---\n');

    const suffix = Date.now();
    
    // Create User A (Male, Pune, age 26, Boosted)
    const emailA = `test.aarav.${suffix}@hook.com`;
    const userA = await createAuthenticatedUser(emailA, {
      full_name: 'Test Aarav',
      gender: 'Male',
      city: 'Pune',
      native_place: 'Sikar, Rajasthan',
      community: 'Khandelwal',
      gothra: 'Rawat',
      age: 26,
      boost_start_time: new Date().toISOString(),
      boost_end_time: new Date(Date.now() + 30 * 60 * 1000).toISOString() // Boosted for 30 mins
    });

    // Create User C (Male, Pune, age 26, Not Boosted)
    const emailC = `test.abhishek.${suffix}@hook.com`;
    const userC = await createAuthenticatedUser(emailC, {
      full_name: 'Test Abhishek',
      gender: 'Male',
      city: 'Pune',
      native_place: 'Sikar, Rajasthan',
      community: 'Khandelwal',
      gothra: 'Rawat',
      age: 26
    });

    // Create User B (Female, Mumbai, age 24)
    const emailB = `test.ananya.${suffix}@hook.com`;
    const userB = await createAuthenticatedUser(emailB, {
      full_name: 'Test Ananya',
      gender: 'Female',
      city: 'Mumbai',
      native_place: 'Jodhpur, Rajasthan',
      community: 'Maheshwari',
      gothra: 'Biyani',
      age: 24
    });

    console.log('\nUsers created successfully in Auth and Public profiles.');
    console.log(`User A (Aarav - Boosted): ${userA.userId}`);
    console.log(`User C (Abhishek - Not Boosted): ${userC.userId}`);
    console.log(`User B (Ananya): ${userB.userId}`);

    // -------------------------------------------------------------
    // CASE 1: Boost Algorithm and Feed Ordering (No Super Like yet)
    // -------------------------------------------------------------
    console.log('\n--- CASE 1: Boost Algorithm & Feed Ordering Check ---');
    
    // Fetch User B's discovery feed to check ranking score and sorting
    console.log("Fetching User B's feed using get_matchmaking_feed RPC...");
    const { data: feedB1, error: feedErrB1 } = await userB.client.rpc('get_matchmaking_feed', {
      current_user_id: userB.userId,
      filter_gender: 'Male'
    });
    if (feedErrB1) throw feedErrB1;

    if (!feedB1 || feedB1.length === 0) {
      throw new Error('Feed is empty!');
    }

    const aaravInFeed1 = feedB1.find(p => p.id === userA.userId);
    const abhishekInFeed1 = feedB1.find(p => p.id === userC.userId);

    if (!aaravInFeed1 || !abhishekInFeed1) {
      throw new Error('Could not find both test users in the matchmaking feed.');
    }

    console.log(`User A (Boosted) compatibility: ${aaravInFeed1.compatibility_score}, ranking_score: ${aaravInFeed1.ranking_score}`);
    console.log(`User C (Not Boosted) compatibility: ${abhishekInFeed1.compatibility_score}, ranking_score: ${abhishekInFeed1.ranking_score}`);

    // Assert boost ranking score difference
    const scoreDiff = aaravInFeed1.ranking_score - abhishekInFeed1.ranking_score;
    console.log(`Ranking Score Difference: ${scoreDiff} (Expected: ~50)`);

    if (scoreDiff >= 45 && scoreDiff <= 55) {
      console.log('✅ Boost ranking score +50 bonus verified successfully!');
    } else {
      console.log(`❌ Boost ranking score bonus check failed. Diff was ${scoreDiff}`);
    }

    // Verify ordering (User A should be ordered before User C in the feed)
    const idxA = feedB1.findIndex(p => p.id === userA.userId);
    const idxC = feedB1.findIndex(p => p.id === userC.userId);
    console.log(`Feed positions: User A (Boosted) at index ${idxA}, User C (Not Boosted) at index ${idxC}`);
    if (idxA < idxC) {
      console.log('✅ Boosted user ordered higher in discovery feed verified successfully!');
    } else {
      console.log('❌ Boosted user ordering verification failed!');
    }

    // Verify verification_status in discovery feed
    console.log(`User A verification status: "${aaravInFeed1.verification_status}"`);
    if (aaravInFeed1.verification_status === 'approved') {
      console.log('✅ verification_status is "approved" in the discovery feed!');
    } else {
      console.log('❌ verification_status is not "approved"!');
    }

    // -------------------------------------------------------------
    // CASE 2: User A sends Super Like with custom message to User B
    // -------------------------------------------------------------
    console.log('\n--- CASE 2: User A sends Star/Super Like to User B ---');
    
    // User A sends Super Like to User B
    const customMessageText = 'Hello Ananya, I love your interest in Masala Chai!';
    const { error: swipeErr1 } = await userA.client.from('swipes').upsert({
      swiper_user_id: userA.userId,
      swiped_user_id: userB.userId,
      action: 'super_like',
      message: customMessageText
    });
    if (swipeErr1) throw swipeErr1;
    console.log(`Step 1: User A upserted super_like swipe to User B with message: "${customMessageText}"`);

    // Notification created with sender message
    const expectedNotifMessage = `Test Aarav: "${customMessageText}"`;
    const { error: notifErr1 } = await userA.client.from('notifications').insert({
      user_id: userB.userId,
      sender_id: userA.userId,
      type: 'super_like',
      title: 'Priority Star!',
      message: expectedNotifMessage
    });
    if (notifErr1) throw notifErr1;
    console.log(`Step 2: Notification sent to User B with body: "${expectedNotifMessage}"`);

    // Fetch User B's discovery feed to check priority level (Super Liked user should be first)
    console.log("Step 3: Fetching User B's feed after Super Like...");
    const { data: feedB2, error: feedErrB2 } = await userB.client.rpc('get_matchmaking_feed', {
      current_user_id: userB.userId,
      filter_gender: 'Male'
    });
    if (feedErrB2) throw feedErrB2;

    const aaravProfileInFeed = feedB2.find(p => p.id === userA.userId);
    if (aaravProfileInFeed) {
      console.log(`Found User A in User B's feed: hasSuperLikedMe: ${aaravProfileInFeed.has_super_liked_me}, super_like_message: "${aaravProfileInFeed.super_like_message}"`);
      if (aaravProfileInFeed.super_like_message === customMessageText) {
        console.log('✅ Custom message fetched correctly from matchmaking feed!');
      } else {
        console.log('❌ Custom message mismatch in matchmaking feed!');
      }
    } else {
      console.log('❌ User A not found in User B\'s feed.');
    }

    // Check priority index: User A has priority_level = 0, so should be index 0
    const idxA2 = feedB2.findIndex(p => p.id === userA.userId);
    console.log(`User A (Super Liked) position in feed: index ${idxA2}`);
    if (idxA2 === 0) {
      console.log('✅ Super Liked user has top priority (index 0) verified successfully!');
    } else {
      console.log('❌ Super Liked user priority ordering failed!');
    }

    // Verify raw DB swipes entry
    const { data: swipeCheck, error: swipeCheckErr } = await userB.client
      .from('swipes')
      .select('*')
      .eq('swiper_user_id', userA.userId)
      .eq('swiped_user_id', userB.userId)
      .single();
    if (swipeCheckErr) throw swipeCheckErr;
    console.log(`Step 4: Checked swipes table. Message in DB: "${swipeCheck.message}"`);
    if (swipeCheck.message === customMessageText) {
      console.log('✅ Swipes table verified successfully!');
    } else {
      console.log('❌ Swipes table verification failed!');
    }

    // Verify raw DB notifications entry
    const { data: notifCheck, error: notifCheckErr } = await userB.client
      .from('notifications')
      .select('*')
      .eq('user_id', userB.userId)
      .eq('sender_id', userA.userId)
      .eq('type', 'super_like')
      .single();
    if (notifCheckErr) throw notifCheckErr;
    console.log(`Step 5: Checked notifications table. Message in DB: "${notifCheck.message}"`);
    if (notifCheck.message === expectedNotifMessage) {
      console.log('✅ Notifications table verified successfully!');
    } else {
      console.log('❌ Notifications table verification failed!');
    }

    // Set verification pending for cleanup
    await userA.client.from('users').update({ verification_status: 'pending' }).eq('id', userA.userId);
    await userC.client.from('users').update({ verification_status: 'pending' }).eq('id', userC.userId);
    await userB.client.from('users').update({ verification_status: 'pending' }).eq('id', userB.userId);
    console.log('\nAudit users cleanup pending status complete.');

  } catch (err) {
    console.error('Audit simulation failed with error:', err);
  }
}

runAudit();
