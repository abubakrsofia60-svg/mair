const crypto = require('crypto');
const { admin, ensureAdminApp } = require('./_firebaseAdmin');
const { getRazorpayKeySecret } = require('../lib/razorpayEnv');
const {
  normalizeDiscountCode,
  computeDiscountedTotal,
} = require('../lib/discountHelpers');

async function getNextOrderNumber(db) {
  const counterRef = db.collection('metadata').doc('orderCounter');
  try {
    return await db.runTransaction(async (transaction) => {
      const counterDoc = await transaction.get(counterRef);
      const current = counterDoc.exists ? Number(counterDoc.data().count) || 0 : 0;
      const next = current + 1;
      transaction.set(counterRef, { count: next }, { merge: true });
      return next;
    });
  } catch (err) {
    console.warn('[verify-payment] orderCounter transaction failed, using count fallback:', err);
    const snap = await db.collection('orders').get();
    return snap.size + 1;
  }
}

async function findOrderByPaymentId(db, paymentId) {
  const snap = await db
    .collection('orders')
    .where('payment.razorpay_payment_id', '==', paymentId)
    .limit(1)
    .get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return {
    orderId: doc.id,
    orderNumber: doc.data().orderNumber,
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = req.body || {};
    const {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
      userId,
      userEmail,
      customerName,
      phone,
      shippingAddress,
      orderNotes,
      items,
      total,
      subtotal,
      discountCode,
      discountAmount,
      percentOff,
    } = body;

    if (!razorpayOrderId || !paymentId || !signature) {
      return res.status(400).json({ error: 'Missing required payment fields.' });
    }

    const keySecret = getRazorpayKeySecret();
    if (!keySecret) {
      return res.status(500).json({ error: 'Razorpay secret is not configured. Set RAZORPAY_KEY_SECRET.' });
    }

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${paymentId}`)
      .digest('hex');

    if (expected !== signature) {
      return res.status(400).json({ success: false, error: 'Invalid payment signature.' });
    }

    ensureAdminApp();
    const db = admin.firestore();

    const existing = await findOrderByPaymentId(db, paymentId);
    if (existing) {
      return res.status(200).json({
        success: true,
        orderId: existing.orderId,
        orderNumber: existing.orderNumber,
      });
    }

    if (!userId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Missing order details.' });
    }

    const normalizedCode = normalizeDiscountCode(discountCode);
    const orderNumber = await getNextOrderNumber(db);
    const payment = {
      razorpay_payment_id: paymentId,
      razorpay_order_id: razorpayOrderId,
      razorpay_signature: signature,
    };

    const orderRef = db.collection('orders').doc();
    let appliedDiscount = null;

    try {
      await db.runTransaction(async (tx) => {
        if (normalizedCode) {
          const codeRef = db.collection('discountCodes').doc(normalizedCode);
          const snap = await tx.get(codeRef);
          if (!snap.exists) {
            throw Object.assign(new Error('Invalid discount code.'), { status: 400 });
          }
          const data = snap.data() || {};
          if (data.used) {
            throw Object.assign(new Error('This discount code has already been used.'), {
              status: 409,
            });
          }

          const pct = Number(data.percentOff) || Number(percentOff) || 25;
          const sub = Number(subtotal);
          const discounted =
            Number.isFinite(sub) && sub > 0
              ? computeDiscountedTotal(sub, pct)
              : Number(total);
          const finalDiscountAmount =
            Number(discountAmount) ||
            (Number.isFinite(sub) && discounted != null
              ? Math.round((sub - discounted) * 100) / 100
              : null);

          appliedDiscount = {
            code: normalizedCode,
            percentOff: pct,
            subtotal: Number.isFinite(sub) ? sub : null,
            discountAmount: finalDiscountAmount,
            total: discounted != null ? discounted : Number(total) || 0,
          };

          tx.update(codeRef, {
            used: true,
            usedAt: admin.firestore.FieldValue.serverTimestamp(),
            usedBy: String(userId),
            usedEmail: userEmail || '',
            orderId: orderRef.id,
            orderNumber,
          });
        }

        const finalTotal = appliedDiscount
          ? Number(appliedDiscount.total)
          : Number(total) || 0;

        tx.set(orderRef, {
          userId: String(userId),
          userEmail: userEmail || '',
          customerName: customerName || '',
          phone: phone || '',
          shippingAddress: shippingAddress || {},
          orderNotes: orderNotes || '',
          items,
          subtotal: appliedDiscount?.subtotal ?? (Number(subtotal) || null),
          discountCode: appliedDiscount?.code || null,
          discountPercent: appliedDiscount?.percentOff || null,
          discountAmount: appliedDiscount?.discountAmount || null,
          total: finalTotal,
          orderNumber,
          status: 'pending',
          trackingLink: '',
          payment,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
    } catch (err) {
      const status = Number(err?.status) || 500;
      return res.status(status).json({
        success: false,
        error: err?.message || 'Failed to save order.',
      });
    }

    return res.status(200).json({
      success: true,
      orderId: orderRef.id,
      orderNumber,
    });
  } catch (err) {
    console.error('[verify-payment]', err);
    return res.status(500).json({ error: err?.message || 'Failed to verify payment.' });
  }
};
