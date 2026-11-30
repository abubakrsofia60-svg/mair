const crypto = require('crypto');
const { admin, ensureAdminApp } = require('./_firebaseAdmin');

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

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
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
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Failed to seed discount codes' });
  }
};
