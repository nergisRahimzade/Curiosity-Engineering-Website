"use client";

// W3D3-FE: One activity's photo on /activities. A client component only so it
// can notice a photo that fails to load (deleted blob, storage down) and show
// a calm "Photo unavailable" box instead of the browser's broken-image icon.
//
// Photos come from /api/activities/[id]/image (W3D3-BE), which streams them
// from private Azure Blob Storage. unoptimized: the app route serves the
// file itself; Next's image optimizer must not fetch or cache it.

import { useState } from "react";
import Image from "next/image";

export default function ActivityPhoto({ src, alt }) {
  const [broken, setBroken] = useState(false);

  if (broken) {
    return (
      <div className="flex h-full w-full items-center justify-center p-4 text-center text-sm text-muted">
        {/* Text, not an icon, so it reads the same for everyone. */}
        Photo unavailable
      </div>
    );
  }

  return (
    <Image
      unoptimized
      src={src}
      alt={alt}
      width={800}
      height={600}
      sizes="(min-width: 640px) 40vw, 100vw"
      // Next re-checks images that failed before the page's JavaScript
      // loaded, so this also catches a photo broken on first load.
      onError={() => setBroken(true)}
      className="block h-full w-full object-cover"
    />
  );
}
