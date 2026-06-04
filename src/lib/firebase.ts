import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBu6OjXP_JdbnYPPZ0taTIWEfqxz3ULdkk",
  authDomain: "presidency-olympiad.firebaseapp.com",
  projectId: "presidency-olympiad",
  storageBucket: "presidency-olympiad.firebasestorage.app",
  messagingSenderId: "763428851912",
  appId: "1:763428851912:web:b3ed41acdbd21282a8d5fd",
  measurementId: "G-T829XP6D32"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
