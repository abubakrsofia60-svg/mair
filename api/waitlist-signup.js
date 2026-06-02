const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { email, source } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedSource = String(source || 'unknown').trim().toLowerCase();

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Invalid email.' });
    }

    ensureAdminApp();
    const db = admin.firestore();
    await db.collection('waitlistSignups').add({
      email: normalizedEmail,
      source: normalizedSource || 'unknown',
      joinedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Failed to save waitlist signup' });
  }
};
