const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    ensureAdminApp();
    const db = admin.firestore();
    const waitlistSnap = await db
      .collection('waitlistSignups')
      .orderBy('joinedAt', 'desc')
      .get();
    const legacyDropSnap = await db
      .collection('dropList')
      .orderBy('joinedAt', 'desc')
      .get()
      .catch(() => null);

    const signups = waitlistSnap.docs.map((d) => {
      const data = d.data() || {};
      const joinedAt = data.joinedAt?.toDate
        ? data.joinedAt.toDate().toISOString()
        : data.joinedAt || null;
      return {
        id: d.id,
        email: data.email || '',
        source: data.source || 'unknown',
        joinedAt,
      };
    });

    if (legacyDropSnap && !legacyDropSnap.empty) {
      legacyDropSnap.docs.forEach((d) => {
        const data = d.data() || {};
        const joinedAt = data.joinedAt?.toDate
          ? data.joinedAt.toDate().toISOString()
          : data.joinedAt || null;
        signups.push({
          id: d.id,
          email: data.email || '',
          source: data.source || 'collections-legacy',
          joinedAt,
        });
      });
      signups.sort((a, b) => {
        const aTs = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
        const bTs = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
        return bTs - aTs;
      });
    }

    return res.status(200).json({ signups });
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Failed to fetch waitlist signups' });
  }
};
