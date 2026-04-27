'use client';

export async function uploadToCloudinary(file) {
  const fd = new FormData();
  fd.set('file', file);

  const res = await fetch('/admin/api/cloudinary/upload', {
    method: 'POST',
    body: fd,
    credentials: 'include',
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload?.error || 'Upload failed');
  }

  return await res.json();
}

