const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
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

    const { phone, email, displayName } = req.body || {};
    const normalizedPhone = String(phone || '').trim();
    const digits = normalizedPhone.replace(/\D/g, '');

    if (!normalizedPhone || digits.length < 7 || digits.length > 15) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }

    ensureAdminApp();
    const decoded = await admin.auth().verifyIdToken(token);
    const uid = decoded.uid;

    const db = admin.firestore();
    const ref = db.collection('users').doc(uid);
    const existing = await ref.get();

    const payload = {
      phone: normalizedPhone,
      email: String(email || decoded.email || '').trim(),
      displayName: String(displayName || decoded.name || '').trim(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (!existing.exists) {
      payload.createdAt = admin.firestore.FieldValue.serverTimestamp();
    }

    await ref.set(payload, { merge: true });

    return res.status(200).json({ ok: true, phone: normalizedPhone });
  } catch (err) {
    const message = err?.message || 'Failed to save user profile';
    const status = /auth/i.test(message) || /token/i.test(message) ? 401 : 500;
    return res.status(status).json({ error: message });
  }
};
