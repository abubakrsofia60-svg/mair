import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { destroyImageByPublicId, extractCloudinaryPublicId } from '@/lib/cloudinaryServer';
import admin from 'firebase-admin';

function nowTs() {
  return admin.firestore.FieldValue.serverTimestamp();
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));

    const {
      id,
      name,
      price,
      category,
      description,
      images, // [{url, publicId}] from client
      shoppable = true,
      soldOut = false,
    } = body || {};

    if (!name || !price) return NextResponse.json({ error: 'Missing name/price' }, { status: 400 });
    if (!Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: 'At least 1 image is required' }, { status: 400 });
    }

    const db = adminDb();
    const docRef = id ? db.collection('adminProducts').doc(id) : db.collection('adminProducts').doc();

    const existing = await docRef.get();
    const existingData = existing.exists ? existing.data() : null;

    const newUrls = images.map((x) => x.url).filter(Boolean);
    const newPublicIds = images
      .map((x) => x.publicId || extractCloudinaryPublicId(x.url))
      .filter(Boolean);

    const oldPublicIds = Array.isArray(existingData?.imagePublicIds)
      ? existingData.imagePublicIds.filter(Boolean)
      : [];

    // Delete any images removed during edit.
    if (existing.exists) {
      const toDelete = oldPublicIds.filter((pid) => !newPublicIds.includes(pid));
      await Promise.allSettled(toDelete.map((pid) => destroyImageByPublicId(pid)));
    }

    const payload = {
      name: String(name),
      price: Number(price),
      category: (() => {
        const raw = category ? String(category).trim() : '';
        if (raw === 'apparel') return 'clothing';
        if (raw) return raw;
        const docId = id ? String(id) : '';
        if (docId.startsWith('clothing-')) return 'clothing';
        return 'other';
      })(),
      description: description ? String(description) : '',
      images: newUrls,
      image: newUrls[0] || '',
      imagePublicIds: newPublicIds,
      imagePublicId: newPublicIds[0] || null,
      shoppable: !!shoppable,
      soldOut: !!soldOut,
      updatedAt: nowTs(),
    };

    if (!existing.exists) {
      payload.createdAt = nowTs();
    }

    await docRef.set(payload, { merge: true });

    return NextResponse.json({ status: 'ok', id: docRef.id });
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Save failed' }, { status: 500 });
  }
}

