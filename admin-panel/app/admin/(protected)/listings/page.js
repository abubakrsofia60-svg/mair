import Image from 'next/image';
import Link from 'next/link';
import { adminDb } from '@/lib/firebaseAdmin';

function formatINR(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '—';
  return '₹' + n.toFixed(0);
}

export default async function ListingsPage() {
  const snap = await adminDb().collection('adminProducts').orderBy('updatedAt', 'desc').limit(200).get();
  const listings = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Listings</h1>
          <p className="text-sm text-neutral-400">Firestore `adminProducts` (Cloudinary-backed images).</p>
        </div>
        <Link
          href="/admin/listings/new"
          className="rounded bg-neutral-100 text-neutral-950 px-4 py-2 text-sm font-semibold"
        >
          + New listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="border border-neutral-800 rounded p-6 text-neutral-300">No listings yet.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {listings.map((p) => {
            const img = p.image || (Array.isArray(p.images) ? p.images[0] : '') || '';
            const name = p.name || p.title || 'Untitled';
            return (
              <div key={p.id} className="border border-neutral-800 rounded overflow-hidden bg-neutral-950">
                <div className="relative aspect-[3/4] bg-neutral-900">
                  {img ? (
                    <Image src={img} alt={name} fill className="object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-neutral-600">No image</div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <div className="text-sm font-semibold line-clamp-1">{name}</div>
                  <div className="text-xs text-neutral-400">{p.category || '—'}</div>
                  <div className="text-sm text-neutral-200">{formatINR(p.price)}</div>
                  <div className="pt-2 flex gap-2">
                    <Link
                      className="flex-1 text-center rounded border border-neutral-700 px-3 py-2 text-sm hover:bg-neutral-900"
                      href={`/admin/listings/${p.id}`}
                    >
                      Edit
                    </Link>
                    <form action="/admin/api/listings/delete" method="post" className="flex-1">
                      <input type="hidden" name="id" value={p.id} />
                      <button
                        type="submit"
                        className="w-full rounded border border-red-900/60 text-red-200 px-3 py-2 text-sm hover:bg-red-950/40"
                      >
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

