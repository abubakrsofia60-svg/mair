const admin = require('firebase-admin');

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
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: normalizePrivateKey(parsed.private_key),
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

  return {
    projectId: process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID,
    clientEmail: process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL,
    privateKey: normalizePrivateKey(process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY),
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

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
  return admin;
}

module.exports = { admin, ensureAdminApp, normalizePrivateKey };

