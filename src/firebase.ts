import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA1crA3SppKhBVqVvfl9ehyxr2-O-VrksI",
  authDomain: "thaaro-aapp.firebaseapp.com",
  projectId: "thaaro-aapp",
  storageBucket: "thaaro-aapp.firebasestorage.app",
  messagingSenderId: "765578515588",
  appId: "1:765578515588:web:fd126c828e1213f76a9ed1",
  measurementId: "G-J2X9HD2Z3T"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Analytics conditionally to prevent crashes in environments where analytics isn't supported (e.g. private/incognito tabs)
let analytics = null;
isSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
}).catch((err) => {
  console.warn("Firebase Analytics is not supported in this environment:", err);
});

// Initialize Auth, Firestore, and Storage Services
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, analytics, auth, db, storage };

