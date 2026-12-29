"use client";

const allowed = ["image/jpeg", "image/png", "image/webp"];
const maxBytes = 5 * 1024 * 1024;

/**
 * Redraws an image in the browser at a smaller size. Drawing it again also drops
 * hidden details such as the place where the photo was taken.
 */
async function redraw(file: Blob, side: number, type: "image/jpeg" | "image/webp", quality: number): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));
    return blob?.type === type ? blob : null;
  } catch {
    return null;
  }
}

/** A pickup or problem photo: JPEG, 1600 px on the long side. */
export const pickupPhoto = (file: Blob) => redraw(file, 1600, "image/jpeg", 0.82);

/** A catalogue image: WebP, 800 px. Null when the file is not a usable image. */
export async function catalogueImage(file: File): Promise<Blob | null> {
  if (!allowed.includes(file.type) || file.size > maxBytes) return null;
  return redraw(file, 800, "image/webp", 0.85);
}
