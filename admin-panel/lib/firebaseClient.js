'use client';

import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

let _app = null;
let _auth = null;

function getFirebaseConfig() {
  const cfg = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
  const ok = required.every((k) => typeof cfg[k] === 'string' && cfg[k].length > 0);
  return ok ? cfg : null;
}

export function getClientAuth() {
  if (_auth) return _auth;

  const cfg = getFirebaseConfig();
  if (!cfg) return null; // allow `next build` without env vars

  _app = getApps().length ? getApps()[0] : initializeApp(cfg);
  _auth = getAuth(_app);
  return _auth;
}

export function getGoogleProvider() {
  return new GoogleAuthProvider();
}

