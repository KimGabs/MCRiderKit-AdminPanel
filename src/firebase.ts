import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";

// The user-provided Firebase Web configuration
export const firebaseConfig = {
  apiKey: "AIzaSyANmePD0o7uJ998uo08USyN1R-Ji-CDvdg",
  authDomain: "mcriderkit-18.firebaseapp.com",
  databaseURL: "https://mcriderkit-18-default-rtdb.firebaseio.com",
  projectId: "mcriderkit-18",
  storageBucket: "mcriderkit-18.firebasestorage.app",
  messagingSenderId: "977352458439",
  appId: "1:977352458439:web:4016fff8939a7e2f4e3ee2"
};

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const rtdb = getDatabase(app);
export const db = getFirestore(app);

// Authentication Helpers
export const googleProvider = new GoogleAuthProvider();

export async function loginWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Google authentication error:", error);
    throw error;
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Logout error:", error);
    throw error;
  }
}
