import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
dotenv.config({
  path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env'),
});

const isProduction = (process.env.NODE_ENV || '').toLowerCase() === 'production';

// ---------------------------------------------------------------------------
// SMTP env vars – required for email OTP delivery
// ---------------------------------------------------------------------------
const requiredSmtpVars = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
const missingSmtp = requiredSmtpVars.filter((v) => !String(process.env[v] || '').trim());

// ---------------------------------------------------------------------------
// Firebase Admin env vars – required for phone OTP verification
// ---------------------------------------------------------------------------
const requiredFirebaseVars = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'];
const missingFirebase = requiredFirebaseVars.filter((v) => !String(process.env[v] || '').trim());

const requiredRecaptchaVars = ['RECAPTCHA_ENTERPRISE_API_KEY', 'RECAPTCHA_PROJECT_ID'];
const missingRecaptcha = requiredRecaptchaVars.filter((v) => !String(process.env[v] || '').trim());

const allMissing = [...missingSmtp, ...missingFirebase, ...missingRecaptcha];

if (allMissing.length > 0) {
  const list = allMissing.join(', ');
  console.warn(
    `[env] WARNING: Missing OTP environment variable(s): ${list}. ` +
      'Email/phone OTP delivery will be limited until these are set.'
  );
}

export const config = {
  port: process.env.PORT || 8080,
  db: process.env.MONGO_URI,
  jwt: process.env.JWT_SECRET || 'fallback_secret',
  nodeEnv: process.env.NODE_ENV || 'development',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  resourceBucket: process.env.SUPABASE_RESOURCE_BUCKET || 'Resources',
  avatarBucket: process.env.SUPABASE_AVATAR_BUCKET || 'Profile photos',
  verificationBucket:
    process.env.SUPABASE_VERIFICATION_BUCKET ||
    process.env.SUPABASE_AVATAR_BUCKET ||
    'Profile photos',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''),
    from: process.env.SMTP_FROM || '',
  },
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: process.env.FIREBASE_PRIVATE_KEY || '',
  },
  recaptcha: {
    apiKey: process.env.RECAPTCHA_ENTERPRISE_API_KEY || '',
    projectId: process.env.RECAPTCHA_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || '',
    siteKey: '6LcL1bUtAAAAACC82XM5PssuxruhgYB9zFK_E2A0',
  },
  // Convenience flags so services can check before attempting delivery
  smtpConfigured: missingSmtp.length === 0,
  firebaseConfigured: missingFirebase.length === 0,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  },
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
