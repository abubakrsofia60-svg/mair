import { v2 as cloudinary } from 'cloudinary';

let configured = false;

function ensureConfigured() {
  if (configured) return;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary env vars missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_SECRET.'
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  configured = true;
}

export function extractCloudinaryPublicId(inputUrl) {
  if (!inputUrl || typeof inputUrl !== 'string') return null;
  try {
    const u = new URL(inputUrl);
    // Example:
    // https://res.cloudinary.com/<cloud>/image/upload/v1712345678/folder/name.jpg
    const parts = u.pathname.split('/').filter(Boolean);
    const uploadIdx = parts.findIndex((p) => p === 'upload');
    if (uploadIdx === -1) return null;

    const afterUpload = parts.slice(uploadIdx + 1);
    // Strip version segment (v1234567890) if present.
    const withoutVersion =
      afterUpload.length && /^v\d+$/.test(afterUpload[0]) ? afterUpload.slice(1) : afterUpload;

    if (!withoutVersion.length) return null;
    const filename = withoutVersion.join('/');
    // Remove extension
    return filename.replace(/\.[a-zA-Z0-9]+$/, '');
  } catch {
    return null;
  }
}

export async function uploadImageBuffer({ buffer, filename, folder }) {
  ensureConfigured();

  const base64 = buffer.toString('base64');
  const dataUri = `data:application/octet-stream;base64,${base64}`;

  const res = await cloudinary.uploader.upload(dataUri, {
    folder: folder || 'listings',
    resource_type: 'image',
    filename_override: filename || undefined,
    use_filename: true,
    unique_filename: true,
  });

  return {
    url: res.secure_url,
    publicId: res.public_id,
    width: res.width,
    height: res.height,
    format: res.format,
  };
}

export async function destroyImageByPublicId(publicId) {
  ensureConfigured();
  if (!publicId) return { ok: true, result: 'skipped' };

  const res = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  return { ok: res.result === 'ok' || res.result === 'not found', result: res.result };
}

