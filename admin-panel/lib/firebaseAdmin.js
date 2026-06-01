import admin from 'firebase-admin';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const {
  normalizePrivateKey,
  logPrivateKeyPrefix,
} = require('../../lib/normalizePrivateKey.js');

function credentialFromServiceAccountJson(rawJson, source) {
  if (!rawJson) return null;
  try {
    const serviceAccount = JSON.parse(String(rawJson).trim());
    if (
      !serviceAccount?.project_id ||
      !serviceAccount?.client_email ||
      !serviceAccount?.private_key
    ) {
      return null;
    }
    serviceAccount.private_key = normalizePrivateKey(serviceAccount.private_key);
    logPrivateKeyPrefix(serviceAccount.private_key, source);
    return admin.credential.cert(serviceAccount);
  } catch (err) {
    console.error(
      `[Firebase Admin ${source}] FIREBASE_SERVICE_ACCOUNT_JSON parse failed:`,
      err?.message || err
    );
    return null;
  }
}

function credentialFromSplitEnv() {
  const projectId = process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKey = normalizePrivateKey(
    process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
  );
  logPrivateKeyPrefix(
    privateKey,
    'admin-panel (FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY fallback)'
  );

  if (!projectId || !clientEmail || !privateKey) return null;

  return admin.credential.cert({
    projectId,
    clientEmail,
    privateKey,
  });
}

function getCredential() {
  const fromJson = credentialFromServiceAccountJson(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON,
    'admin-panel (FIREBASE_SERVICE_ACCOUNT_JSON)'
  );
  if (fromJson) return fromJson;

  return credentialFromSplitEnv();
}

function ensureAdminApp() {
  if (admin.apps.length) return;

  const credential = getCredential();

  // During `next build`, env vars often aren't set yet. Don't crash the build;
  // fail at runtime when a request actually needs Firebase.
  if (!credential) return;

  if (!admin.apps.length) {
    admin.initializeApp({ credential });
  }
}

function requireInitialized() {
  ensureAdminApp();
  if (!admin.apps.length) {
    throw new Error(
      'Firebase Admin not initialized. Set FIREBASE_SERVICE_ACCOUNT_JSON (recommended) or FIREBASE_SERVICE_ACCOUNT_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL, and FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY.'
    );
  }
}

export function adminAuth() {
  requireInitialized();
  return admin.auth();
}

export function adminDb() {
  requireInitialized();
  return admin.firestore();
}
