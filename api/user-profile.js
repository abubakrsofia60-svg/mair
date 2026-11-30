const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

    if (!token) {
      return res.status(401).json({ error: 'Missing auth token.' });
    }

    ensureAdminApp();
    const decoded = await admin.auth().verifyIdToken(token);
    const snap = await admin.firestore().collection('users').doc(decoded.uid).get();

    if (!snap.exists) {
      return res.status(200).json({ profile: null });
    }

    const data = snap.data() || {};
    return res.status(200).json({
      profile: {
        phone: data.phone || '',
        email: data.email || '',
        displayName: data.displayName || '',
      },
    });
  } catch (err) {
    const message = err?.message || 'Failed to load user profile';
    const status = /auth/i.test(message) || /token/i.test(message) ? 401 : 500;
    return res.status(status).json({ error: message });
  }
};
