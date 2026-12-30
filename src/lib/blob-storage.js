// Backend 2: private file storage for photos and receipts (Supabase Storage).
// Replaces the Azure Blob version from W3D3-BE. SERVER ONLY: the secret key can
// open every file in the bucket, so routes check the person's role BEFORE
// calling anything here.
//
// The database stores a file's path ("activities/3/<random>.jpg"), never a full
// link, so moving to another storage service won't break saved records.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "club-files";

// The only file types we store. Also decides the Content-Type when reading.
const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

// Made on the first request, not at import, so `next build` works without secrets.
let client;
function bucket() {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("File storage is not configured");
    // We only use Storage. Login stays our own JWT, so Supabase's sessions are off.
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client.storage.from(BUCKET);
}

// Checks that a saved path really belongs to this record, so a wrong value in
// the database can't open another record's file. Returns the path or null.
// W4D3-BE: receipts may also be PDFs; photos are images only.
export function storedPath(path, kind, id) {
  const prefix = `${kind}/${id}/`;
  const name = kind === "receipts" ? /^[a-f0-9-]+\.(jpg|png|webp|pdf)$/ : /^[a-f0-9-]+\.(jpg|png|webp)$/;
  return path?.startsWith(prefix) && name.test(path.slice(prefix.length)) ? path : null;
}

// Saves a file under a new random name and returns its path.
export async function uploadFile(kind, id, file) {
  const path = `${kind}/${id}/${randomUUID()}.${file.ext}`;
  const { error } = await bucket().upload(path, file.bytes, { contentType: file.type, cacheControl: "0", upsert: false });
  if (error) throw error;
  return path;
}

// Returns { body, type }, or null when the file doesn't exist.
export async function downloadFile(path) {
  const { data, error } = await bucket().download(path);
  if (error) {
    // Supabase may answer 400 with "404" inside, so check both.
    if (error.status === 404 || String(error.statusCode) === "404") return null;
    throw error;
  }
  return { body: data, type: TYPES[path.split(".").pop()] ?? "application/octet-stream" };
}

// Deleting a file that's already gone is fine.
export async function deleteFile(path) {
  const { error } = await bucket().remove([path]);
  if (error) throw error;
}
