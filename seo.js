(function () {
  'use strict';

  var SITE_URL = 'https://www.mairstore.com';
  var DEFAULT_TITLE = 'Mair Store | Handcrafted Rings, Jewellery & Clothing';
  var DEFAULT_DESCRIPTION =
    'Shop handcrafted rings, jewellery and clothing at Mair Store. Unique artisan rings, necklaces, apparel and wearable art — made in small batches.';
  var OG_IMAGE =
    'https://raw.githubusercontent.com/abubakrsofia60-svg/mair/main/assets/logo.png';

  function canonicalUrl() {
    var path = window.location.pathname || '/';
    path = path.replace(/\.html$/i, '');
    if (path === '/index' || path === '') path = '/';
    if (!path.startsWith('/')) path = '/' + path;
    var search = window.location.search || '';
    return SITE_URL + path + search;
  }

  function upsertMeta(attr, key, value) {
    var sel = 'meta[' + attr + '="' + key + '"]';
    var el = document.querySelector(sel);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  }

  function upsertLink(rel, href) {
    var el = document.querySelector('link[rel="' + rel + '"]');
    if (!el) {
      el = document.createElement('link');
      el.rel = rel;
      document.head.appendChild(el);
    }
    el.href = href;
  }

  function applyMeta(title, description, imageUrl, pageUrl) {
    document.title = title;
    upsertMeta('name', 'description', description);
    upsertLink('canonical', pageUrl);
    upsertLink('icon', SITE_URL + '/favicon.ico');
    upsertLink('shortcut icon', SITE_URL + '/favicon.ico');

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'Mair Store');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:image', imageUrl || OG_IMAGE);
    upsertMeta('property', 'og:url', pageUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl || OG_IMAGE);
  }

  window.MairSeo = {
    SITE_URL: SITE_URL,
    DEFAULT_TITLE: DEFAULT_TITLE,
    DEFAULT_DESCRIPTION: DEFAULT_DESCRIPTION,
    OG_IMAGE: OG_IMAGE,
    canonicalUrl: canonicalUrl,
    applyDefault: function () {
      applyMeta(DEFAULT_TITLE, DEFAULT_DESCRIPTION, OG_IMAGE, canonicalUrl());
    },
    applyProduct: function (product) {
      if (!product) {
        this.applyDefault();
        return;
      }
      var name = product.title || product.name || 'Product';
      var desc =
        (product.description || '').trim().slice(0, 160) ||
        'Handcrafted piece from Mair Store — rings, jewellery and clothing.';
      var title = name + ' | Mair Store';
      var image =
        product.image ||
        product.cover ||
        (product.images && product.images[0]) ||
        OG_IMAGE;
      if (image && !/^https?:\/\//i.test(image)) {
        image = SITE_URL + '/' + String(image).replace(/^\//, '');
      }
      var pageUrl = SITE_URL + '/product?id=' + encodeURIComponent(product.id || '');
      applyMeta(title, desc, image, pageUrl);
    },
  };

  if (document.documentElement.dataset.mairSeoDefault === 'true') {
    window.MairSeo.applyDefault();
  }
})();
