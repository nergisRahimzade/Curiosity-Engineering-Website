// W3D3-BE: Private Azure blobs; credentials are resolved only at request time.
import { BlobServiceClient } from "@azure/storage-blob";
import { DefaultAzureCredential } from "@azure/identity";
export function container() {
  const url = process.env.AZURE_STORAGE_ACCOUNT_URL;
  const name = process.env.AZURE_STORAGE_PHOTO_CONTAINER;
  if (!url || !name) throw new Error("Photo storage is not configured");
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".blob.core.windows.net") || parsed.search || parsed.username || parsed.password || parsed.pathname !== "/") throw new Error("Invalid storage endpoint");
  return new BlobServiceClient(parsed.origin, new DefaultAzureCredential()).getContainerClient(name);
}
// W4D3-BE: receipts ("receipts" kind) may also be PDFs; photos stay images only.
export function storedBlob(url, kind, id) {
  const c = container();
  const prefix = `${c.url}/${kind}/${id}/`;
  const name = kind === "receipts" ? /^[a-f0-9-]+\.(jpg|png|webp|pdf)$/ : /^[a-f0-9-]+\.(jpg|png|webp)$/;
  if (!url?.startsWith(prefix) || !name.test(url.slice(prefix.length))) return null;
  return c.getBlockBlobClient(url.slice(c.url.length + 1));
}
