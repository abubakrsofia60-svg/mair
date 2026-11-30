const Razorpay = require('razorpay');
const { admin, ensureAdminApp } = require('./_firebaseAdmin');
const { getRazorpayKeyId, getRazorpayKeySecret } = require('../lib/razorpayEnv');
const {
  normalizeDiscountCode,
  computeDiscountedTotal,
} = require('../lib/discountHelpers');

function getRazorpayClient() {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();

  if (!keyId || !keySecret) {
    throw new Error('Razorpay env missing. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
  }

  return {
    keyId,
    client: new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    }),
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const {
      amount,
      currency = 'INR',
      receipt,
      discountCode,
      subtotal,
    } = req.body || {};

    let amountPaise = Number(amount);
    let appliedCode = null;
    let percentOff = null;

    const normalizedCode = normalizeDiscountCode(discountCode);
    if (normalizedCode) {
      const sub = Number(subtotal);
      if (!Number.isFinite(sub) || sub <= 0) {
        return res.status(400).json({ error: 'Subtotal is required when using a discount code.' });
      }

      ensureAdminApp();
      const snap = await admin
        .firestore()
        .collection('discountCodes')
        .doc(normalizedCode)
        .get();

      if (!snap.exists) {
        return res.status(400).json({ error: 'Invalid discount code.' });
      }
      const data = snap.data() || {};
      if (data.used) {
        return res.status(409).json({ error: 'This discount code has already been used.' });
      }

      percentOff = Number(data.percentOff) || 25;
      const discounted = computeDiscountedTotal(sub, percentOff);
      if (discounted == null) {
        return res.status(400).json({ error: 'Could not apply discount code.' });
      }
      amountPaise = Math.round(discounted * 100);
      appliedCode = normalizedCode;
    }

    if (!Number.isFinite(amountPaise) || !Number.isInteger(amountPaise)) {
      return res.status(400).json({ error: 'Amount must be an integer in paise.' });
    }
    if (amountPaise < 100) {
      return res.status(400).json({ error: 'Minimum amount is 100 paise.' });
    }

    const { keyId, client } = getRazorpayClient();
    const order = await client.orders.create({
      amount: amountPaise,
      currency: String(currency || 'INR'),
      receipt: receipt ? String(receipt) : `rcpt_${Date.now()}`,
      notes: appliedCode
        ? { discountCode: appliedCode, percentOff: String(percentOff) }
        : undefined,
    });

    return res.status(200).json({
      key_id: keyId,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      discountCode: appliedCode,
      percentOff,
    });
  } catch (err) {
    const status = Number(err?.statusCode || err?.status || 500);
    if (status === 401) {
      return res.status(401).json({ error: 'Razorpay authentication failed.' });
    }
    return res.status(500).json({ error: err?.description || err?.message || 'Failed to create order.' });
  }
};
