// W3D3-BE: Bounded multipart upload and raster signature checks.
// W4D3-BE: the reading part is shared with receipt uploads (readReceipt), which
// also accept PDF. Photos behave exactly as before.
import { z } from "zod";
// Backend 2: 4 MB, because Vercel refuses requests over 4.5 MB. The storage
// bucket has the same limit.
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

// Reads one "file" field without ever holding more than the limit in memory.
// Throws RangeError when too large, Error otherwise.
async function readOneFile(request, types) {
  const max = MAX_PHOTO_BYTES + 65536;
  const reader = request.body?.getReader();
  if (!reader) throw new Error("missing");
  const chunks = []; let size = 0;
  while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > max) { await reader.cancel(); throw new RangeError("large"); } chunks.push(value); }
  const form = await new Response(Buffer.concat(chunks), { headers: { "Content-Type": request.headers.get("content-type") ?? "" } }).formData();
  const file = form.get("file");
  if ([...form.keys()].length !== 1 || !(file instanceof File) || file.size === 0) throw new Error("file");
  if (file.size > MAX_PHOTO_BYTES) throw new RangeError("large");
  z.object({ type: z.enum(types), size: z.number().int().min(1).max(MAX_PHOTO_BYTES) }).parse({ type: file.type, size: file.size });
  return { file, bytes: Buffer.from(await file.arrayBuffer()) };
}

// Checks the bytes really are a PNG, JPEG or WebP (the browser's type can lie).
function imageFormat(bytes) {
  if (bytes.length > 12 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && bytes.subarray(-8,-4).toString() === "IEND") return { ext: "png", type: "image/png" };
  if (bytes.length > 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 && bytes.at(-2) === 255 && bytes.at(-1) === 217) return { ext: "jpg", type: "image/jpeg" };
  if (bytes.length > 16 && bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP" && bytes.readUInt32LE(4) === bytes.length - 8) return { ext: "webp", type: "image/webp" };
  return null;
}

// W4D3-BE: a PDF starts with "%PDF-" and ends with "%%EOF" (allowing trailing
// whitespace). That's a shape check, not a full PDF parse: receipts are only
// ever downloaded by officers, never opened inside the site.
function pdfFormat(bytes) {
  const tail = bytes.subarray(Math.max(0, bytes.length - 1024)).toString("latin1");
  if (bytes.length > 8 && bytes.subarray(0, 5).toString("latin1") === "%PDF-" && tail.includes("%%EOF")) return { ext: "pdf", type: "application/pdf" };
  return null;
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function readPhoto(request) {
  const { file, bytes } = await readOneFile(request, IMAGE_TYPES);
  const format = imageFormat(bytes);
  if (!format || file.type !== format.type) throw new Error("format");
  return { bytes, ...format };
}

// W4D3-BE: an expense receipt: JPEG, PNG, WebP or PDF, up to 4 MB.
export async function readReceipt(request) {
  const { file, bytes } = await readOneFile(request, [...IMAGE_TYPES, "application/pdf"]);
  const format = imageFormat(bytes) ?? pdfFormat(bytes);
  if (!format || file.type !== format.type) throw new Error("format");
  return { bytes, ...format };
}
