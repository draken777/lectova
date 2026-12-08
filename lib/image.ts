// Client-side: shrink a phone photo before upload (faster upload, cheaper AI call).

export const MAX_PHOTOS = 5;
export const MAX_INPUT_BYTES = 30 * 1024 * 1024; // 30 MB before resize (big phone cameras)
const MAX_SIDE = 1600;
const QUALITY = 0.8;
// Formats the AI accepts as-is, used only if the phone can't decode the photo for resizing.
const UPLOADABLE = ["image/jpeg"]; // stored and sent to the AI as JPEG
const MAX_RAW_UPLOAD = 4.5 * 1024 * 1024;

export class PhotoReadError extends Error {}

type Drawable = { source: CanvasImageSource; width: number; height: number; done: () => void };

/** Fast path: decode (already shrunk, rotated upright) with createImageBitmap. */
async function decodeWithBitmap(file: File): Promise<Drawable> {
  // Read the size first so the decoder can shrink while decoding (saves phone memory).
  const probe = await createImageBitmap(file);
  const { width: w, height: h } = probe;
  probe.close();
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
      resizeWidth: Math.max(1, Math.round(w * scale)),
      resizeHeight: Math.max(1, Math.round(h * scale)),
      resizeQuality: "high",
    });
  } catch {
    bitmap = await createImageBitmap(file);
  }
  return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
}

/** Fallback: decode with an <img> tag (works on more phones, e.g. iPhone HEIC in Safari). */
function decodeWithImg(file: File): Promise<Drawable> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () =>
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        done: () => URL.revokeObjectURL(url),
      });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("img decode failed"));
    };
    img.src = url;
  });
}

function toJpeg(d: Drawable): Promise<Blob> {
  const scale = Math.min(1, MAX_SIDE / Math.max(d.width, d.height));
  const width = Math.max(1, Math.round(d.width * scale));
  const height = Math.max(1, Math.round(d.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(d.source, 0, 0, width, height);
  d.done();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/jpeg", QUALITY),
  );
}

/** Resize so the long side is at most 1600px and re-encode as JPEG (quality 0.8). */
export async function compressImage(file: File): Promise<Blob> {
  for (const decode of [decodeWithBitmap, decodeWithImg]) {
    try {
      return await toJpeg(await decode(file));
    } catch (err) {
      console.warn("[photo] decode attempt failed", file.type, file.size, err);
    }
  }
  // Couldn't resize on this phone: upload the original if the AI can read it.
  if (UPLOADABLE.includes(file.type) && file.size <= MAX_RAW_UPLOAD) return file;

  const isHeic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  throw new PhotoReadError(
    isHeic
      ? "This phone saved the photo as HEIC, which the browser can't open. On iPhone: Settings → Camera → Formats → Most Compatible, then try again."
      : "Couldn't read this photo on your phone. Try again, or pick it from the gallery.",
  );
}
