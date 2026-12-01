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
