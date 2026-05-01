const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    ensureAdminApp();
    const { id, status } = req.body || {};
    if (!id || !status) {
      return res.status(400).json({ error: 'Missing id or status.' });
    }

    const db = admin.firestore();
    await db.collection('orders').doc(String(id)).update({ status: String(status) });
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to update order status' });
  }
};

