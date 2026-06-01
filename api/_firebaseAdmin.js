const admin = require('firebase-admin');
const {
  normalizePrivateKey,
  logPrivateKeyPrefix,
} = require('../lib/normalizePrivateKey');

function parseServiceAccountJson(raw) {
  if (!raw) return null;
  const text = String(raw).trim();
  const candidates = [text];

  // Support base64-encoded JSON secret as fallback format.
  try {
    candidates.push(Buffer.from(text, 'base64').toString('utf8'));
  } catch (e) {}

  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c);
      if (parsed && parsed.project_id && parsed.client_email && parsed.private_key) {
        const privateKey = normalizePrivateKey(parsed.private_key);
        logPrivateKeyPrefix(privateKey, 'api (FIREBASE_SERVICE_ACCOUNT_JSON)');
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey,
        };
      }
    } catch (e) {}
  }
  return null;
}

function getServiceAccountFromEnv() {
  const jsonAccount =
    parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON) ||
    parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (jsonAccount) return jsonAccount;

  const privateKey = normalizePrivateKey(
    process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
  );
  logPrivateKeyPrefix(privateKey, 'api (FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY)');

  return {
    projectId: process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID,
    clientEmail: process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL,
    privateKey,
  };
}

function ensureAdminApp() {
  if (admin.apps.length) return admin;

  const { projectId, clientEmail, privateKey } = getServiceAccountFromEnv();
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Firebase Admin not initialized. Set FIREBASE_SERVICE_ACCOUNT_JSON (recommended) or FIREBASE_SERVICE_ACCOUNT_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL, FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY.'
    );
  }

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  return admin;
}

module.exports = { admin, ensureAdminApp, normalizePrivateKey, logPrivateKeyPrefix };
