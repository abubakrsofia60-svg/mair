const admin = require('firebase-admin');

function normalizePrivateKey(rawKey) {
  if (!rawKey) return rawKey;
  return rawKey
    .replace(/^"(.*)"$/s, '$1')
    .replace(/\\\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r/g, '');
}

function ensureAdminApp() {
  if (admin.apps.length) return;

  const projectId = process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKey = normalizePrivateKey(process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY);

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Firebase Admin not initialized. Set FIREBASE_SERVICE_ACCOUNT_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL, FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY.'
    );
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    ensureAdminApp();
    const db = admin.firestore();
    const snap = await db.collection('orders').orderBy('createdAt', 'desc').get();
    const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.status(200).json({ orders });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to fetch orders' });
  }
};

