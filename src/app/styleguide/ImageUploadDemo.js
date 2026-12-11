"use client";

// W3D3-FE: Live ImageUpload example for the style guide. It passes a fake
// `send`, so NOTHING is uploaded and no API route is called: the first
// upload "succeeds", the next fails as a storage error, and so on, so both
// the success and the failure/Try again states can be seen.

import ImageUpload from "@/components/ImageUpload";

let attempt = 0;

async function fakeSend(_url, file) {
  // Wait a moment so "Uploading photo…" is visible.
  await new Promise((resolve) => setTimeout(resolve, 1200));
  attempt += 1;
  if (attempt % 2 === 0) return { status: 500, data: { error: "Demo failure" } };
  // A real upload answers with an app path. The site icon stands in for the
  // uploaded photo (the uploader only accepts paths on this site).
  return { status: 201, data: { imageUrl: `/favicon.ico?demo=${encodeURIComponent(file.name)}` } };
}

export default function ImageUploadDemo() {
  return (
    <div className="max-w-2xl">
      <p className="mb-6 text-sm text-muted">
        Demo only: nothing is sent to the server. Uploads alternate between success (the
        site icon stands in for the photo) and a storage failure.
      </p>
      <ImageUpload uploadUrl="/demo-only" recordName="activity" send={fakeSend} imageAlt="Demo photo" />
    </div>
  );
}
