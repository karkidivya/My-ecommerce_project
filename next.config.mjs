const isDev = process.env.NODE_ENV !== 'production';

// What the browser may load. Photos come from Cloudinary, Pexels and Unsplash;
// admin uploads go straight to Cloudinary. Inline scripts are needed by Next.js
// and the order-source snippet in layout.tsx; dev mode also needs eval.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://images.pexels.com https://images.unsplash.com",
  "font-src 'self' data:",
  `connect-src 'self' https://api.cloudinary.com${isDev ? ' ws: wss:' : ''}`,
  "media-src 'self' https://res.cloudinary.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  // Always use https for a year (only sent over https, so harmless in dev).
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' }, // no embedding the shop in other sites
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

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
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
