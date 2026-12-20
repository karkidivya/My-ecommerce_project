import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond } from 'next/font/google';
import './globals.css';

// One display font for headings only. Body text uses the phone's system
// font, so nothing extra downloads on slow mobile data.
const serif = Cormorant_Garamond({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  weight: ['500', '600'],
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3008';
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Serin Charm';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: `${APP_NAME} — Clothing in Gaighat, Udayapur · Same-day delivery`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    'Curated clothing in Gaighat, Udayapur. New designs every few weeks, same-day home delivery, try at home before you pay, cash on delivery.',
  keywords: ['clothes Gaighat', 'clothing Udayapur', 'kurta Gaighat', 'online shopping Udayapur', 'Triyuga'],
};

export const viewport: Viewport = {
  themeColor: '#f9f6f1',
  width: 'device-width',
  initialScale: 1,
};

// Remembers where a visitor came from (Facebook, TikTok, Instagram…) so the
// order can be attributed. Inline + tiny: no extra request, no hydration.
const SOURCE_SCRIPT = `(function(){try{var p=new URLSearchParams(location.search),u=(p.get('utm_source')||p.get('src')||'').toLowerCase(),a=navigator.userAgent,r=document.referrer,s='';
if(/^(fb|facebook)/.test(u))s='facebook';else if(/^(ig|insta)/.test(u))s='instagram';else if(/^(tt|tiktok)/.test(u))s='tiktok';
else if(/Instagram/.test(a))s='instagram';else if(/FBAN|FBAV|FB_IAB/.test(a))s='facebook';else if(/musical_ly|TikTok|Bytedance|trill_/i.test(a))s='tiktok';
else if(p.get('ttclid'))s='tiktok';else if(p.get('fbclid'))s='facebook';
else if(/instagram\\./.test(r))s='instagram';else if(/facebook\\.|\\/\\/(l|m)\\.fb\\./.test(r))s='facebook';else if(/tiktok\\./.test(r))s='tiktok';else if(/google\\./.test(r))s='google';
if(s)localStorage.setItem('ph_src',s);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SOURCE_SCRIPT }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
