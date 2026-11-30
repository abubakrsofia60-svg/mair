const { admin, ensureAdminApp } = require('./_firebaseAdmin');
const {
  normalizeDiscountCode,
  computeDiscountedTotal,
} = require('../lib/discountHelpers');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { code, subtotal } = req.body || {};
    const normalized = normalizeDiscountCode(code);
    const sub = Number(subtotal);

    if (!normalized) {
      return res.status(400).json({ error: 'Enter a discount code.' });
    }
    if (!Number.isFinite(sub) || sub <= 0) {
      return res.status(400).json({ error: 'Invalid cart subtotal.' });
    }

    ensureAdminApp();
    const snap = await admin
      .firestore()
      .collection('discountCodes')
      .doc(normalized)
      .get();

    if (!snap.exists) {
      return res.status(404).json({ error: 'Invalid discount code.' });
    }

    const data = snap.data() || {};
    if (data.used) {
      return res.status(409).json({ error: 'This code has already been used.' });
    }

    const percentOff = Number(data.percentOff) || 25;
    const discountedTotal = computeDiscountedTotal(sub, percentOff);
    if (discountedTotal == null) {
      return res.status(400).json({ error: 'Could not apply discount.' });
    }

    const discountAmount = Math.round((sub - discountedTotal) * 100) / 100;

    return res.status(200).json({
      ok: true,
      code: normalized,
      percentOff,
      subtotal: sub,
      discountAmount,
      total: discountedTotal,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Failed to apply discount code' });
  }
};
