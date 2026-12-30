// Frontend 2: makes a photo smaller in the browser before it's uploaded, so a
// normal phone photo (often 3–12 MB) fits the 4 MB limit without the officer
// resizing it first. BROWSER ONLY (it draws on a canvas). Used by
// src/components/ImageUpload.js and the receipt upload.
//
//   const small = await shrinkPhoto(file); // a WebP or JPEG File, at most 1600 px wide
//   // throws PhotoReadError when the browser can't open the photo (e.g. HEIC outside Safari)
//
// Re-drawing the photo also drops its hidden details (EXIF), such as the GPS
// location a phone stores in a picture. (A photo that is already small is
// sent as it was, details included.)

// The plan's size: sharp on any screen, and about 300 KB, so roughly 3,000
// photos fit Supabase's free 1 GB of file storage.
const MAX_WIDTH = 1600;
// Also caps very tall photos (a long screenshot), because phones refuse to
// draw a canvas over about 16 million pixels.
const MAX_HEIGHT = 4000;
const TARGET_BYTES = 300 * 1024;
// Quality goes down one step at a time until the photo is about 300 KB.
const QUALITIES = [0.85, 0.75, 0.65, 0.55];
// Anything bigger isn't a normal photo, and opening it could freeze a phone.
export const MAX_ORIGINAL_BYTES = 40 * 1024 * 1024;
// The types the server accepts (src/lib/photo-upload.js).
const SERVER_TYPES = ["image/jpeg", "image/png", "image/webp"];

// One message for "the browser can't open this photo", used by both uploaders.
export const UNREADABLE_PHOTO_TEXT =
  "Your browser can't open this photo, so it can't be uploaded. iPhone photos saved as HEIC often can't be opened outside Safari. "
  + "Save it as a JPEG first (on the iPhone: Settings → Camera → Formats → Most Compatible), then try again.";

export class PhotoReadError extends Error {}

// Files worth trying to open: any image except SVG drawings, plus HEIC/HEIF,
// which some browsers report with no type at all.
export function looksLikePhoto(file) {
  if (file.type === "image/svg+xml") return false;
  return file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name);
}

// canvas.toBlob as a Promise. Resolves null if the browser couldn't make one.
function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function shrinkPhoto(file) {
  let bitmap;
  try {
    // Browsers turn the photo the right way up here (the phone's rotation flag).
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoReadError("unreadable");
  }
  try {
    const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0, width, height);

    // WebP is smaller and keeps transparency. A browser that can't write it
    // hands back a PNG instead, so check the type and fall back to JPEG.
    let type = "image/webp";
    let blob = await toBlob(canvas, type, QUALITIES[0]);
    if (blob?.type !== type) {
      type = "image/jpeg";
      // JPEG has no transparency: put white behind the photo, not black.
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      blob = await toBlob(canvas, type, QUALITIES[0]);
    }
    for (const quality of QUALITIES.slice(1)) {
      if (!blob || blob.size <= TARGET_BYTES) break;
      blob = await toBlob(canvas, type, quality);
    }
    if (!blob) throw new PhotoReadError("unreadable");

    // A small photo that re-drawing would only make bigger stays as it was.
    if (scale === 1 && SERVER_TYPES.includes(file.type) && file.size <= blob.size) return file;
    const name = `${file.name.replace(/\.[^.]*$/, "") || "photo"}.${type === "image/webp" ? "webp" : "jpg"}`;
    return new File([blob], name, { type, lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}
