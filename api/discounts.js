const crypto = require('crypto');
const { admin, ensureAdminApp } = require('./_firebaseAdmin');
const {
  normalizeDiscountCode,
  computeDiscountedTotal,
} = require('../lib/discountHelpers');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TARGET_COUNT = 102;
const PERCENT_OFF = 25;

function makeCode() {
  let s = 'MAIR25-';
  for (let i = 0; i < 8; i++) {
    s += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return s;
}

async function listCodes(res) {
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
}

async function applyCode(req, res) {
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
}

async function seedCodes(res) {
  ensureAdminApp();
  const db = admin.firestore();
  const existingSnap = await db.collection('discountCodes').get();

  if (!existingSnap.empty) {
    const codes = existingSnap.docs.map((d) => {
      const data = d.data() || {};
      return {
        code: data.code || d.id,
        used: !!data.used,
      };
    });
    codes.sort((a, b) => String(a.code).localeCompare(String(b.code)));
    return res.status(200).json({
      ok: true,
      alreadySeeded: true,
      total: codes.length,
      created: 0,
      skipped: codes.length,
      percentOff: PERCENT_OFF,
      codes,
      unused: codes.filter((c) => !c.used).map((c) => c.code),
    });
  }

  const set = new Set();
  while (set.size < TARGET_COUNT) set.add(makeCode());
  const codes = [...set];

  let batch = db.batch();
  let ops = 0;
  for (const code of codes) {
    batch.set(db.collection('discountCodes').doc(code), {
      code,
      percentOff: PERCENT_OFF,
      used: false,
      usedAt: null,
      usedBy: null,
      orderId: null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    ops += 1;
    if (ops >= 400) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }
  if (ops > 0) await batch.commit();

  return res.status(200).json({
    ok: true,
    alreadySeeded: false,
    total: codes.length,
    created: codes.length,
    skipped: 0,
    percentOff: PERCENT_OFF,
    codes: codes.map((code) => ({ code, used: false })),
    unused: codes,
    testCodes: codes.slice(0, 2),
  });
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      return await listCodes(res);
    }

    if (req.method === 'POST') {
      const action = String(
        (req.body && req.body.action) || req.query?.action || 'apply'
      )
        .trim()
        .toLowerCase();

      if (action === 'seed') return await seedCodes(res);
      if (action === 'apply') return await applyCode(req, res);
      return res.status(400).json({ error: 'Unknown action. Use apply or seed.' });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Discount request failed' });
  }
};
