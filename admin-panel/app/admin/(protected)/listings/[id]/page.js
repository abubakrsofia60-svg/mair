import { adminDb } from '@/lib/firebaseAdmin';
import { notFound } from 'next/navigation';

import ListingForm from '../listing-form';

export default async function EditListingPage({ params }) {
  const id = params?.id;
  const doc = await adminDb().collection('adminProducts').doc(id).get();
  if (!doc.exists) notFound();

  const data = doc.data();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Edit Listing</h1>
        <p className="text-sm text-neutral-400">Replacing images will delete old Cloudinary images automatically.</p>
      </div>
      <ListingForm initial={{ id: doc.id, ...data }} />
    </div>
  );
}

