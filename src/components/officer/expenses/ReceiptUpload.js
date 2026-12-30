// W4D4-FE: Separate private receipt upload; text edits remain in their own form.
// Frontend 2: receipt photos are made smaller before upload, like other photos
// (src/lib/shrink-photo.js). PDFs can't be made smaller, so they keep the 4 MB limit.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import { FormProblem } from "@/components/projects/SaveForm";
import { MAX_PHOTO_BYTES } from "@/lib/photo-upload";
import { MAX_ORIGINAL_BYTES, UNREADABLE_PHOTO_TEXT, looksLikePhoto, shrinkPhoto } from "@/lib/shrink-photo";

const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const PDF = "application/pdf";

// Frontend 2: before upload. A PDF must already fit; a photo is shrunk first.
function checkPicked(file) {
  if (!file) return "Choose a receipt first.";
  if (!file.size) return "This file is empty. Choose another receipt.";
  if (file.type === PDF) return file.size > MAX_PHOTO_BYTES ? "PDF receipts must be at most 4 MB. PDFs can't be made smaller here." : null;
  if (!looksLikePhoto(file)) return "Choose a photo or a PDF of the receipt.";
  if (file.size > MAX_ORIGINAL_BYTES) return "This photo is too large to prepare for upload. Choose a smaller one.";
  return null;
}

// What the server accepts: checked on the file that is actually sent.
function checkFile(file) {
  if (!file) return "Choose a receipt first.";
  if (!file.size) return "This file is empty. Choose another receipt.";
  if (file.size > MAX_PHOTO_BYTES) return "Receipts must be at most 4 MB.";
  if (!TYPES.includes(file.type)) return "Choose a JPEG, PNG, WebP or PDF receipt.";
  return null;
}

export default function ReceiptUpload({ expenseId, currentUrl }) {
  const router = useRouter();
  const [receiptUrl, setReceiptUrl] = useState(currentUrl);
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [problem, setProblem] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [notice, setNotice] = useState("");
  const [focusRequest, setFocusRequest] = useState(null);
  const inputRef = useRef(null);
  const problemRef = useRef(null);
  const sending = useRef(false);
  const visible = useRef(false);
  const handled = useRef(null);

  useEffect(() => {
    visible.current = true;
    return () => { visible.current = false; };
  }, []);
  useEffect(() => {
    if (!visible.current || !focusRequest || handled.current === focusRequest) return;
    handled.current = focusRequest;
    (focusRequest.target === "file" ? inputRef : problemRef).current?.focus();
  }, [focusRequest]);

  function invalid(message) {
    setError(message);
    if (visible.current) setFocusRequest({ target: "file" });
  }
  function fail(kind, text) {
    setProblem({ kind, text });
    if (visible.current) setFocusRequest({ target: "problem" });
  }
  async function upload(event) {
    event.preventDefault();
    if (sending.current) return;
    setProblem(null); setNotice("");
    const bad = checkPicked(file);
    if (bad) return invalid(bad);
    setError(null); sending.current = true; setUploading(true);
    // Shrink a photo now, at upload time; `sending` already blocks a second press.
    let ready = file;
    if (file.type !== PDF) {
      setPreparing(true);
      try { ready = await shrinkPhoto(file); } catch { ready = null; }
      setPreparing(false);
    }
    const unfit = ready ? checkFile(ready) : UNREADABLE_PHOTO_TEXT;
    if (unfit) { sending.current = false; setUploading(false); return invalid(unfit); }
    const body = new FormData(); body.append("file", ready);
    let response, data;
    try {
      response = await fetch(`/api/expenses/${expenseId}/receipt`, { method: "POST", body, cache: "no-store" });
      data = await response.json().catch(() => ({}));
    } catch { response = null; }
    sending.current = false; setUploading(false);
    if (response?.ok && data?.expense?.id === expenseId && data.expense.receiptUrl === `/api/expenses/${expenseId}/receipt`) {
      setReceiptUrl(data.expense.receiptUrl); setFile(null); inputRef.current.value = "";
      setNotice("Receipt uploaded."); router.refresh(); return;
    }
    if (response?.status === 400) return invalid("The server couldn't accept this receipt. Choose a valid JPEG, PNG, WebP or PDF.");
    if (response?.status === 413) return invalid("Receipts must be at most 4 MB.");
    if (response?.status === 401) return fail("session", "Your login has expired. Your selected file and unsaved expense entries are still here. Log in again before uploading.");
    if (response?.status === 403) return fail("denied", "You no longer have officer access. Your selected file and expense entries are still here.");
    if (response?.status === 404) return fail("missing", "This expense no longer exists. Copy any entries you need before leaving.");
    return fail("error", "The upload couldn't be confirmed. Your selected file is still here. Reload to check the receipt before trying again.");
  }

  return <div className="mt-3">
    <p className="text-sm text-muted">A photo (made smaller before upload) or a PDF of up to 4 MB. Uploads save separately and keep unsaved expense entries. A new receipt replaces the current one.</p>
    {receiptUrl && <Button href={receiptUrl} prefetch={false} target="_blank" variant="secondary" className="mt-4">Open receipt</Button>}
    <form method="post" encType="multipart/form-data" noValidate onSubmit={upload} aria-label="Upload expense receipt" className="mt-5 space-y-4">
      <FormProblem problem={problem} problemRef={problemRef} retryVerb="upload" />
      <FormField label="New receipt" name="file" type="file" accept={TYPES.join(",")} ref={inputRef} error={error} disabled={uploading}
        onChange={(event) => {
          if (sending.current) return;
          const picked = event.target.files?.[0] ?? null;
          setFile(picked); setError(picked ? checkPicked(picked) : null); setProblem(null); setNotice("");
        }} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" aria-disabled={uploading || undefined}>Upload receipt</Button>
        <p role="status" className="text-sm text-muted">{preparing ? "Preparing photo…" : uploading ? "Uploading receipt…" : notice}</p>
      </div>
    </form>
  </div>;
}
