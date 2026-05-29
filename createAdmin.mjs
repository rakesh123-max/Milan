import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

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

async function createAdmin() {
  const email = 'admin@soulbound.com';
  const password = 'AdminPassword123!';

  let user;
  try {
    console.log(`Attempting to create user: ${email}...`);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    user = cred.user;
    console.log('User created successfully.');
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('User already exists, signing in...');
      const cred = await signInWithEmailAndPassword(auth, email, password);
      user = cred.user;
    } else {
      console.error('Error creating user:', err.message);
      process.exit(1);
    }
  }

  try {
    console.log(`Setting admin role in Firestore for UID: ${user.uid}...`);
    await setDoc(doc(db, 'users', user.uid), {
      id: user.uid,
      email: user.email,
      role: 'admin',
      verificationStatus: 'approved',
      isVerified: true
    }, { merge: true });
    
    console.log('\n✅ ADMIN ACCOUNT SETUP COMPLETE!');
    console.log('-----------------------------------');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log('-----------------------------------');
    console.log('You can now use these credentials to log in to the Admin Dashboard.');
    process.exit(0);
  } catch (err) {
    console.error('Error setting Firestore data:', err.message);
    process.exit(1);
  }
}

createAdmin();
