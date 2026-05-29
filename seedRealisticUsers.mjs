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
    id: "dummy_pune_1",
    name: "Aarav Khandelwal",
    age: 26,
    gender: "Male",
    city: "Pune",
    nativePlace: "Sikar, Rajasthan",
    subCommunity: "Khandelwal",
    gothra: "Rawat",
    height: "5'11\"",
    education: "B.Tech, IIT Bombay",
    occupation: "Software Engineer",
    fathersName: "Ramesh Khandelwal",
    diet: "Vegetarian",
    marriageIntent: "Ready to settle down in 1-2 years",
    about: "Tech enthusiast by day, amateur chef by night. I love exploring new places and finding the best street food in town.",
    imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80",
      "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Trekking', 'Reading', 'Coding', 'Street Food'],
    compatibilityPct: 92
  },
  {
    id: "dummy_mumbai_1",
    name: "Ananya Maheshwari",
    age: 24,
    gender: "Female",
    city: "Mumbai",
    nativePlace: "Jodhpur, Rajasthan",
    subCommunity: "Maheshwari",
    gothra: "Biyani",
    height: "5'5\"",
    education: "MBA in Finance",
    occupation: "Investment Banker",
    fathersName: "Suresh Maheshwari",
    diet: "Vegetarian",
    marriageIntent: "Looking for a serious relationship",
    about: "Ambitious and driven, but I always make time for family and a good cup of masala chai. Looking for an equal partner.",
    imageUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Finance', 'Yoga', 'Travel', 'Chai'],
    compatibilityPct: 88
  },
  {
    id: "dummy_bangalore_1",
    name: "Rohan Agarwal",
    age: 28,
    gender: "Male",
    city: "Bangalore",
    nativePlace: "Jaipur, Rajasthan",
    subCommunity: "Agarwal",
    gothra: "Garg",
    height: "5'10\"",
    education: "B.E. Computer Science",
    occupation: "Product Manager",
    fathersName: "Dinesh Agarwal",
    diet: "Vegetarian",
    marriageIntent: "Ready to settle down",
    about: "Building cool tech products. I love weekend getaways to Coorg and playing badminton.",
    imageUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Product Management', 'Badminton', 'Traveling'],
    compatibilityPct: 95
  },
  {
    id: "dummy_delhi_1",
    name: "Priya Oswal",
    age: 25,
    gender: "Female",
    city: "Delhi",
    nativePlace: "Udaipur, Rajasthan",
    subCommunity: "Oswal",
    gothra: "Lodha",
    height: "5'4\"",
    education: "Fashion Design",
    occupation: "Boutique Owner",
    fathersName: "Rajesh Oswal",
    diet: "Vegetarian",
    marriageIntent: "Looking for a serious relationship",
    about: "Creative soul running my own boutique in South Delhi. Love exploring art galleries and historical monuments.",
    imageUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Fashion', 'Art', 'History', 'Shopping'],
    compatibilityPct: 81
  },
  {
    id: "dummy_jaipur_1",
    name: "Karan Rathi",
    age: 27,
    gender: "Male",
    city: "Jaipur",
    nativePlace: "Bikaner, Rajasthan",
    subCommunity: "Maheshwari",
    gothra: "Rathi",
    height: "6'0\"",
    education: "CA",
    occupation: "Chartered Accountant",
    fathersName: "Kamal Rathi",
    diet: "Vegetarian",
    marriageIntent: "Ready to settle down",
    about: "Managing finances for the family business. Enjoy playing cricket on weekends and trying out new cafes in C-Scheme.",
    imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
      "https://images.unsplash.com/photo-1488161628813-04466f872be2?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Cricket', 'Business', 'Cafes'],
    compatibilityPct: 76
  },
  {
    id: "dummy_chennai_1",
    name: "Neha Somani",
    age: 24,
    gender: "Female",
    city: "Chennai",
    nativePlace: "Ajmer, Rajasthan",
    subCommunity: "Maheshwari",
    gothra: "Somani",
    height: "5'3\"",
    education: "M.Sc Data Science",
    occupation: "Data Analyst",
    fathersName: "Pramod Somani",
    diet: "Vegetarian",
    marriageIntent: "Looking for a serious relationship",
    about: "Numbers person! Working in tech but heavily rooted in Marwadi traditions. Let's debate which filter coffee is best.",
    imageUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&q=80",
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Data Science', 'Filter Coffee', 'Reading'],
    compatibilityPct: 89
  },
  {
    id: "dummy_ahmedabad_1",
    name: "Rahul Biyani",
    age: 29,
    gender: "Male",
    city: "Ahmedabad",
    nativePlace: "Jaisalmer, Rajasthan",
    subCommunity: "Maheshwari",
    gothra: "Biyani",
    height: "5'9\"",
    education: "B.Com, L.L.B",
    occupation: "Corporate Lawyer",
    fathersName: "Gopal Biyani",
    diet: "Vegetarian",
    marriageIntent: "Ready to settle down",
    about: "Lawyer by profession. Love discussions on politics, economy, and cinema. Let's watch a movie together.",
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Law', 'Politics', 'Cinema'],
    compatibilityPct: 84
  },
  {
    id: "dummy_surat_1",
    name: "Kavya Jain",
    age: 26,
    gender: "Female",
    city: "Surat",
    nativePlace: "Pali, Rajasthan",
    subCommunity: "Jain",
    gothra: "Singhi",
    height: "5'6\"",
    education: "B.Arch",
    occupation: "Interior Designer",
    fathersName: "Ashok Jain",
    diet: "Vegetarian",
    marriageIntent: "Looking for a serious relationship",
    about: "Designing beautiful spaces is my passion. In my free time, I love baking and painting.",
    imageUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Interior Design', 'Baking', 'Painting'],
    compatibilityPct: 91
  },
  {
    id: "dummy_hyderabad_1",
    name: "Vikram Baheti",
    age: 28,
    gender: "Male",
    city: "Hyderabad",
    nativePlace: "Jodhpur, Rajasthan",
    subCommunity: "Maheshwari",
    gothra: "Baheti",
    height: "5'11\"",
    education: "M.Tech",
    occupation: "Cloud Architect",
    fathersName: "Vinod Baheti",
    diet: "Vegetarian",
    marriageIntent: "Ready to settle down",
    about: "Tech nerd but I balance it out with hitting the gym and playing guitar. Love Biryani (Veg!).",
    imageUrl: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Gym', 'Guitar', 'Cloud Computing'],
    compatibilityPct: 87
  },
  {
    id: "dummy_indore_1",
    name: "Simran Mundra",
    age: 25,
    gender: "Female",
    city: "Indore",
    nativePlace: "Kota, Rajasthan",
    subCommunity: "Maheshwari",
    gothra: "Mundra",
    height: "5'4\"",
    education: "BDS",
    occupation: "Dentist",
    fathersName: "Prakash Mundra",
    diet: "Vegetarian",
    marriageIntent: "Looking for a serious relationship",
    about: "Dentist fixing smiles! Huge foodie (Indore street food is the best). Always up for a late-night drive.",
    imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80",
    photos: [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80"
    ],
    isVerified: true,
    verificationStatus: 'approved',
    interests: ['Food', 'Driving', 'Movies'],
    compatibilityPct: 93
  }
];

async function seedProfiles() {
  console.log('Authenticating as Admin...');
  try {
    await signInWithEmailAndPassword(auth, 'admin@soulbound.com', 'AdminPassword123!');
  } catch (err) {
    console.error('Auth failed.', err);
    return;
  }

  console.log('Seeding 10 highly realistic dummy profiles...');
  for (const p of dummyProfiles) {
    try {
      await setDoc(doc(db, 'users', p.id), p);
      console.log(`Seeded: ${p.name}`);
    } catch (err) {
      console.error(`Failed to seed ${p.name}`, err);
    }
  }
  console.log('Done!');
  process.exit(0);
}

seedProfiles();
