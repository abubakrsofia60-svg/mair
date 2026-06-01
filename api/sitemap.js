const fs = require('fs');
const path = require('path');
const { ensureAdminApp, admin } = require('./_firebaseAdmin');

const SITE_URL = 'https://www.mairstore.com';

const STATIC_PATHS = [
  '/',
  '/shop',
  '/collections',
  '/about',
  '/contact',
  '/cart',
  '/checkout',
  '/shipping',
  '/returns',
  '/care',
];

function extractStaticProductIds() {
  try {
    const filePath = path.join(__dirname, '..', 'products_clustered.js');
    const src = fs.readFileSync(filePath, 'utf8');
    const ids = new Set();
    const re = /"id"\s*:\s*"([^"]+)"/g;
    let match;
    while ((match = re.exec(src)) !== null) {
      ids.add(match[1]);
    }
    return [...ids];
  } catch (e) {
    return [];
  }
}

async function fetchFirestoreProductIds() {
  ensureAdminApp();
  const db = admin.firestore();
  const snap = await db.collection('adminProducts').get();
  const ids = new Set();
  snap.docs.forEach((doc) => {
    const data = doc.data() || {};
    if (data._deletedStatic) return;
    ids.add(doc.id);
  });
  return [...ids];
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlEntry(loc) {
  return `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n  </url>`;
}

module.exports = async (req, res) => {
  try {
    const productIds = new Set(extractStaticProductIds());
    const firestoreIds = await fetchFirestoreProductIds();
    firestoreIds.forEach((id) => productIds.add(id));

    const urls = [
      ...STATIC_PATHS.map((p) => SITE_URL + (p === '/' ? '' : p)),
      ...[...productIds].map((id) => `${SITE_URL}/product?id=${encodeURIComponent(id)}`),
    ];

    const body =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(urlEntry).join('\n') +
      '\n</urlset>';

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    return res.status(200).send(body);
  } catch (err) {
    console.error('[sitemap]', err);
    return res.status(500).send('Sitemap unavailable');
  }
};
