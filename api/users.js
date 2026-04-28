const admin = require('firebase-admin');

function ensureAdminApp() {
  if (admin.apps.length) return;

  const projectId = process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKeyRaw = process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY || '';

  if (!projectId || !clientEmail || !privateKeyRaw) {
    throw new Error(
      'Firebase Admin not initialized. Set FIREBASE_SERVICE_ACCOUNT_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL, FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY.'
    );
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey: privateKeyRaw.replace(/\\n/g, '\n'),
    }),
  });
}

function mapUser(user) {
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || '',
    creationTime: user.metadata?.creationTime || null,
    lastSignInTime: user.metadata?.lastSignInTime || null,
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    ensureAdminApp();
    const auth = admin.auth();
    const users = [];
    let pageToken;

    do {
      // Fetch in batches of 1000 per Firebase Admin API limits.
      const result = await auth.listUsers(1000, pageToken);
      users.push(...result.users.map(mapUser));
      pageToken = result.pageToken;
    } while (pageToken);

    users.sort((a, b) => {
      const aTime = a.creationTime ? new Date(a.creationTime).getTime() : 0;
      const bTime = b.creationTime ? new Date(b.creationTime).getTime() : 0;
      return bTime - aTime;
    });

    return res.status(200).json({ users });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to fetch users' });
  }
};

