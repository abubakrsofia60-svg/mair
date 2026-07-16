/**
 * Returns signed Cloudinary upload params so the browser can upload
 * directly to Cloudinary (avoids proxying file bytes through Vercel).
 *
 * POST /api/cloudinary-sign
 * Optional JSON body: { folder?: string }
 */
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return res.status(500).json({
        error:
          'Cloudinary env vars missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_SECRET.',
      });
    }

    // Prefer crypto (no extra dep) so this works even before cloudinary is installed.
    const crypto = require('crypto');
    const body = typeof req.body === 'object' && req.body ? req.body : {};
    const folder =
      typeof body.folder === 'string' && body.folder.trim()
        ? body.folder.trim()
        : 'listings';

    const timestamp = Math.round(Date.now() / 1000);
    // Params included in the signature must match what the client sends (except file/api_key).
    const paramsToSign = { folder, timestamp };
    const toSign = Object.keys(paramsToSign)
      .sort()
      .map((k) => `${k}=${paramsToSign[k]}`)
      .join('&');
    const signature = crypto
      .createHash('sha1')
      .update(toSign + apiSecret)
      .digest('hex');

    return res.status(200).json({
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to sign upload' });
  }
};
