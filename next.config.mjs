/** @type {import('next').NextConfig} */
const nextConfig = {
  // Images are served straight from Cloudinary with f_auto/q_auto/width
  // transforms (see src/lib/image.ts), so Next's optimizer isn't needed —
  // this keeps the Cloudflare Worker small and avoids a second image hop.
  images: { unoptimized: true },
  poweredByHeader: false,
  // Lets `npm run dev` be opened from a phone on the same Wi-Fi
  // (http://<this computer's IP>:3008). Dev only; no effect on the live site.
  allowedDevOrigins: ['192.168.*.*'],
};

export default nextConfig;
