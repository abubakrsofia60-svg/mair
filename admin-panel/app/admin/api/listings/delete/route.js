import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { destroyImageByPublicId, extractCloudinaryPublicId } from '@/lib/cloudinaryServer';

export async function POST(req) {
  try {
    const form = await req.formData();
    const id = form.get('id');
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    const ref = adminDb().collection('adminProducts').doc(id);
    const doc = await ref.get();
    if (!doc.exists) {
      return NextResponse.redirect(new URL('/admin/listings', req.url), 303);
    }

    const data = doc.data() || {};
    const publicIds = Array.isArray(data.imagePublicIds) ? data.imagePublicIds.filter(Boolean) : [];

    // Fallback: extract public ids from URLs if older docs didn't store them.
    let extracted = [];
    if (!publicIds.length) {
      const urls = Array.isArray(data.images) ? data.images : data.image ? [data.image] : [];
      extracted = urls.map(extractCloudinaryPublicId).filter(Boolean);
    }

    const toDelete = publicIds.length ? publicIds : extracted;
    await Promise.allSettled(toDelete.map((pid) => destroyImageByPublicId(pid)));

    await ref.delete();

    return NextResponse.redirect(new URL('/admin/listings', req.url), 303);
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Delete failed' }, { status: 500 });
  }
}

