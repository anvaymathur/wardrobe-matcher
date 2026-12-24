import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  // Pin the workspace root: a stray lockfile in a parent folder makes Next guess wrong.
  turbopack: { root: path.dirname(fileURLToPath(import.meta.url)) },
  // Styles come inside the page, saving first visits a trip to the server.
  experimental: { inlineCss: true },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
    // Vercel's free plan has a monthly allowance of resized images, so offer few
    // sizes and keep each one for a month. (Uploaded photos never change.)
    imageSizes: [96, 192, 384],
    deviceSizes: [640, 1080],
    qualities: [75],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
};

export default nextConfig;
