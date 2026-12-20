# Serin Charm (सेरिन चार्म) — clothing shop, Gaighat

A mobile-first clothing store for a small shop in Gaighat, Udayapur. Customers browse on their phones (mostly from Facebook, TikTok and Instagram). They order on the site or on WhatsApp/Viber, get same-day delivery from the owner, and can try clothes on before paying.

Same stack as `nepal-shop`: **Next.js 16 · React 19 · Tailwind 3 · Drizzle + Neon Postgres · jose (admin auth) · Cloudinary images · zustand (bag) · Cloudflare Workers via OpenNext.**

## Features

**Shop**
- Home page, New Arrivals, Shop All with category filters, and one page per product.
- Products are flagged "New" automatically for the first 21 days. You can change the number of days, or pin a product as new.
- Sizes and colours, each with its own stock count. Sold-out options are greyed out, and "Only 2 left" appears when stock is low.
- Size chart in cm on each product.
- Order buttons for **WhatsApp** (message pre-filled with product, size, colour and link) and **Viber** (copies the message to the clipboard, then opens the chat).
- Bag and checkout on one page: name, phone, delivery area, address, notes, and a **Try at home** option.
- Payment: cash on delivery, or eSewa/Khalti QR at the door. The customer's order page shows the QR code.
- Exchange/return and try-at-home policies appear on every product page and on `/help`.
- Shop phone and location in the header on every page. Bilingual English/Nepali labels.
- Remembers where a visitor came from (Facebook, TikTok, Instagram or Google) and attaches it to their order.

**Admin** (`/admin`, works on a phone)
- Dashboard: new orders, orders to deliver, today's sales, low stock.
- Orders: confirm, mark delivered, cancel, or mark returned. Partial returns too (for example, the customer kept 1 of 3 try-at-home items). Stock goes back automatically.
- Add an order by hand when it came by WhatsApp, Viber, phone or walk-in, so stock and analytics stay correct.
- Products: upload photos from your phone (resized before upload), set up sizes × colours with stock, size chart, Nepali name.
- Stock page: update every count in one place.
- Delivery areas: fee, delivery time, and status (*Taking orders / Coming soon / Hidden*). Gaighat is active. Triyuga, Katari and Beltar are seeded as *Coming soon*.
- Analytics: orders per product, where customers found you, how orders came in, return rate (pieces and whole orders), try-at-home return rate, WhatsApp/Viber button taps.
- Settings: contact numbers, address, map link, QR codes, policy text, and rules, all editable without redeploying.

**Speed on slow mobile data**
- Mostly server-rendered. Only the variant picker, bag and checkout run JavaScript.
- Images load from Cloudinary as WebP/AVIF at the right width, so a 4 MB phone photo arrives at roughly 40 KB. Images are lazy-loaded.
- Body text uses the phone's own font. Only the headings load a web font (Cormorant Garamond).
- About 7 KB of CSS (gzipped).

## Setup

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL, ADMIN_PASSWORD, JWT_SECRET
npm run db:migrate          # creates tables (or: npm run db:push)
npm run db:seed             # categories, delivery areas, 3 sample products
npm run dev                 # http://localhost:3008  ·  admin: /admin
```

Then go to **/admin/settings** and enter your real phone, WhatsApp and Viber numbers, the Google Maps link, and your eSewa/Khalti QR images. The dashboard shows a warning until you do.

### Demo catalog (design preview only)
```bash
npm run db:seed:demo     # 13 demo products with Pexels stock photos (slugs start with demo-)
npm run db:demo:remove   # delete them all, before sharing the shop link anywhere
npm run demo:preview     # preview/pahiran-demo.html: clickable, works offline, no database
```
The photos aren't the shop's real stock, so remove them before posting the link on social media. The admin dashboard shows a red warning while any are live.

### Cloudinary (photo uploads)
1. Create a free account at cloudinary.com.
2. Go to *Settings → Upload → Add upload preset* and set **Signing mode: Unsigned**.
3. Set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` and `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.

### Run without Neon (local Postgres)
Production uses Neon's HTTP driver. To develop against a plain Postgres instead, run Neon's HTTP proxy in front of it:
```bash
docker run -d --rm -p 4444:4444 \
  -e PG_CONNECTION_STRING=postgres://USER:PASS@host.docker.internal:5432/pahiran \
  ghcr.io/timowilhelm/local-neon-http-proxy:main
# .env
DATABASE_URL=postgres://USER:PASS@db.localtest.me:5432/pahiran
```

## Deploy (Cloudflare Workers)

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put JWT_SECRET
npx wrangler secret put ADMIN_PASSWORD
npm run cf:deploy
```
Set `NEXT_PUBLIC_APP_URL` and the Cloudinary values in `wrangler.jsonc → vars`. `NEXT_PUBLIC_*` values are baked in at build time.

`npm run cf:deploy` (`scripts/cf-deploy.sh`) deploys **the last commit**, built in a clean copy of the repo. Don't run `opennextjs-cloudflare build && wrangler deploy` straight from your working folder: OpenNext copies `.env` into the uploaded worker, which would ship your local passwords. The script refuses to deploy if any secret ends up in the build.

Live site: https://serin-charm.sagar-studio.workers.dev (database: Neon, Singapore).

## Tracking where orders come from
Links shared from Facebook, Instagram and TikTok are usually detected automatically. To be certain, add a tag to links you post:

| Where you post | Link |
|---|---|
| Facebook | `https://your-domain/new?src=fb` |
| TikTok bio | `https://your-domain/?src=tt` |
| Instagram bio | `https://your-domain/?src=ig` |

Customers can also choose a source at checkout ("How did you find us?").

## Money and stock rules
- Prices are stored in paisa (Rs × 100).
- Stock is **reserved when an order is placed**. It goes back automatically when an order is cancelled or returned, or when you record a partial return.
- The Stock page applies the difference you typed. If an order arrives while the page is open, it won't be overwritten.
