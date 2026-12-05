/**
 * Client-side automatic image compression & resizing before upload.
 * Converts heavy camera/studio photos (PNG/JPG/WebP) into lightweight WebP/JPEG
 * (~40-140 KB) so Admin uploads are fast and storefront pages stay snappy.
 */

export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  targetSizeKB?: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function compressImageFile(file: File, options: CompressOptions = {}): Promise<File> {
  // Never touch videos, SVGs, or already tiny files (< 60 KB)
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file;
  }
  if (file.size <= 60 * 1024) {
    return file;
  }

  const maxDim = options.maxDimension ?? 1200;
  const initialQuality = options.quality ?? 0.8;
  const targetBytes = (options.targetSizeKB ?? 160) * 1024;

  try {
    const img = await loadImageElement(file);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) return file;

    let targetW = naturalW;
    let targetH = naturalH;
    if (naturalW > maxDim || naturalH > maxDim) {
      const ratio = Math.min(maxDim / naturalW, maxDim / naturalH);
      targetW = Math.max(1, Math.round(naturalW * ratio));
      targetH = Math.max(1, Math.round(naturalH * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Prefer WebP (supports transparency & yields smallest size), fallback to JPEG
    let outputMime = 'image/webp';
    let blob = await canvasToBlob(canvas, outputMime, initialQuality);
    if (!blob || blob.type !== 'image/webp') {
      outputMime = 'image/jpeg';
      blob = await canvasToBlob(canvas, outputMime, initialQuality);
    }

    // Second pass at slightly lower quality if still above target budget
    if (blob && blob.size > targetBytes) {
      const lighter = await canvasToBlob(canvas, outputMime, Math.max(0.58, initialQuality - 0.16));
      if (lighter && lighter.size < blob.size) {
        blob = lighter;
      }
    }

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = outputMime === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    return new File([blob], `${baseName}.${ext}`, {
      type: outputMime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

export async function compressImageFiles(
  files: FileList | File[],
  options: CompressOptions = {},
): Promise<File[]> {
  const list = Array.from(files);
  return Promise.all(list.map((file) => compressImageFile(file, options)));
}
