/** Normalize FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY from env (quotes + escaped newlines). */
function normalizePrivateKey(rawKey) {
  if (!rawKey) return rawKey;

  let key = String(rawKey).trim();

  // Strip surrounding quotes (repeat — Vercel/copy-paste often double-wraps).
  let prev;
  do {
    prev = key;
    key = key.replace(/^["']|["']$/g, '').trim();
  } while (key !== prev && (/^["']/.test(key) || /["']$/.test(key)));

  // Unescape literal \n / \r\n (may be double-escaped in platform env).
  for (let i = 0; i < 3 && key.includes('\\n'); i += 1) {
    key = key.replace(/\\n/g, '\n');
  }
  key = key.replace(/\\r\\n/g, '\n').replace(/\\r/g, '\n');

  return key.trim();
}

/** Log first 50 chars after normalization — verify BEGIN line, not a quote. */
function logPrivateKeyPrefix(privateKey, source) {
  const prefix = privateKey ? String(privateKey).slice(0, 50) : '(empty)';
  console.log(`[Firebase Admin ${source}] privateKey prefix (50 chars): ${JSON.stringify(prefix)}`);
}

module.exports = { normalizePrivateKey, logPrivateKeyPrefix };
