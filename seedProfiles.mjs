import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyA1crA3SppKhBVqVvfl9ehyxr2-O-VrksI",
  authDomain: "thaaro-aapp.firebaseapp.com",
  projectId: "thaaro-aapp",
  storageBucket: "thaaro-aapp.firebasestorage.app",
  messagingSenderId: "765578515588",
  appId: "1:765578515588:web:fd126c828e1213f76a9ed1"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const dummyProfiles = [
  {
    id: 'dummy_user_1',
    name: 'Priya Maheshwari',
    age: 26,
    gender: 'Female',
    city: 'Mumbai',
    education: 'MBA, NMIMS',
    occupation: 'Marketing Manager',
    fathersName: 'Rajesh Maheshwari',
    gothra: 'Kashyap',
    subCommunity: 'Maheshwari',
    nativePlace: 'Jodhpur, Rajasthan',
    diet: 'Pure Vegetarian',
    fitness: 'Yoga & Pilates',
    marriageIntent: 'Ready to settle in 1-2 years',
    about: 'I am a career-oriented person who deeply values our Marwadi roots and traditions. Looking for someone who balances modern ambitions with family values.',
    height: "5'6\"",
    income: '₹15 LPA',
    interests: ['Yoga', 'Travel', 'Art', 'Temple Visits'],
    imageUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=400&auto=format&fit=crop',
    photos: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=400&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400&auto=format&fit=crop'
    ],
    verificationStatus: 'approved',
    isVerified: true,
    isBanned: false,
    compatibilityPct: 94
  },
  {
    id: 'dummy_user_2',
    name: 'Rahul Agarwal',
    age: 29,
    gender: 'Male',
    city: 'Bangalore',
    education: 'B.Tech, IIT Bombay',
    occupation: 'Software Engineer',
    fathersName: 'Suresh Agarwal',
    gothra: 'Bansal',
    subCommunity: 'Agarwal',
    nativePlace: 'Jaipur, Rajasthan',
    diet: 'Pure Vegetarian',
    fitness: 'Gym 4x a week',
    marriageIntent: 'Seeking a companion within 6-12 months',
    about: 'Tech enthusiast by day, foodie by night. I love exploring new cafes in Koramangala but my heart belongs to authentic Dal Baati.',
    height: "5'11\"",
    income: '₹35 LPA',
    interests: ['Tech', 'Gaming', 'Cooking', 'Music'],
    imageUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=400&auto=format&fit=crop',
    photos: [
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=400&auto=format&fit=crop'
    ],
    verificationStatus: 'approved',
    isVerified: true,
    isBanned: false,
    compatibilityPct: 88
  },
  {
    id: 'dummy_user_3',
    name: 'Neha Oswal',
    age: 25,
    gender: 'Female',
    city: 'Pune',
    education: 'CA Finalist',
    occupation: 'Financial Analyst',
    fathersName: 'Prakash Oswal',
    gothra: 'Garg',
    subCommunity: 'Oswal',
    nativePlace: 'Bikaner, Rajasthan',
    diet: 'Pure Vegetarian',
    fitness: 'Morning runs',
    marriageIntent: 'Ready to settle in 1-2 years',
    about: 'Passionate about finance and numbers. I come from a close-knit family and am looking for someone with strong ethics and a good sense of humor.',
    height: "5'4\"",
    income: '₹12 LPA',
    interests: ['Reading', 'Fitness', 'Movies', 'Music'],
    imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=400&auto=format&fit=crop'
    ],
    verificationStatus: 'approved',
    isVerified: true,
    isBanned: false,
    compatibilityPct: 91
  },
  {
    id: 'dummy_user_4',
    name: 'Vikram Khandelwal',
    age: 31,
    gender: 'Male',
    city: 'Delhi',
    education: 'B.Com, DU',
    occupation: 'Business Owner',
    fathersName: 'Om Prakash Khandelwal',
    gothra: 'Goyal',
    subCommunity: 'Khandelwal',
    nativePlace: 'Alwar, Rajasthan',
    diet: 'Pure Vegetarian',
    fitness: 'Cricket on weekends',
    marriageIntent: 'Seeking a companion within 6-12 months',
    about: 'Running my own textiles business in Chandni Chowk. Family is everything to me. I believe in mutual respect and building an empire together.',
    height: "5'10\"",
    income: '₹50 LPA',
    interests: ['Entrepreneurship', 'Cricket', 'Travel'],
    imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop',
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop'
    ],
    verificationStatus: 'approved',
    isVerified: true,
    isBanned: false,
    compatibilityPct: 85
  },
  {
    id: 'dummy_user_5',
    name: 'Anjali Sharma',
    age: 27,
    gender: 'Female',
    city: 'Jaipur',
    education: 'B.Arch',
    occupation: 'Architect',
    fathersName: 'Devendra Sharma',
    gothra: 'Bharadwaj',
    subCommunity: 'Other',
    nativePlace: 'Udaipur, Rajasthan',
    diet: 'Vegetarian (Eggitarian)',
    fitness: 'Swimming',
    marriageIntent: 'Open to serious matchmaking',
    about: 'Creative, ambitious, and slightly obsessed with interior design. Looking for a partner to travel the world with and build a beautiful home.',
    height: "5'7\"",
    income: '₹18 LPA',
    interests: ['Art', 'Design', 'Swimming', 'Travel'],
    imageUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=400&auto=format&fit=crop',
    photos: [
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=400&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1517365830460-955ce3ccd263?q=80&w=400&auto=format&fit=crop'
    ],
    verificationStatus: 'approved',
    isVerified: true,
    isBanned: false,
    compatibilityPct: 96
  }
];

async function seedDatabase() {
  console.log('Authenticating as Admin...');
  try {
    await signInWithEmailAndPassword(auth, 'admin@soulbound.com', 'AdminPassword123!');
  } catch (err) {
    console.error('Auth failed. Make sure admin account exists.', err);
    return;
  }
  
  console.log('Starting seed process...');
  let successCount = 0;
  for (const profile of dummyProfiles) {
    try {
      await setDoc(doc(db, 'users', profile.id), profile);
      console.log(`Successfully added: ${profile.name}`);
      successCount++;
    } catch (err) {
      console.error(`Failed to add ${profile.name}:`, err);
    }
  }
  console.log(`\nDone! Successfully seeded ${successCount}/${dummyProfiles.length} profiles.`);
  process.exit(0);
}

seedDatabase();
