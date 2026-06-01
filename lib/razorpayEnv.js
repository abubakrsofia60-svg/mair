/** Razorpay credentials — read only from process.env (never hardcode). */

function readEnv(name) {
  const value = process.env[name];
  if (value == null || String(value).trim() === '') return null;
  return String(value).trim();
}

function getRazorpayKeyId() {
  return readEnv('RAZORPAY_KEY_ID');
}

function getRazorpayKeySecret() {
  return readEnv('RAZORPAY_KEY_SECRET');
}

module.exports = { getRazorpayKeyId, getRazorpayKeySecret };
