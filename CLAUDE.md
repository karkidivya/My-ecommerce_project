# Serin Charm (सेरिन चार्म)

A mobile-first, premium-looking clothing shop for a small local business in
**Gaighat, Udayapur, Nepal**. README.md covers setup and deployment, so read it too.

## The business

- Sells locally only. It delivers to Gaighat now and plans to add Triyuga, Katari and Beltar later. The owner delivers in person, the same day.
- Low budget and small stock. New designs arrive every 2–3 weeks, so the New Arrivals section matters.
- Customers come from Facebook, TikTok and Instagram, almost always on a phone and often on slow mobile data.
- Payment is cash on delivery, or an eSewa/Khalti QR shown at the door. **There is no payment gateway, and none should be added.**
- Customers can order by WhatsApp or Viber, by "Try at home", or through a short checkout form.
- The site is in English, with optional Nepali text next to it.

## Stack

It uses the same stack as the sibling project `../nepal-shop`:
- Next.js 16 (App Router), React 19 and TypeScript.
- Tailwind 3 for styling.
- Drizzle ORM with the Neon HTTP driver.
- zod for validation, zustand for the bag, and jose JWT for the admin cookie.
- Cloudinary for images.
- Deployed to Cloudflare Workers through `@opennextjs/cloudflare`.

## Rules to keep

- **Money is stored in paisa** (NPR × 100). Use `formatPrice`, `toPaisa` and `fromPaisa` from `src/lib/utils.ts`.
- **Keep JavaScript minimal.** Pages are server components, and only `product-buy`, the bag, checkout, the hero photo carousel (`hero-carousel.tsx`, swipe + auto-advance), the home page clothes rack (`category-rack.tsx` + `rack-rail.tsx`, same flick/swing as the virtual shop in plain CSS; colour themes in `src/lib/rack-theme.ts`, default picked in `/admin/homepage`, visitors can switch it, kept in `localStorage.ph_rack`), the welcome pop-up (`site-popup.tsx` + `popup-card.tsx`) and the admin editors are client components. Use plain `<img>` with the `cld()`/`cldSrcSet()` helpers in `src/lib/image.ts`, not next/image (`images.unoptimized` is set).
- Client components must not import anything that pulls in the database. Order labels live in `src/lib/order-labels.ts` for this reason.
- Stock changes are **conditional SQL updates**, such as `WHERE stock >= qty` and `GREATEST(stock + delta, 0)`.
  - Order status changes follow the `ALLOWED_FROM` map in `src/lib/orders.ts`, so a double tap can't restock twice.
  - Partial returns use `order_items.returned_qty`.
- Data pages use `export const dynamic = 'force-dynamic'`. The database client is a lazy Proxy, so `next build` runs without `DATABASE_URL`.
- Read client-only state with the `useHydrated()` hook from `src/lib/cart/store.ts`. Don't use setState inside effects, because the lint rules reject it.
- ESLint uses the native flat config from eslint-config-next 16. FlatCompat crashes, so don't switch back to it.
- Order source tracking:
  - An inline script in `src/app/layout.tsx` sets `localStorage.ph_src`.
  - Taps on the WhatsApp/Viber buttons are sent with `sendBeacon` to `/api/track`.
  - Shared links should carry `?src=fb`, `?src=tt` or `?src=ig`.

## Checks before committing

```
npx tsc --noEmit && npx eslint . && npx next build
```

## Status (2026-12-16)

- **Done:**
  - The whole first version is built and committed (`e0629bc`): storefront, checkout, order receipt, and the admin pages (orders, add order, products, stock, categories, delivery areas, settings, analytics).
  - Typecheck, lint and production build all pass.
- **Not yet tested against a real database.** Ordering, stock reservation, returns, admin saving and the analytics queries have never run against Postgres. Test them once `DATABASE_URL` is set.
- **Placeholders to replace before launch:**
  - The contact numbers in settings are dummies (`9800000000`). The admin dashboard shows a warning until they are changed.
  - The seeded delivery fees are guesses: Gaighat free, Triyuga Rs 100, Katari Rs 150, Beltar Rs 150.
- **Not set up yet:** no `.env` file, no database migration run, and no Cloudinary upload preset.

## Demo catalog (built 2026-12-17)

- Data is in `src/lib/demo-catalog.ts`: 33 products with Pexels/Unsplash photos, sizes, colours, stock and size charts in cm.
- `npm run db:seed:demo` adds them and `npm run db:demo:remove` deletes them. The seed script is `src/lib/db/seed-demo.ts`; it also deletes the three old photo-less starter products.
- While any `demo-` products exist, the admin dashboard shows a red warning.
- `npm run demo:preview` builds `preview/pahiran-demo.html` (gitignored) with the photos embedded.
- The preview is also a private claude.ai artifact: https://claude.ai/artifact/Q45ePDBDj5WWUkZDZcZjCZ
- `cld()` now also resizes `images.pexels.com` and `images.unsplash.com` URLs.
- The dev server runs on port 3008.

## Live site (2026-12-20)

- https://serin-charm.serincharm.workers.dev — Cloudflare Worker `serin-charm`, Neon project `crimson-resonance-04980843` (Singapore).
- Local `.env` still points at the local Postgres; the Neon URL lives only in the Cloudflare secret `DATABASE_URL`.
- **Deploy only with `npm run cf:deploy`** (`scripts/cf-deploy.sh`): it builds the last commit in a clean worktree, because OpenNext bundles `.env` into the worker.
- Brand logo (owner's artwork, 2026-12-20): `public/brand/mark-*.webp` (round emblem, transparent) and `logo-*.webp` (full logo on cream, 3:2), used through `LogoMark`/`Logo`/`LogoFull` in `src/components/shop/logo.tsx`. `src/app/icon.png`, `apple-icon.png` and `opengraph-image.jpg` (the share picture for links) come from the same files. Logo brown is Tailwind `brand` (#532914).
- Welcome pop-up: `/admin/popup` edits `settings.data.popup` (always read through `normalizePopup()` in `src/lib/popup.ts`, which also holds the 6 templates). Saving bumps `popup.version`, so "once per visitor" pop-ups show again after an edit. `/?popup=show` forces it open; views/taps are `popup_view`/`popup_click` events.
- Security: `next.config.mjs` sends CSP + HSTS + frame/sniff/referrer/permissions headers on every path. A new image host or API origin must be added to the CSP there. Admin login locks a connection out after 5 wrong passwords in 15 min (`src/lib/login-guard.ts`, stored as `login_fail` events with a salted IP hash). The Sales report counts only `whatsapp_click`/`viber_click` events.
- Admin extras: `/admin/customers` (customers grouped by phone from orders, no own table; VIP = 3+ delivered or Rs 10,000+ kept), sales dashboard on `/admin`, `/admin/homepage` (section order/visibility and all home-page text, stored in `settings.data`).

## Original brief: demo catalog with pictures

The owner wants to see the shop filled with clothes before taking real photos.
1. Write a demo seed script, `npm run db:seed:demo`, with about 12 products (kurtas, shirts, sarees, jackets, winter wear) in the existing categories. Give them sizes, colours, stock and size charts in cm.
   - Use photos from Unsplash or Pexels (free commercial licence), as direct image URLs.
   - Mark the demo products clearly (for example a `demo-` slug prefix) and add a one-step way to remove them all.
   - **These are for previewing the design only.** They must be removed before the shop link is shared on social media, because customers expect to receive exactly what the photo shows.
2. Build a static, clickable preview page with the same demo products, which the owner can open on a phone without setting up a database.
3. Later: help the owner set up Neon, Cloudinary and Cloudflare, and replace the demo products with their own phone photos. Use 4:5 portrait photos taken in daylight against a plain wall.
