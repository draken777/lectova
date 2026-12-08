// Client-side: shrink a phone photo before upload (faster upload, cheaper AI call).

export const MAX_PHOTOS = 5;
export const MAX_INPUT_BYTES = 8 * 1024 * 1024; // 8 MB before resize
const MAX_SIDE = 1600;
const QUALITY = 0.8;

/** Resize so the long side is at most 1600px and re-encode as JPEG (quality 0.8). */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/jpeg", QUALITY),
  );
}
