// W3D3-BE: Bounded multipart upload and raster signature checks.
import { z } from "zod";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export async function readPhoto(request) {
  const max = MAX_PHOTO_BYTES + 65536;
  const reader = request.body?.getReader();
  if (!reader) throw new Error("missing");
  const chunks = []; let size = 0;
  while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > max) { await reader.cancel(); throw new RangeError("large"); } chunks.push(value); }
  const form = await new Response(Buffer.concat(chunks), { headers: { "Content-Type": request.headers.get("content-type") ?? "" } }).formData();
  const file = form.get("file");
  if ([...form.keys()].length !== 1 || !(file instanceof File) || file.size === 0) throw new Error("file");
  if (file.size > MAX_PHOTO_BYTES) throw new RangeError("large");
  z.object({ type: z.enum(["image/jpeg", "image/png", "image/webp"]), size: z.number().int().min(1).max(MAX_PHOTO_BYTES) }).parse({ type: file.type, size: file.size });
  const bytes = Buffer.from(await file.arrayBuffer());
  let ext, type;
  if (bytes.length > 12 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && bytes.subarray(-8,-4).toString() === "IEND") { ext="png"; type="image/png"; }
  if (bytes.length > 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 && bytes.at(-2) === 255 && bytes.at(-1) === 217) { ext="jpg"; type="image/jpeg"; }
  if (bytes.length > 16 && bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP" && bytes.readUInt32LE(4) === bytes.length - 8) { ext="webp"; type="image/webp"; }
  if (!ext || file.type !== type) throw new Error("format");
  return { bytes, ext, type };
}
