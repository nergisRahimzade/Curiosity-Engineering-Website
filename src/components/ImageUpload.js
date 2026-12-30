"use client";

// W3D3-FE: Shared photo uploader for records that already exist.
// Used by the project editor (/projects/[id]/overview) and, from W3D5-FE, by
// the officer activity forms.
//
//   <ImageUpload
//     uploadUrl={`/api/projects/${id}/image`}     // or /api/activities/[id]/image
//     currentImageUrl={project.imageUrl}         // null when there's no photo yet
//     imageAlt={`Photo of the ${title} project`}
//     recordName="project"                       // used in messages
//   />
//
// How it talks to the API (W3D3-BE, src/lib/record-photo.js):
// - POST multipart FormData with exactly one field, "file".
// - 201 { imageUrl } on success; 400, 401, 403, 404, 413 or 500 otherwise.
// - The browser sets the multipart Content-Type itself (it adds the
//   "boundary" that separates the parts), so we never set that header.
// The checks below are only for quick, friendly messages. The server checks
// the file again (including its real bytes) and its answer is what counts.
//
// It uploads on its own button, separately from any text form on the page,
// and never reloads the page, so unsaved edits elsewhere are kept.
//
// Frontend 2: a picked photo is made smaller first (src/lib/shrink-photo.js),
// so a normal phone photo fits the 4 MB limit. The preview shows the smaller
// copy, and that copy is what gets uploaded.

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Button from "@/components/Button";
import { FormProblem } from "@/components/projects/SaveForm";
// Prisma-free constant shared with the server's own check, so the limit is
// written in one place.
import { MAX_PHOTO_BYTES } from "@/lib/photo-upload";
import { MAX_ORIGINAL_BYTES, UNREADABLE_PHOTO_TEXT, looksLikePhoto, shrinkPhoto } from "@/lib/shrink-photo";

// Same list as the server's check in src/lib/photo-upload.js. Also the file
// picker's `accept`: with these types, iPhones hand over a JPEG copy of a HEIC photo.
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const LIMIT_TEXT = "4 MB";

const MESSAGES = {
  network:
    "We couldn't reach the server, so the photo wasn't uploaded. Check your connection and try again.",
  server:
    "The photo couldn't be stored, so nothing changed. Please try again in a few minutes. If it keeps happening, tell an officer.",
  noReply:
    "The server didn't confirm the upload. Reload the page to check whether the photo changed.",
  rejected:
    "The server couldn't accept this file. Choose a JPEG, PNG or WebP photo that opens on your device, then try again.",
  tooLarge: `This photo is too large. Photos can be at most ${LIMIT_TEXT}.`,
  session:
    "Your login has expired, so the photo wasn't uploaded. Your other unsaved changes on this page are still here.",
};

// "2.4 MB" or "180 KB" for messages. 1 MB here means 1,048,576 bytes, like the limit.
function formatSize(bytes) {
  if (bytes < 1048576) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

// Frontend 2: a message for a picked file we can't even try to shrink, or null.
function checkPicked(file) {
  if (file.size === 0) return "This file is empty. Choose a different photo.";
  if (!looksLikePhoto(file)) {
    return "This file isn't a photo. Choose a JPEG, PNG or WebP photo (SVG drawings can't be uploaded).";
  }
  if (file.size > MAX_ORIGINAL_BYTES) {
    return `This file is ${formatSize(file.size)}, too large to prepare for upload. Choose a smaller photo.`;
  }
  return null;
}

// Returns a message for a (shrunk) file we already know the server will
// refuse, or null if it looks fine.
export function checkPhoto(file) {
  if (!file) return "Choose a photo first.";
  if (file.size === 0) return "This file is empty. Choose a different photo.";
  if (!PHOTO_TYPES.includes(file.type)) {
    return "Choose a JPEG, PNG or WebP photo. Other kinds of files (like HEIC, GIF or SVG) can't be uploaded.";
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return `This photo is ${formatSize(file.size)}. Photos can be at most ${LIMIT_TEXT}.`;
  }
  return null;
}

// The real upload. Returns { status, data }; throws only if the request
// never reached the server (offline, connection dropped).
export async function sendPhoto(url, file) {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(url, { method: "POST", body, cache: "no-store" });
  // An HTML error page from the host isn't JSON: treat it as no details.
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

// A site-relative path like "/api/projects/3/image" (not "//evil.example").
function isAppImageUrl(value) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//");
}

export default function ImageUpload({
  uploadUrl,
  currentImageUrl = null,
  imageAlt,
  recordName = "record",
  label = "New photo",
  deniedText,
  // Tests and the style guide pass a fake; pages leave the real one.
  send = sendPhoto,
  onUploaded,
}) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  // The photo shown as "current". After an upload the API returns the same
  // address as before, so ?v= makes the browser fetch the new photo.
  const [shownUrl, setShownUrl] = useState(currentImageUrl);
  const [currentBroken, setCurrentBroken] = useState(false);
  const [file, setFile] = useState(null);
  // Frontend 2: the picked file's size before shrinking (null if unchanged),
  // and whether the shrinking is still running.
  const [originalSize, setOriginalSize] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [previewBroken, setPreviewBroken] = useState(false);
  const [fileError, setFileError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState(null);
  const [focusRequest, setFocusRequest] = useState(null);

  // A ref, not state: it changes at once, so a double click can't send twice.
  const sendingRef = useRef(false);
  // Counts picks, so a slow shrink can't replace a photo picked after it.
  const pickRef = useRef(0);
  const inputRef = useRef(null);
  const problemRef = useRef(null);
  // A reply that lands after the page was left mustn't move focus
  // (Next keeps visited pages alive but hidden).
  const visibleRef = useRef(false);
  const handledFocusRef = useRef(0);

  useEffect(() => {
    visibleRef.current = true;
    return () => {
      visibleRef.current = false;
    };
  }, []);

  // Runs after React has drawn the message, so it exists to focus.
  useEffect(() => {
    if (!focusRequest || focusRequest.count === handledFocusRef.current) return;
    handledFocusRef.current = focusRequest.count;
    (focusRequest.target === "problem" ? problemRef.current : inputRef.current)?.focus();
  }, [focusRequest]);

  function moveFocusTo(target) {
    if (!visibleRef.current) return;
    setFocusRequest((current) => ({ target, count: (current?.count ?? 0) + 1 }));
  }

  function clearSelection() {
    pickRef.current += 1; // any shrink still running is no longer wanted
    setPreparing(false);
    setFile(null);
    setOriginalSize(null);
    setPreviewBroken(false);
    setFileError(null);
    // Lets the same file be picked again (otherwise no change event fires).
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleChange(event) {
    if (sendingRef.current) return;
    const picked = event.target.files?.[0] ?? null;
    const pick = ++pickRef.current;
    setProblem(null);
    setNotice("");
    setPreviewBroken(false);
    setFile(null);
    setOriginalSize(null);
    const early = picked ? checkPicked(picked) : null;
    if (!picked || early) {
      setPreparing(false);
      setFileError(early);
      return;
    }

    setFileError(null);
    setPreparing(true);
    let ready = null;
    let error = null;
    try {
      ready = await shrinkPhoto(picked);
      error = checkPhoto(ready);
    } catch {
      error = UNREADABLE_PHOTO_TEXT;
    }
    if (pick !== pickRef.current) return; // another photo was picked meanwhile
    setPreparing(false);
    setFileError(error);
    // A file we know will be refused gets no preview and no Upload button.
    setFile(error ? null : ready);
    setOriginalSize(!error && ready !== picked ? picked.size : null);
  }

  function handlePreviewError() {
    setPreviewBroken(true);
    setFileError("This file can't be opened as a photo. It may be damaged. Choose a different photo.");
  }

  function cancel() {
    if (sendingRef.current) return;
    clearSelection();
    setProblem(null);
    moveFocusTo("input");
  }

  async function upload() {
    if (sendingRef.current) return;
    const error = checkPhoto(file) ?? (previewBroken ? fileError : null);
    if (error) {
      setFileError(error);
      moveFocusTo("input");
      return;
    }

    sendingRef.current = true;
    setUploading(true);
    setProblem(null);
    setNotice("");

    let result = null;
    try {
      result = await send(uploadUrl, file);
    } catch {
      result = null;
    }
    sendingRef.current = false;
    setUploading(false);

    const fail = (kind, text) => {
      // The chosen file stays selected, so "Try again" re-sends it.
      setProblem({ kind, text });
      moveFocusTo("problem");
    };

    if (!result) return fail("error", MESSAGES.network);
    const { status, data } = result;

    if (status >= 200 && status < 300) {
      if (!isAppImageUrl(data?.imageUrl)) return fail("error", MESSAGES.noReply);
      const separator = data.imageUrl.includes("?") ? "&" : "?";
      setShownUrl(`${data.imageUrl}${separator}v=${Date.now()}`);
      setCurrentBroken(false);
      clearSelection();
      setNotice("Photo uploaded.");
      onUploaded?.(data.imageUrl);
      // The Upload button is gone now; put focus somewhere sensible.
      moveFocusTo("input");
      return;
    }
    if (status === 400) return fail("error", MESSAGES.rejected);
    if (status === 401) return fail("session", MESSAGES.session);
    if (status === 403) {
      return fail(
        "denied",
        deniedText ?? `You don't have permission to change this ${recordName}'s photo, so it wasn't uploaded.`,
      );
    }
    if (status === 404) {
      return fail("missing", `This ${recordName} no longer exists or was archived, so the photo wasn't uploaded.`);
    }
    if (status === 413) return fail("error", MESSAGES.tooLarge);
    return fail("error", MESSAGES.server);
  }

  const describedBy = [fileError ? errorId : null, hintId].filter(Boolean).join(" ");
  const statusText = uploading ? "Uploading photo…" : preparing ? "Preparing photo…" : notice;

  return (
    <div className="space-y-5">
      <FormProblem problem={problem} problemRef={problemRef} retryVerb="upload again" />

      <div className={`grid gap-5 ${file ? "sm:grid-cols-2" : ""}`}>
        <figure>
          <figcaption className="text-sm font-medium">Current photo</figcaption>
          <div className="mt-2 aspect-[4/3] max-w-sm overflow-hidden rounded-lg border border-line bg-raised">
            {shownUrl && !currentBroken ? (
              <Image
                // key: a new address gives a fresh <img>, so an old error
                // doesn't stick to the new photo.
                key={shownUrl}
                unoptimized // The app route checks who may see the photo.
                src={shownUrl}
                alt={imageAlt}
                width={800}
                height={600}
                onError={() => setCurrentBroken(true)}
                className="block h-full w-full object-cover"
              />
            ) : (
              <p className="flex h-full items-center justify-center p-4 text-center text-sm text-muted">
                {shownUrl ? "The current photo couldn't be loaded." : "No photo yet."}
              </p>
            )}
          </div>
        </figure>

        {file && (
          <figure>
            <figcaption className="text-sm font-medium">
              Selected photo <span className="font-normal text-muted">(not uploaded yet)</span>
            </figcaption>
            <div className="mt-2 aspect-[4/3] max-w-sm overflow-hidden rounded-lg border border-line bg-raised">
              {previewBroken ? (
                <p className="flex h-full items-center justify-center p-4 text-center text-sm text-muted">
                  Preview unavailable
                </p>
              ) : (
                <LocalPreview file={file} onError={handlePreviewError} />
              )}
            </div>
            <p className="mt-2 text-sm break-all text-muted">
              {file.name} · {formatSize(file.size)}
              {originalSize && ` (made smaller from ${formatSize(originalSize)})`}
            </p>
          </figure>
        )}
      </div>

      <div>
        <label htmlFor={inputId} className="block text-sm font-medium">
          {label}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={PHOTO_TYPES.join(",")}
          onChange={handleChange}
          disabled={uploading}
          aria-invalid={fileError ? true : undefined}
          aria-describedby={describedBy}
          className="mt-1.5 block w-full max-w-md rounded-md text-sm text-muted file:mr-4 file:h-11 file:cursor-pointer file:rounded-md file:border file:border-field file:bg-background file:px-4 file:text-sm file:font-medium file:text-foreground hover:file:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
        />
        {fileError && (
          <p id={errorId} className="mt-1.5 text-sm text-danger">
            {fileError}
          </p>
        )}
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          JPEG, PNG or WebP. Large photos are made smaller before upload, so they fit the {LIMIT_TEXT} limit. It replaces the current photo.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {file && !previewBroken && (
          <>
            {/* aria-disabled, not disabled: disabling would drop keyboard
                focus. sendingRef is what really blocks a second upload. */}
            <Button onClick={upload} aria-disabled={uploading || undefined}>
              {problem ? "Try again" : "Upload photo"}
            </Button>
            <Button variant="ghost" onClick={cancel} aria-disabled={uploading || undefined}>
              Cancel
            </Button>
          </>
        )}
        <p
          role="status"
          className={`text-sm ${notice && !uploading ? "font-medium text-success" : "text-muted"}`}
        >
          {statusText}
        </p>
      </div>
    </div>
  );
}

// The chosen file, shown from the device before it's sent. The object URL is
// made when the <img> appears and freed when it goes (React 19 ref cleanup),
// so previews never pile up in memory, even if the page is hidden and shown again.
function LocalPreview({ file, onError }) {
  const attach = useCallback(
    (img) => {
      if (!img) return undefined;
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  return (
    // A plain <img>: a local blob: preview can't go through next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={attach}
      alt={`Preview of ${file.name}`}
      onError={onError}
      className="block h-full w-full object-cover"
    />
  );
}
