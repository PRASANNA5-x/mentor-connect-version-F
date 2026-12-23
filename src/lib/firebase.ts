import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  type Auth,
  type ConfirmationResult,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let confirmationResult: ConfirmationResult | null = null;
let recaptchaVerifier: RecaptchaVerifier | null = null;

function ensureFirebaseAuth(): Auth {
  if (!firebaseConfig.apiKey) {
    throw new Error("Phone OTP is not configured (missing VITE_FIREBASE_API_KEY).");
  }
  if (!firebaseApp) {
    firebaseApp = initializeApp(firebaseConfig);
  }
  if (!firebaseAuth) {
    firebaseAuth = getAuth(firebaseApp);
  }
  return firebaseAuth;
}

function getRecaptchaVerifier() {
  const auth = ensureFirebaseAuth();
  if (!recaptchaVerifier) {
    recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
      size: "invisible",
    });
  }
  return recaptchaVerifier;
}

export async function sendFirebasePhoneOtp(phone: string) {
  const auth = ensureFirebaseAuth();
  confirmationResult = await signInWithPhoneNumber(auth, phone, getRecaptchaVerifier());
}

export async function verifyFirebasePhoneOtp(otp: string) {
  if (!confirmationResult) {
    throw new Error("Send a phone OTP before verifying it.");
  }

  const auth = ensureFirebaseAuth();
  const result = await confirmationResult.confirm(otp);
  const idToken = await result.user.getIdToken();
  confirmationResult = null;
  await signOut(auth);
  return idToken;
}

export function resetFirebaseRecaptcha() {
  recaptchaVerifier?.clear();
  recaptchaVerifier = null;
  confirmationResult = null;
}
