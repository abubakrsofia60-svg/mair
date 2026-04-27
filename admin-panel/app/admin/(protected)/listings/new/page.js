import ListingForm from '../listing-form';

export default function NewListingPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">New Listing</h1>
        <p className="text-sm text-neutral-400">Upload images to Cloudinary and save to Firestore.</p>
      </div>
      <ListingForm initial={null} />
    </div>
  );
}

