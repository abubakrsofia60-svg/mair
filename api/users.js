const { admin, ensureAdminApp } = require('./_firebaseAdmin');

function mapUser(user, phoneByUid) {
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || '',
    phone: phoneByUid[user.uid] || user.phoneNumber || '',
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
    const db = admin.firestore();
    const users = [];
    let pageToken;

    do {
      // Fetch in batches of 1000 per Firebase Admin API limits.
      const result = await auth.listUsers(1000, pageToken);
      users.push(...result.users);
      pageToken = result.pageToken;
    } while (pageToken);

    const phoneByUid = {};
    const profileSnap = await db.collection('users').get();
    profileSnap.forEach((doc) => {
      const data = doc.data() || {};
      if (data.phone) phoneByUid[doc.id] = data.phone;
    });

    const mapped = users.map((u) => mapUser(u, phoneByUid));
    mapped.sort((a, b) => {
      const aTime = a.creationTime ? new Date(a.creationTime).getTime() : 0;
      const bTime = b.creationTime ? new Date(b.creationTime).getTime() : 0;
      return bTime - aTime;
    });

    return res.status(200).json({ users: mapped });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to fetch users' });
  }
};

