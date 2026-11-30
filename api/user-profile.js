const { admin, ensureAdminApp } = require('./_firebaseAdmin');

async function getBearerUid(req) {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  if (!token) {
    const err = new Error('Missing auth token.');
    err.status = 401;
    throw err;
  }
  ensureAdminApp();
  const decoded = await admin.auth().verifyIdToken(token);
  return decoded;
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const decoded = await getBearerUid(req);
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
    }

    if (req.method === 'POST') {
      const decoded = await getBearerUid(req);
      const { phone, email, displayName } = req.body || {};
      const normalizedPhone = String(phone || '').trim();
      const digits = normalizedPhone.replace(/\D/g, '');

      if (!normalizedPhone || digits.length < 7 || digits.length > 15) {
        return res.status(400).json({ error: 'Please enter a valid phone number.' });
      }

      const db = admin.firestore();
      const ref = db.collection('users').doc(decoded.uid);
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
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    const message = err?.message || 'Failed to handle user profile';
    const status = Number(err?.status) || (/auth/i.test(message) || /token/i.test(message) ? 401 : 500);
    return res.status(status).json({ error: message });
  }
};
