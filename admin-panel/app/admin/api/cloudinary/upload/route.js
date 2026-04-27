import { NextResponse } from 'next/server';
import { uploadImageBuffer } from '@/lib/cloudinaryServer';

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get('file');

    if (!file) return NextResponse.json({ error: 'Missing file' }, { status: 400 });
    if (typeof file === 'string') return NextResponse.json({ error: 'Invalid file' }, { status: 400 });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadImageBuffer({
      buffer,
      filename: file.name,
      folder: 'listings',
    });

    return NextResponse.json(uploaded);
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Upload failed' }, { status: 500 });
  }
}

