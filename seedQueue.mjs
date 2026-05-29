import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyA1crA3SppKhBVqVvfl9ehyxr2-O-VrksI",
  authDomain: "thaaro-aapp.firebaseapp.com",
  projectId: "thaaro-aapp",
  storageBucket: "thaaro-aapp.firebasestorage.app",
  messagingSenderId: "765578515588",
  appId: "1:765578515588:web:fd126c828e1213f76a9ed1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const PENDING_EMAIL = 'pending_user_2@example.com';
const PENDING_PASS = 'TestPass123!';

async function seedPending() {
  console.log('Creating/Authenticating test user...');
  let uid = '';
  try {
    const cred = await createUserWithEmailAndPassword(auth, PENDING_EMAIL, PENDING_PASS);
    uid = cred.user.uid;
    console.log('Created new user:', uid);
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      const cred = await signInWithEmailAndPassword(auth, PENDING_EMAIL, PENDING_PASS);
      uid = cred.user.uid;
      console.log('Logged into existing user:', uid);
    } else {
      console.error('Auth failed.', err);
      return;
    }
  }
  
  const dummyPendingUser = {
    id: uid,
    name: 'Riya Gupta',
    age: 23, 
    gender: 'Female',
    city: 'Ahmedabad',
    education: 'BBA',
    occupation: 'Marketing Analyst',
    fathersName: 'Sanjay Gupta',
    gothra: 'Gupta',
    subCommunity: 'Agarwal',
    nativePlace: 'Surat, Gujarat',
    diet: 'Vegetarian',
    marriageIntent: 'Looking for a serious relationship',
    about: 'I love trying out new cuisines and travelling! Looking for someone who shares my vibe.',
    height: "5'4\"",
    imageUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80',
    verificationStatus: 'pending',
    isVerified: false,
    isBanned: false
  };

  const dummyVerificationRequest = {
    id: uid,
    frontIdUrl: 'https://images.unsplash.com/photo-1622359409890-4e7cb8df4b37?w=400&q=80',
    backIdUrl: 'https://images.unsplash.com/photo-1622359409890-4e7cb8df4b37?w=400&q=80',
    selfieUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80',
    status: 'pending',
    submittedAt: serverTimestamp()
  };

  console.log('Writing to Firestore as the user...');
  try {
    await setDoc(doc(db, 'users', uid), dummyPendingUser);
    await setDoc(doc(db, 'verificationQueue', uid), dummyVerificationRequest);
    console.log('Successfully added a pending verification request for testing!');
  } catch (err) {
    console.error('Failed to write to Firestore:', err);
  }
  process.exit(0);
}

seedPending();
