require('dotenv').config({ path: require('path').resolve(__dirname, '../.env.local') });
/**
 * One-time migration: move any non-Cloudinary listing images to Cloudinary.
 *
 * Usage:
 *   DRY_RUN=1 node scripts/migrateImagesToCloudinary.js
 *   node scripts/migrateImagesToCloudinary.js
 *
 * Required env:
 *   FIREBASE_SERVICE_ACCOUNT_PROJECT_ID
 *   FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL
 *   FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
 *   CLOUDINARY_CLOUD_NAME
 *   CLOUDINARY_API_KEY
 *   CLOUDINARY_SECRET
 */
/* eslint-disable no-console */

const path = require('path');
const fs = require('fs');

const {
  normalizePrivateKey,
  logPrivateKeyPrefix,
} = require('../lib/normalizePrivateKey');

const REPO_ROOT = path.resolve(__dirname, '..');

function isCloudinaryUrl(url) {
  return typeof url === 'string' && url.includes('res.cloudinary.com');
}

function asStringArray(value) {
  if (Array.isArray(value)) return value.filter((x) => typeof x === 'string' && x.trim().length > 0);
  return [];
}

function pickImageUrls(docData) {
  const urls = asStringArray(docData?.images);
  if (urls.length) return urls;
  if (typeof docData?.image === 'string' && docData.image.trim()) return [docData.image.trim()];
  return [];
}

function inferFilenameFromUrl(url) {
  try {
    const u = new URL(url);
    const base = u.pathname.split('/').filter(Boolean).pop() || 'image';
    return base.split('?')[0].split('#')[0] || 'image';
  } catch {
    const base = String(url || '')
      .split('/')
      .filter(Boolean)
      .pop();
    try {
      return decodeURIComponent(base || 'image').split('?')[0] || 'image';
    } catch {
      return base || 'image';
    }
  }
}

function resolveLocalFile(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return null;

  const relative = trimmed.replace(/^\/+/, '').replace(/\\/g, '/');
  const candidates = [];

  try {
    candidates.push(decodeURIComponent(relative));
  } catch {
    /* ignore */
  }
  candidates.push(relative);

  for (const candidate of [...new Set(candidates)]) {
    const abs = path.resolve(REPO_ROOT, candidate);
    if (!abs.startsWith(REPO_ROOT)) continue;
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs;
  }
  return null;
}

function getStorageBuckets() {
  const envBuckets = [
    process.env.FIREBASE_STORAGE_BUCKET,
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  ].filter((x) => typeof x === 'string' && x.trim().length > 0);

  const defaults = ['mair-website.appspot.com', 'mair-website.firebasestorage.app'];
  return [...new Set([...envBuckets, ...defaults])];
}

function toDownloadUrls(rawUrl) {
  if (typeof rawUrl !== 'string') return [rawUrl];
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('https://')) return [trimmed];

  // Legacy Firestore docs may store Firebase Storage object paths instead of full URLs.
  const relativePath = trimmed.replace(/^\/+/, '').replace(/\\/g, '/');
  const encodedAsIs = relativePath.split('/').join('%2F');

  let decoded = relativePath;
  try {
    decoded = decodeURIComponent(relativePath);
  } catch {
    decoded = relativePath;
  }
  const encodedFromDecoded = encodeURIComponent(decoded);

  const encodedPathCandidates = [...new Set([encodedAsIs, encodedFromDecoded])];
  const urls = [];

  for (const bucket of getStorageBuckets()) {
    for (const encodedPath of encodedPathCandidates) {
      urls.push(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodedPath}?alt=media`);
    }
  }

  return urls;
}

async function loadImageBuffer(url) {
  const localPath = resolveLocalFile(url);
  if (localPath) {
    return fs.readFileSync(localPath);
  }

  if (typeof fetch !== 'function') {
    throw new Error('Global fetch() is not available. Use Node 18+.');
  }

  const candidates = toDownloadUrls(url);
  let lastError = null;

  for (const candidate of candidates) {
    const res = await fetch(candidate, { redirect: 'follow' });
    if (res.ok) {
      const arrayBuffer = await res.arrayBuffer();
      return Buffer.from(arrayBuffer);
    }
    lastError = `Download failed (${res.status}) ${candidate}`;
  }

  throw new Error(lastError || `Could not load image: ${url}`);
}

async function main() {
  const DRY_RUN = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';
  const VERIFY_ONLY = process.env.VERIFY_ONLY === '1' || process.env.VERIFY_ONLY === 'true';

  const adminPanelRoot = path.resolve(__dirname, '..', 'admin-panel');
  const firebaseAdminPkg = path.resolve(adminPanelRoot, 'node_modules', 'firebase-admin');

  // Load firebase-admin from admin-panel's node_modules (repo root has no node_modules).
  // eslint-disable-next-line import/no-dynamic-require, global-require
  const admin = require(firebaseAdminPkg);

  const projectId = process.env.FIREBASE_SERVICE_ACCOUNT_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKey = normalizePrivateKey(process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY);
  logPrivateKeyPrefix(privateKey, 'migrate script');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Missing Firebase Admin env vars. Set FIREBASE_SERVICE_ACCOUNT_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL, FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY.'
    );
  }

  // Import Cloudinary helpers from the Next.js admin-panel source.
  const cloudinaryServerPath = path.resolve(adminPanelRoot, 'lib', 'cloudinaryServer.js');
  const cloudinaryServer = await import(cloudinaryServerPath);
  const { uploadImageBuffer, extractCloudinaryPublicId } = cloudinaryServer;

  if (admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  const db = admin.firestore();

  console.log(`[migrate] DRY_RUN=${DRY_RUN ? 'true' : 'false'} VERIFY_ONLY=${VERIFY_ONLY ? 'true' : 'false'}`);
  console.log('[migrate] Fetching adminProducts...');

  const snap = await db.collection('adminProducts').get();
  console.log(`[migrate] Found ${snap.size} documents.`);

  let ok = 0;
  let skipped = 0;
  let failed = 0;
  let migratedImages = 0;

  for (const doc of snap.docs) {
    const id = doc.id;
    const data = doc.data() || {};

    const urls = pickImageUrls(data);
    if (!urls.length) {
      console.log(`[skip:${id}] no images`);
      skipped += 1;
      continue;
    }

    const needsWork =
      (typeof data?.image === 'string' && data.image && !isCloudinaryUrl(data.image)) ||
      urls.some((u) => !isCloudinaryUrl(u));

    if (!needsWork) {
      // Still ensure public ids are present (derive from URLs if missing).
      const existingPids = asStringArray(data?.imagePublicIds);
      if (existingPids.length === urls.length && existingPids.every(Boolean)) {
        console.log(`[skip:${id}] already Cloudinary`);
        skipped += 1;
        continue;
      }

      const derived = urls.map((u) => extractCloudinaryPublicId(u));
      if (derived.some((x) => !x)) {
        console.log(`[skip:${id}] Cloudinary URLs but could not derive all public ids`);
        skipped += 1;
        continue;
      }

      if (!DRY_RUN) {
        await doc.ref.set(
          {
            images: urls,
            image: urls[0] || '',
            imagePublicIds: derived,
            imagePublicId: derived[0] || null,
          },
          { merge: true }
        );
      }
      console.log(`[ok:${id}] backfilled public ids (${urls.length})`);
      ok += 1;
      continue;
    }

    try {
      if (VERIFY_ONLY) {
        console.log(`[need:${id}] non-Cloudinary image(s) present (${urls.length})`);
        skipped += 1;
        continue;
      }

      const newImages = [];
      const newPublicIds = [];
      let migratedForDoc = 0;

      for (const url of urls) {
        if (isCloudinaryUrl(url)) {
          newImages.push(url);
          const pid = extractCloudinaryPublicId(url);
          newPublicIds.push(pid || null);
          continue;
        }

        const buffer = await loadImageBuffer(url);
        const uploaded = await uploadImageBuffer({
          buffer,
          filename: inferFilenameFromUrl(url),
          folder: 'listings',
        });
        newImages.push(uploaded.url);
        newPublicIds.push(uploaded.publicId);
        migratedForDoc += 1;
      }

      // If some Cloudinary URLs couldn't derive a publicId, still set array positions,
      // and store best-effort values (Next.js upsert route can re-derive on edit).
      const sanitizedPids = newPublicIds.map((pid, idx) => pid || extractCloudinaryPublicId(newImages[idx]) || null);

      if (!DRY_RUN) {
        await doc.ref.set(
          {
            images: newImages,
            image: newImages[0] || '',
            imagePublicIds: sanitizedPids,
            imagePublicId: sanitizedPids[0] || sanitizedPids.find(Boolean) || null,
          },
          { merge: true }
        );
      }

      migratedImages += migratedForDoc;
      ok += 1;
      console.log(
        `[ok:${id}] migrated ${migratedForDoc}/${urls.length} image(s)${DRY_RUN ? ' (dry-run: no Firestore write)' : ''}`
      );
    } catch (err) {
      failed += 1;
      console.error(`[fail:${id}] ${err?.message || err}`);
    }
  }

  console.log('---');
  console.log(`[migrate] done. ok=${ok} skipped=${skipped} failed=${failed} migratedImages=${migratedImages}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

