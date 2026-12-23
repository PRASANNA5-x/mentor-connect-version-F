import admin from 'firebase-admin';
import { config } from '../config/env.js';

let initialized = false;

function getFirebaseAdmin() {
  if (!initialized) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: config.firebase.projectId,
        clientEmail: config.firebase.clientEmail,
        privateKey: config.firebase.privateKey.replace(/\\n/g, '\n'),
      }),
    });
    initialized = true;
  }

  return admin;
}

export async function verifyFirebaseIdToken(idToken) {
  return getFirebaseAdmin().auth().verifyIdToken(idToken);
}