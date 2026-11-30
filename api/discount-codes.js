const { admin, ensureAdminApp } = require('./_firebaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    ensureAdminApp();
    const snap = await admin.firestore().collection('discountCodes').get();
    const codes = snap.docs.map((doc) => {
      const d = doc.data() || {};
      return {
        code: d.code || doc.id,
        percentOff: d.percentOff || 25,
        used: !!d.used,
        usedAt: d.usedAt || null,
        usedBy: d.usedBy || null,
        orderId: d.orderId || null,
      };
    });

    codes.sort((a, b) => String(a.code).localeCompare(String(b.code)));

    return res.status(200).json({
      codes,
      total: codes.length,
      used: codes.filter((c) => c.used).length,
      unused: codes.filter((c) => !c.used).length,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Failed to load discount codes' });
  }
};
