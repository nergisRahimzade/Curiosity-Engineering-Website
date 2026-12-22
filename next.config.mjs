/** @type {import('next').NextConfig} */
const nextConfig = {
  // W3D3-BE: Azure credentials use native Node tools; do not bundle their OS lookups.
  serverExternalPackages: ["@azure/identity", "@azure/storage-blob"],
  images: {
    // W3D3-BE: Photos are served through app routes from private Blob Storage.
    // No remote image hosts are needed.
    remotePatterns: [],
  },
  experimental: {
    agentFeedback: true,
  },
  // W5D5-BE: security headers on every page and API response.
  // - X-Frame-Options: no other site can show ours in a frame
  //   (stops "clickjacking", tricking someone into clicking our buttons).
  // - nosniff: browsers use the Content-Type we send, never guess.
  // - Referrer-Policy: other sites see only our domain, not full page addresses.
  // - Permissions-Policy: the site never asks for the camera, microphone or location.
  // No Content-Security-Policy here on purpose: a header set here replaces the one a
  // route sends, and the photo and receipt routes send "sandbox" (tested). A full
  // site-wide CSP also needs nonces for Next.js's inline scripts: a bigger change.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
