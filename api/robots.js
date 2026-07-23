const SITE_URL = 'https://www.mairstore.com';

module.exports = (req, res) => {
  const body = [
    'User-agent: *',
    'Allow: /',
    // Legacy local product-image folders (removed from deploy). Disallow to cut crawl spam.
    'Disallow: /mair website final/',
    'Disallow: /Mair Website ABUBAKAR/',
    'Disallow: /Mair Website ABUBAKAR copy/',
    'Disallow: /products.generated.js',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
  return res.status(200).send(body);
};
