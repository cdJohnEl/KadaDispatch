import { MAX_PROOF_CHARS } from './schemas';

/** Shrinks a photo until it fits in a Firestore document. */
export async function compressPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That file could not be read as a photo');
  });
  try {
    for (const [maxSide, quality] of [[1280, 0.7], [1024, 0.6], [800, 0.5], [480, 0.4]]) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_PROOF_CHARS) return dataUrl;
    }
  } finally {
    bitmap.close();
  }
  throw new Error('That photo is too large. Please try another one');
}
