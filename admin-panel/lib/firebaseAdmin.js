import admin from 'firebase-admin';

function normalizePrivateKey(rawKey) {
  if (!rawKey) return rawKey;
  const unescaped = rawKey.replace(/\\n/g, '\n');
  if (unescaped.startsWith('"') && unescaped.endsWith('"')) {
    return unescaped.slice(1, -1);
  }
  return unescaped;
}

function ensureAdminApp() {
  if (admin.apps.length) return;

  const projectId = process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKey = normalizePrivateKey(process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY);

  // During `next build`, env vars often aren't set yet. Don't crash the build;
  // fail at runtime when a request actually needs Firebase.
  if (!projectId || !clientEmail || !privateKey) return;

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

function requireInitialized() {
  ensureAdminApp();
  if (!admin.apps.length) {
    throw new Error(
      'Firebase Admin not initialized. Set FIREBASE_SERVICE_ACCOUNT_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL, FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY.'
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

