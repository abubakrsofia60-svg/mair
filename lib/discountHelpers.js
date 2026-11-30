function normalizeDiscountCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function computeDiscountedTotal(subtotal, percentOff) {
  const sub = Number(subtotal);
  const pct = Number(percentOff);
  if (!Number.isFinite(sub) || sub < 0) return null;
  if (!Number.isFinite(pct) || pct <= 0 || pct > 100) return null;
  const discounted = Math.round(sub * (100 - pct)) / 100;
  return Math.max(0, discounted);
}

module.exports = {
  normalizeDiscountCode,
  computeDiscountedTotal,
};
