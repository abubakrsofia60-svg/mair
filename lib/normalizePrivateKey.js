/** Normalize FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY from env (quotes + escaped newlines). */
function normalizePrivateKey(rawKey) {
  if (!rawKey) return rawKey;
  return String(rawKey)
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n');
}

module.exports = { normalizePrivateKey };
