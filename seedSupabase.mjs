import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing Supabase env vars");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const dummyProfiles = [
  {
    full_name: "Aarav Khandelwal",
    age: 26,
    gender: "Male",
    city: "Pune",
    native_place: "Sikar, Rajasthan",
    community: "Khandelwal",
    gothra: "Rawat",
    height: "5'11\"",
    education: "B.Tech, IIT Bombay",
    occupation: "Software Engineer",
    father_name: "Ramesh Khandelwal",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Ready to settle down in 1-2 years",
    bio: "Tech enthusiast by day, amateur chef by night. I love exploring new places and finding the best street food in town.",
    profile_image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80",
      "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Trekking', 'Reading', 'Coding', 'Street Food']
  },
  {
    full_name: "Ananya Maheshwari",
    age: 24,
    gender: "Female",
    city: "Mumbai",
    native_place: "Jodhpur, Rajasthan",
    community: "Maheshwari",
    gothra: "Biyani",
    height: "5'5\"",
    education: "MBA in Finance",
    occupation: "Investment Banker",
    father_name: "Suresh Maheshwari",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Looking for a serious relationship",
    bio: "Ambitious and driven, but I always make time for family and a good cup of masala chai. Looking for an equal partner.",
    profile_image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Finance', 'Yoga', 'Travel', 'Chai']
  },
  {
    full_name: "Rohan Agarwal",
    age: 28,
    gender: "Male",
    city: "Bangalore",
    native_place: "Jaipur, Rajasthan",
    community: "Agarwal",
    gothra: "Garg",
    height: "5'10\"",
    education: "B.E. Computer Science",
    occupation: "Product Manager",
    father_name: "Dinesh Agarwal",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Ready to settle down",
    bio: "Building cool tech products. I love weekend getaways to Coorg and playing badminton.",
    profile_image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Product Management', 'Badminton', 'Traveling']
  },
  {
    full_name: "Priya Oswal",
    age: 25,
    gender: "Female",
    city: "Delhi",
    native_place: "Udaipur, Rajasthan",
    community: "Oswal",
    gothra: "Lodha",
    height: "5'4\"",
    education: "Fashion Design",
    occupation: "Boutique Owner",
    father_name: "Rajesh Oswal",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Looking for a serious relationship",
    bio: "Creative soul running my own boutique in South Delhi. Love exploring art galleries and historical monuments.",
    profile_image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Fashion', 'Art', 'History', 'Shopping']
  },
  {
    full_name: "Karan Rathi",
    age: 27,
    gender: "Male",
    city: "Jaipur",
    native_place: "Bikaner, Rajasthan",
    community: "Maheshwari",
    gothra: "Rathi",
    height: "6'0\"",
    education: "CA",
    occupation: "Chartered Accountant",
    father_name: "Kamal Rathi",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Ready to settle down",
    bio: "Managing finances for the family business. Enjoy playing cricket on weekends and trying out new cafes in C-Scheme.",
    profile_image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
      "https://images.unsplash.com/photo-1488161628813-04466f872be2?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Cricket', 'Business', 'Cafes']
  },
  {
    full_name: "Neha Somani",
    age: 24,
    gender: "Female",
    city: "Chennai",
    native_place: "Ajmer, Rajasthan",
    community: "Maheshwari",
    gothra: "Somani",
    height: "5'3\"",
    education: "M.Sc Data Science",
    occupation: "Data Analyst",
    father_name: "Pramod Somani",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Looking for a serious relationship",
    bio: "Numbers person! Working in tech but heavily rooted in Marwadi traditions. Let's debate which filter coffee is best.",
    profile_image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&q=80",
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Data Science', 'Filter Coffee', 'Reading']
  },
  {
    full_name: "Rahul Biyani",
    age: 29,
    gender: "Male",
    city: "Ahmedabad",
    native_place: "Jaisalmer, Rajasthan",
    community: "Maheshwari",
    gothra: "Biyani",
    height: "5'9\"",
    education: "B.Com, L.L.B",
    occupation: "Corporate Lawyer",
    father_name: "Gopal Biyani",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Ready to settle down",
    bio: "Lawyer by profession. Love discussions on politics, economy, and cinema. Let's watch a movie together.",
    profile_image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Law', 'Politics', 'Cinema']
  },
  {
    full_name: "Kavya Jain",
    age: 26,
    gender: "Female",
    city: "Surat",
    native_place: "Pali, Rajasthan",
    community: "Jain",
    gothra: "Singhi",
    height: "5'6\"",
    education: "B.Arch",
    occupation: "Interior Designer",
    father_name: "Ashok Jain",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Looking for a serious relationship",
    bio: "Designing beautiful spaces is my passion. In my free time, I love baking and painting.",
    profile_image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Interior Design', 'Baking', 'Painting']
  },
  {
    full_name: "Vikram Baheti",
    age: 28,
    gender: "Male",
    city: "Hyderabad",
    native_place: "Jodhpur, Rajasthan",
    community: "Maheshwari",
    gothra: "Baheti",
    height: "5'11\"",
    education: "M.Tech",
    occupation: "Cloud Architect",
    father_name: "Vinod Baheti",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Ready to settle down",
    bio: "Tech nerd but I balance it out with hitting the gym and playing guitar. Love Biryani (Veg!).",
    profile_image: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Gym', 'Guitar', 'Cloud Computing']
  },
  {
    full_name: "Simran Mundra",
    age: 25,
    gender: "Female",
    city: "Indore",
    native_place: "Kota, Rajasthan",
    community: "Maheshwari",
    gothra: "Mundra",
    height: "5'4\"",
    education: "BDS",
    occupation: "Dentist",
    father_name: "Prakash Mundra",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Looking for a serious relationship",
    bio: "Dentist fixing smiles! Huge foodie (Indore street food is the best). Always up for a late-night drive.",
    profile_image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Food', 'Driving', 'Movies']
  },
  {
    full_name: "Sneha Rathi",
    age: 23,
    gender: "Female",
    city: "Udaipur",
    native_place: "Udaipur, Rajasthan",
    community: "Maheshwari",
    gothra: "Rathi",
    height: "5'6\"",
    education: "B.A. Literature",
    occupation: "Content Writer",
    father_name: "Dinesh Rathi",
    lifestyle_preferences: "Vegetarian",
    relationship_intention: "Seeking a companion for life within 6-12 months.",
    bio: "I love reading romantic novels and writing poetry by the lakes of Udaipur.",
    profile_image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
    additional_images: [
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80"
    ],
    verification_status: 'approved',
    profile_completed: true,
    interests: ['Reading', 'Poetry', 'Lakes']
  }
];

async function seedProfiles() {
  console.log('Seeding Highly Realistic Dummy Profiles to Supabase...');
  
  let i = 0;
  for (const p of dummyProfiles) {
    i++;
    const email = `dummy${i}@soulbound.com`;
    const password = 'Password123!';

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          console.log(`User ${email} already exists, skipping auth sign-up.`);
          // If already exists, we could login to get ID, or just skip it.
          // For a clean db it will work.
        } else {
          console.error(`Auth error for ${p.full_name}:`, authError);
        }
        continue; // skip if error
      }

      const userId = authData.user?.id;
      if (!userId) {
        console.error("No user id returned for", p.full_name);
        continue;
      }

      const { error: dbError } = await supabase.from('users').insert({
        id: userId,
        email: email,
        ...p
      });

      if (dbError) {
        // if user already existed from before, let's update
        if (dbError.code === '23505') {
            await supabase.from('users').update({ email, ...p }).eq('id', userId);
            console.log(`Updated: ${p.full_name}`);
        } else {
            console.error(`DB error for ${p.full_name}:`, dbError);
        }
      } else {
        console.log(`Seeded: ${p.full_name}`);
      }
    } catch (err) {
      console.error(`Failed to seed ${p.full_name}`, err);
    }
  }
  console.log('Done seeding users!');
  process.exit(0);
}

seedProfiles();
