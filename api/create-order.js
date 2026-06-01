const Razorpay = require('razorpay');
const { getRazorpayKeyId, getRazorpayKeySecret } = require('../lib/razorpayEnv');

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
    const { amount, currency = 'INR', receipt } = req.body || {};
    const amountPaise = Number(amount);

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
    });

    return res.status(200).json({
      key_id: keyId,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    const status = Number(err?.statusCode || err?.status || 500);
    if (status === 401) {
      return res.status(401).json({ error: 'Razorpay authentication failed.' });
    }
    return res.status(500).json({ error: err?.description || err?.message || 'Failed to create order.' });
  }
};
