const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    ensureAdminApp();
    const db = admin.firestore();
    const snap = await db
      .collection('waitlistSignups')
      .orderBy('joinedAt', 'desc')
      .get();

    const signups = snap.docs.map((d) => {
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

    return res.status(200).json({ signups });
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Failed to fetch waitlist signups' });
  }
};
