'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { uploadToCloudinary } from './cloudinary-upload';

const CATEGORIES = [
  'full-finger-flame',
  'full-finger-med',
  'full-finger-small',
  'other-rings',
  'necklaces',
  'metal-earrings',
  'leather-bands',
  'lighter-case',
  'clay',
  'clothing',
  'other',
];

export default function ListingForm({ initial }) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [id] = useState(initial?.id || null);
  const [name, setName] = useState(initial?.name || '');
  const [price, setPrice] = useState(initial?.price || '');
  const [category, setCategory] = useState(
    initial?.category === 'apparel' ? 'clothing' : (initial?.category || 'other')
  );
  const [description, setDescription] = useState(initial?.description || '');
  const [shoppable, setShoppable] = useState(initial?.shoppable !== false);
  const [soldOut, setSoldOut] = useState(!!initial?.soldOut);

  const [images, setImages] = useState(() => {
    // initial.images = array of URLs (legacy) + public id array if present
    const urls = Array.isArray(initial?.images) ? initial.images : initial?.image ? [initial.image] : [];
    const pids = Array.isArray(initial?.imagePublicIds) ? initial.imagePublicIds : [];
    return urls.map((url, idx) => ({ url, publicId: pids[idx] || null }));
  });

  const cover = images[0]?.url || null;

  const canSave = useMemo(() => {
    return name.trim() && String(price).trim() && images.length > 0 && !saving && !uploading;
  }, [name, price, images.length, saving, uploading]);

  async function onUploadFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setUploading(true);
    setError('');

    try {
      for (const file of files) {
        const uploaded = await uploadToCloudinary(file);
        setImages((prev) => [...prev, { url: uploaded.url, publicId: uploaded.publicId }]);
      }
    } catch (e) {
      setError(e?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function removeImage(idx) {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  }

  async function onSave() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/admin/api/listings/upsert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          id,
          name,
          price,
          category,
          description,
          shoppable,
          soldOut,
          images,
        }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || 'Save failed');
      }
      window.location.href = '/admin/listings';
    } catch (e) {
      setError(e?.message || 'Save failed');
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3">
        <label className="block">
          <div className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Name</div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <div className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Price (₹)</div>
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              type="number"
              className="w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <div className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Category</div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <div className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Description</div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            className="w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
          />
        </label>

        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-sm text-neutral-200">
            <input type="checkbox" checked={shoppable} onChange={(e) => setShoppable(e.target.checked)} />
            Visible in shop
          </label>
          <label className="flex items-center gap-2 text-sm text-neutral-200">
            <input type="checkbox" checked={soldOut} onChange={(e) => setSoldOut(e.target.checked)} />
            Sold out
          </label>
        </div>
      </div>

      <div className="rounded border border-neutral-800 bg-neutral-950 p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">Images</div>
            <div className="text-xs text-neutral-400">First image is the cover.</div>
          </div>
          <label className="inline-flex items-center gap-2 rounded border border-neutral-700 px-3 py-2 text-sm cursor-pointer">
            <span>{uploading ? 'Uploading…' : 'Upload'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={uploading}
              onChange={(e) => onUploadFiles(e.target.files)}
            />
          </label>
        </div>

        {cover ? (
          <div className="mt-4">
            <div className="text-xs text-neutral-400 uppercase tracking-wide mb-2">Cover preview</div>
            <div className="relative w-full aspect-[3/2] rounded overflow-hidden border border-neutral-800">
              <Image src={cover} alt="Cover" fill className="object-cover" priority />
            </div>
          </div>
        ) : null}

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img, idx) => (
            <div key={img.url + idx} className="border border-neutral-800 rounded overflow-hidden">
              <div className="relative aspect-square">
                <Image src={img.url} alt={`Image ${idx + 1}`} fill className="object-cover" />
              </div>
              <div className="p-2 flex items-center justify-between">
                <div className="text-xs text-neutral-400">{idx === 0 ? 'Cover' : `#${idx + 1}`}</div>
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="text-xs text-red-300 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error ? <div className="text-sm text-red-300">{error}</div> : null}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!canSave}
          onClick={onSave}
          className="rounded bg-neutral-100 text-neutral-950 px-4 py-2 text-sm font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save listing'}
        </button>
      </div>
    </div>
  );
}

