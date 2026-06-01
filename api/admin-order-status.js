const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    ensureAdminApp();
    const { id, status, trackingLink } = req.body || {};
    if (!id) {
      return res.status(400).json({ error: 'Missing order id.' });
    }

    const updates = {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    if (status !== undefined && status !== null && status !== '') {
      updates.status = String(status);
    }
    if (trackingLink !== undefined) {
      updates.trackingLink = String(trackingLink).trim();
    }

    if (Object.keys(updates).length === 1) {
      return res.status(400).json({ error: 'Nothing to update.' });
    }

    const db = admin.firestore();
    await db.collection('orders').doc(String(id)).update(updates);
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to update order' });
  }
};
