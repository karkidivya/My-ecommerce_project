/** @type {import('next').NextConfig} */
const nextConfig = {
  // Images are served straight from Cloudinary with f_auto/q_auto/width
  // transforms (see src/lib/image.ts), so Next's optimizer isn't needed —
  // this keeps the Cloudflare Worker small and avoids a second image hop.
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
