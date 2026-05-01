import admin from 'firebase-admin';

function normalizePrivateKey(rawKey) {
  if (!rawKey) return rawKey;
  return String(rawKey)
    .trim()
    .replace(/^"(.*)"$/s, '$1')
    .replace(/\\\\r\\\\n/g, '\n')
    .replace(/\\\\n/g, '\n')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r/g, '')
    .trim();
}

function ensureAdminApp() {
  if (admin.apps.length) return;

  let projectId = process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID;
  let clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  let privateKey = normalizePrivateKey(process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY);

  // Support single JSON secret as well.
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT;
  if (rawJson) {
    const candidates = [String(rawJson).trim()];
    try { candidates.push(Buffer.from(String(rawJson).trim(), 'base64').toString('utf8')); } catch (e) {}
    for (const candidate of candidates) {
      try {
        const parsed = JSON.parse(candidate);
        if (parsed?.project_id && parsed?.client_email && parsed?.private_key) {
          projectId = parsed.project_id;
          clientEmail = parsed.client_email;
          privateKey = normalizePrivateKey(parsed.private_key);
          break;
        }
      } catch (e) {}
    }
  }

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

