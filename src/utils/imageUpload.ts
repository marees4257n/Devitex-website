const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_ADMIN_IMAGE_DATA_URL_CHARS = 250000;
export const MAX_RAW_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB raw limit before resize

export function isValidAdminImageUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return true;
  if (trimmed.length <= 500 && /^https:\/\/.+/.test(trimmed)) return true;
  if (
    trimmed.length <= MAX_ADMIN_IMAGE_DATA_URL_CHARS &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    return true;
  }
  return false;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  if (idx < 0) return 0;
  return Math.round(((dataUrl.length - idx - 1) * 3) / 4);
}

/**
 * Resizes and compresses an uploaded image file in the browser into a compact
 * JPEG/WebP data URL guaranteed to stay under Firestore's safe admin rule cap.
 */
export async function compressImageFileForUpload(
  file: File,
  options: { maxWidth: number; maxHeight: number; initialQuality?: number; maxChars?: number }
): Promise<{ dataUrl: string; width: number; height: number; sizeBytes: number }> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP image file.');
  }
  if (file.size > MAX_RAW_UPLOAD_BYTES) {
    throw new Error('Image is too large (max 10 MB before compression).');
  }

  const maxChars = Math.min(
    MAX_ADMIN_IMAGE_DATA_URL_CHARS,
    Math.max(15000, options.maxChars ?? MAX_ADMIN_IMAGE_DATA_URL_CHARS)
  );

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read this image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, options.maxWidth / img.naturalWidth, options.maxHeight / img.naturalHeight);
    let width = Math.max(1, Math.round(img.naturalWidth * scale));
    let height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas image processing is unavailable in this browser.');

    let quality = options.initialQuality ?? 0.8;
    let dataUrl = '';

    for (let attempt = 0; attempt < 9; attempt += 1) {
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= maxChars) {
        return {
          dataUrl,
          width,
          height,
          sizeBytes: estimateDataUrlBytes(dataUrl),
        };
      }
      if (quality > 0.42) {
        quality -= 0.1;
      } else {
        width = Math.max(240, Math.round(width * 0.78));
        height = Math.max(180, Math.round(height * 0.78));
      }
    }

    throw new Error('Could not compress image small enough. Try a smaller or simpler image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
