/**
 * Builds preview/pahiran-demo.html: one self-contained, clickable page of the
 * shop filled with the demo catalog (src/lib/demo-catalog.ts). Open it on a
 * phone with no database or server: photos are embedded, the bag works,
 * and the checkout shows what would happen without sending anything.
 *
 *   npm run demo:preview
 *
 * The CSS is compiled from the project's own Tailwind config and globals.css,
 * so colours, type and spacing match the real shop.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ArrowRight, Check, ChevronDown, Clock, MapPin, Phone, RefreshCw, Ruler, Shirt, ShoppingBag, Truck, Wallet,
} from 'lucide-react';
import twConfig from '../tailwind.config';
import { DEMO_PRODUCTS, photoSource, photoUrl, type DemoProduct, type PhotoId } from '../src/lib/demo-catalog';
import { DEFAULT_SETTINGS as s, policyLines } from '../src/lib/settings';
import { formatPrice } from '../src/lib/utils';
import { WhatsAppIcon, ViberIcon } from '../src/components/shop/chat-icons';

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'preview', 'pahiran-demo.html');

// Same categories as src/lib/db/seed.ts.
const CATEGORIES = [
  { name: 'Women', nameNe: 'महिला', slug: 'women' },
  { name: 'Men', nameNe: 'पुरुष', slug: 'men' },
  { name: 'Kurta & Ethnic', nameNe: 'कुर्ता', slug: 'kurta-ethnic' },
  { name: 'Winter', nameNe: 'जाडो', slug: 'winter' },
];

const ZONES = [
  { name: 'Gaighat Bazaar', fee: 0, active: true },
  { name: 'Triyuga (outside bazaar)', fee: 10000, active: false },
  { name: 'Katari', fee: 15000, active: false },
  { name: 'Beltar', fee: 15000, active: false },
];

// ─── Derived product data (mirrors src/lib/catalog.ts) ──────────────────────

const stockOf = (p: DemoProduct) => p.variants.reduce((n, v) => n + v[3], 0);
const isNew = (p: DemoProduct) => p.daysAgo < s.newArrivalDays;
const soldOutLast = (a: DemoProduct, b: DemoProduct) => Number(stockOf(a) <= 0) - Number(stockOf(b) <= 0);
const catOf = (p: DemoProduct) => CATEGORIES.find((c) => c.slug === p.category)!;

const byNewest = [...DEMO_PRODUCTS].sort((a, b) => a.daysAgo - b.daysAgo);
const fresh = byNewest.filter(isNew).sort(soldOutLast);
const newIn = (fresh.length >= 2 ? fresh : byNewest.sort(soldOutLast)).slice(0, 8);
const all = [...DEMO_PRODUCTS].sort(soldOutLast);

// ─── Photos: fetched once, embedded as WebP data URIs ───────────────────────

async function photo(id: PhotoId): Promise<string> {
  const url =
    typeof id === 'number'
      ? `${photoUrl(id)}?auto=compress&cs=tinysrgb&w=480&h=640&fit=crop`
      : `${photoUrl(id)}?w=480&h=640&fit=crop&fm=webp&q=70`;
  const res = await fetch(url, { headers: { Accept: 'image/webp,image/*' } });
  if (!res.ok) throw new Error(`Photo ${id}: HTTP ${res.status}`);
  const type = res.headers.get('content-type') ?? 'image/jpeg';
  return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
}

// ─── Small pieces ───────────────────────────────────────────────────────────

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

function Ne({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span lang="ne" className={`font-sans font-normal text-muted-foreground ${className}`}>
      {children}
    </span>
  );
}

/** Image filled in by the client script from the embedded photo table. */
function Photo({ id, alt, className = '', eager }: { id: PhotoId; alt: string; className?: string; eager?: boolean }) {
  return (
    <img
      src={BLANK}
      data-ph={id}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

function Card({ p }: { p: DemoProduct }) {
  const stock = stockOf(p);
  const soldOut = stock <= 0;
  const fewLeft = stock > 0 && stock <= 3;
  const colors = [...new Map(p.variants.filter((v) => v[1]).map((v) => [v[1], v[2]]))];
  const sizes = [...new Set(p.variants.filter((v) => v[0] && v[3] > 0).map((v) => v[0]))];
  return (
    <a href={`#p-${p.slug}`} className="group block" data-cat={p.category}>
      <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
        <Photo
          id={p.photos[0].id}
          alt={p.name}
          className={soldOut ? 'opacity-60 grayscale-[30%]' : 'transition-transform duration-500 group-hover:scale-[1.03]'}
        />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {soldOut ? (
            <span className="bg-background/95 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider">Sold out</span>
          ) : isNew(p) ? (
            <span className="bg-foreground px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-background">New</span>
          ) : null}
          {fewLeft && (
            <span className="bg-accent px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent-foreground">
              Few left
            </span>
          )}
        </div>
      </div>
      <div className="pb-1 pt-2.5">
        <h3 className="line-clamp-2 font-sans text-[13px] font-normal leading-snug">{p.name}</h3>
        <p lang="ne" className="line-clamp-1 text-[12px] text-muted-foreground">{p.nameNe}</p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-sm font-medium">{formatPrice(p.price)}</span>
          {p.compareAtPrice && p.compareAtPrice > p.price && (
            <span className="text-xs text-muted-foreground line-through">{formatPrice(p.compareAtPrice)}</span>
          )}
        </div>
        {(colors.length > 1 || sizes.length > 0) && (
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
            {colors.length > 1 && (
              <span className="flex -space-x-0.5">
                {colors.slice(0, 5).map(([name, hex]) => (
                  <span key={name} title={name} className="h-2.5 w-2.5 rounded-full border border-foreground/15" style={{ background: hex }} />
                ))}
              </span>
            )}
            {sizes.length > 0 && <span>{sizes.join(' · ')}</span>}
          </div>
        )}
      </div>
    </a>
  );
}

function Grid({ items }: { items: DemoProduct[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-4">
      {items.map((p) => (
        <Card key={p.slug} p={p} />
      ))}
    </div>
  );
}

function Policy({ text }: { text: string }) {
  return (
    <ul className="space-y-2">
      {policyLines(text).map((line) => (
        <li key={line} className="flex gap-2.5 text-sm leading-relaxed text-foreground/85">
          <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2} />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

function Panel({ id, title, ne, open, children }: { id?: string; title: string; ne?: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details id={id} open={open} className="group scroll-mt-40">
      <summary className="flex items-center justify-between py-4 text-sm font-medium">
        <span>
          {title} {ne && <Ne className="ml-1 text-xs">{ne}</Ne>}
        </span>
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────

function Header() {
  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <p className="bg-accent px-4 py-1.5 text-center text-[11px] text-accent-foreground">
        Design preview · stock photos, not real products · ordering is switched off
      </p>
      <p className="bg-foreground px-4 py-2 text-center text-[11px] tracking-wide text-background">{s.announcement}</p>
      <div className="flex items-center justify-between border-b px-4 py-1.5 text-[11px] text-muted-foreground sm:px-6">
        <span className="flex items-center gap-1.5 font-medium text-foreground">
          <Phone className="h-3 w-3" />
          {s.phone}
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin className="h-3 w-3" />
          {s.address.split(',').slice(-2).join(',').trim()}
        </span>
      </div>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#home" className="font-serif text-[26px] font-semibold uppercase leading-none tracking-[0.18em]">
          {s.shopName}
        </a>
        <a href="#bag" className="relative -mr-2 p-2" aria-label="Bag">
          <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
          <span
            id="bag-count"
            hidden
            className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-medium text-accent-foreground"
          />
        </a>
      </div>
      <nav className="border-b">
        <ul className="no-scrollbar mx-auto flex max-w-6xl gap-6 overflow-x-auto whitespace-nowrap px-4 text-[12px] uppercase tracking-[0.14em] sm:px-6">
          <li><a href="#new" className="block py-2.5 text-accent">New In</a></li>
          <li><a href="#shop" className="block py-2.5">Shop All</a></li>
          {CATEGORIES.map((c) => (
            <li key={c.slug}><a href={`#shop-${c.slug}`} className="block py-2.5">{c.name}</a></li>
          ))}
          <li><a href="#help" className="block py-2.5 text-muted-foreground">Help</a></li>
        </ul>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-16 bg-foreground text-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="font-serif text-2xl font-semibold uppercase tracking-[0.18em]">{s.shopName}</p>
          <p className="mt-3 text-sm leading-relaxed text-background/70">{s.tagline}</p>
        </div>
        <div className="space-y-3 text-sm">
          <p className="eyebrow !text-background/50">Visit or call</p>
          <p className="flex gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {s.address}
              <span lang="ne" className="block text-background/60">{s.addressNe}</span>
            </span>
          </p>
          <p className="flex items-center gap-2.5"><Phone className="h-4 w-4" /> {s.phone}</p>
          <p className="flex items-center gap-2.5 text-background/70"><Clock className="h-4 w-4" /> {s.hours}</p>
          <div className="flex gap-2 pt-1">
            <button type="button" data-chat="WhatsApp" className="inline-flex items-center gap-1.5 rounded-sm bg-background/10 px-3 py-2 text-xs">
              <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </button>
            <button type="button" data-chat="Viber" className="inline-flex items-center gap-1.5 rounded-sm bg-background/10 px-3 py-2 text-xs">
              <ViberIcon className="h-4 w-4" /> Viber
            </button>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <p className="eyebrow !text-background/50">Shop</p>
          <a href="#new" className="block">New arrivals</a>
          <a href="#shop" className="block">All clothing</a>
          <a href="#help" className="block">Delivery, try at home &amp; exchange</a>
        </div>
      </div>
      <p className="border-t border-background/10 px-5 py-4 text-center text-[11px] text-background/50">
        © {new Date().getFullYear()} {s.shopName} · Gaighat, Udayapur, Nepal
      </p>
      <p className="px-5 pb-6 text-center text-[11px] text-background/40">
        Demo photos from Pexels and Unsplash, used under their free licences. They show what the shop will look like, not what it sells.
      </p>
    </footer>
  );
}

// ─── Views ──────────────────────────────────────────────────────────────────

function Home() {
  return (
    <section data-view="home" hidden>
      <div className="mx-auto max-w-6xl px-5 pb-12 pt-12 sm:px-6 sm:pt-20">
        <div className="max-w-xl">
          <p className="eyebrow">Gaighat · Udayapur</p>
          <h1 className="mt-3 text-balance text-[44px] leading-[1.02] sm:text-6xl">
            Dressed well,
            <br />
            <em className="font-medium">delivered today.</em>
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">{s.tagline}</p>
          <p lang="ne" className="mt-1 text-sm text-muted-foreground">{s.taglineNe}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#new" className="inline-flex h-12 items-center gap-2 bg-foreground px-7 text-sm font-medium tracking-wide text-background">
              Shop New In <ArrowRight className="h-4 w-4" />
            </a>
            <button type="button" data-chat="WhatsApp" className="inline-flex h-12 items-center gap-2 border border-foreground px-6 text-sm font-medium">
              <WhatsAppIcon className="h-4 w-4" /> Ask on WhatsApp
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden border-y bg-border sm:grid-cols-4">
        {[
          [Truck, 'Same-day delivery', 'सोही दिन डेलिभरी'],
          [Shirt, 'Try at home', 'घरमै लगाएर हेर्नुहोस्'],
          [RefreshCw, 'Easy exchange', 'सजिलो साटफेर'],
          [Wallet, 'Pay on delivery', 'डेलिभरीमा भुक्तानी'],
        ].map(([Icon, en, ne]) => {
          const I = Icon as typeof Truck;
          return (
            <div key={en as string} className="flex items-center gap-3 bg-background px-4 py-3.5">
              <I className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.4} />
              <div className="leading-tight">
                <p className="text-[13px] font-medium">{en as string}</p>
                <p lang="ne" className="text-[11px] text-muted-foreground">{ne as string}</p>
              </div>
            </div>
          );
        })}
      </div>

      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="eyebrow">Just landed</p>
            <h2 className="mt-1 text-3xl">
              New Arrivals <Ne className="text-base">नयाँ आगमन</Ne>
            </h2>
          </div>
          <a href="#new" className="flex items-center gap-1 text-xs uppercase tracking-[0.14em]">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
        <Grid items={newIn} />
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <p className="eyebrow">Browse</p>
        <h2 className="mt-1 text-3xl">Shop by category</h2>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <a key={c.slug} href={`#shop-${c.slug}`} className="flex items-center justify-between border bg-card px-4 py-4 transition-colors hover:border-foreground">
              <span>
                <span className="block font-serif text-xl leading-tight">{c.name}</span>
                <Ne className="text-xs">{c.nameNe}</Ne>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </a>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <p className="eyebrow">Simple &amp; personal</p>
        <h2 className="mt-1 text-3xl">How ordering works</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {[
            ['Choose', 'Pick your size and colour, then order here or on WhatsApp / Viber.', 'मन परेको लुगा छान्नुहोस्'],
            ['We deliver today', 'The owner brings it to your door — same day in Gaighat.', 'आजै घरमा डेलिभरी'],
            ['Try, then pay', 'Try it on at home. Pay cash or eSewa / Khalti QR for what you keep.', 'लगाएर हेर्नुहोस्, अनि तिर्नुहोस्'],
          ].map(([t, d, ne], i) => (
            <li key={t} className="flex gap-4">
              <span className="font-serif text-4xl leading-none text-accent">{i + 1}</span>
              <div>
                <p className="font-medium">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
                <Ne className="text-xs">{ne}</Ne>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="grid gap-6 border bg-card p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <p className="eyebrow">Find us</p>
            <h2 className="mt-1 text-3xl">Visit the shop</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <p className="flex gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>
                  {s.address}
                  <Ne className="block">{s.addressNe}</Ne>
                </span>
              </p>
              <p className="flex gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {s.hours}
              </p>
            </div>
          </div>
          <div className="flex flex-col justify-end gap-2">
            <button type="button" data-chat="Phone" className="flex h-12 items-center justify-center gap-2 bg-foreground text-sm font-medium text-background">
              <Phone className="h-4 w-4" /> Call {s.phone}
            </button>
            <button type="button" data-chat="WhatsApp" className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
              <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
            </button>
            <a href={s.mapUrl} target="_blank" rel="noopener" className="flex h-12 items-center justify-center gap-2 border border-foreground text-sm font-medium">
              <MapPin className="h-4 w-4" /> Get directions
            </a>
          </div>
        </div>
      </section>
    </section>
  );
}

function NewView() {
  return (
    <section data-view="new" hidden className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <p className="eyebrow">Fresh this season</p>
      <h1 className="mt-1 text-4xl">
        New Arrivals <Ne className="text-lg">नयाँ आगमन</Ne>
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        New designs land every 2–3 weeks in small quantities. When a size is gone, it’s usually gone for good.
      </p>
      <div className="mt-8">
        <Grid items={fresh} />
      </div>
    </section>
  );
}

function ShopView() {
  const chip = 'shrink-0 border px-4 py-2 text-xs tracking-wide bg-card';
  return (
    <section data-view="shop" hidden className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <h1 className="text-4xl">
        <span id="shop-title">All clothing</span> <Ne className="text-lg"><span id="shop-title-ne" /></Ne>
      </h1>
      <p id="shop-count" className="mt-1 text-sm text-muted-foreground" />
      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <a href="#shop" data-chip="" className={chip}>All</a>
        {CATEGORIES.map((c) => (
          <a key={c.slug} href={`#shop-${c.slug}`} data-chip={c.slug} data-name={c.name} data-ne={c.nameNe} className={chip}>
            {c.name}
          </a>
        ))}
      </div>
      <div id="shop-grid" className="mt-6">
        <Grid items={all} />
      </div>
    </section>
  );
}

function ProductView({ p }: { p: DemoProduct }) {
  const cat = catOf(p);
  const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
  const colors = [...new Map(p.variants.filter((v) => v[1]).map((v) => [v[1], v[2]]))];
  const sizes = [...new Set(p.variants.map((v) => v[0]).filter(Boolean))];
  const soldOut = stockOf(p) <= 0;
  const related = all.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 4);
  const multi = p.photos.length > 1;

  return (
    <section data-view={`p-${p.slug}`} hidden className="mx-auto max-w-6xl pb-8 lg:px-6 lg:pt-8">
      <div className="lg:grid lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div>
          <div className="no-scrollbar flex snap-x snap-mandatory gap-1 overflow-x-auto lg:grid lg:grid-cols-2 lg:gap-2 lg:overflow-visible">
            {p.photos.map((ph, i) => (
              <div key={ph.id} className={`aspect-[3/4] shrink-0 snap-start bg-secondary ${multi ? 'w-[86%]' : 'w-full'} lg:w-auto ${i === 0 ? 'lg:col-span-2' : ''}`}>
                <Photo id={ph.id} alt={`${p.name}${i ? ` — photo ${i + 1}` : ''}`} eager={i === 0} />
              </div>
            ))}
          </div>
          {multi && (
            <p className="px-4 pt-2 text-[11px] text-muted-foreground lg:hidden">
              Swipe for {p.photos.length - 1} more photo{p.photos.length > 2 ? 's' : ''} →
            </p>
          )}
        </div>

        <div className="px-4 pt-5 lg:sticky lg:top-40 lg:self-start lg:px-0 lg:pt-0">
          <a href={`#shop-${cat.slug}`} className="eyebrow">{cat.name}</a>
          <h1 className="mt-1 text-[32px] leading-tight">{p.name}</h1>
          <Ne className="text-sm">{p.nameNe}</Ne>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-xl font-medium">{formatPrice(p.price)}</span>
            {off > 0 && (
              <>
                <span className="text-sm text-muted-foreground line-through">{formatPrice(p.compareAtPrice!)}</span>
                <span className="text-xs font-medium text-accent">{off}% off</span>
              </>
            )}
          </div>

          <div className="mt-6" data-buy={p.slug}>
            {soldOut ? (
              <div className="space-y-3">
                <p className="border border-dashed px-4 py-3 text-sm">
                  Sold out. Ask us — we may restock or have something similar.
                  <span lang="ne" className="block text-xs text-muted-foreground">स्टक सकियो</span>
                </p>
                <button type="button" data-chat="WhatsApp" className="flex h-12 w-full items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
                  <WhatsAppIcon className="h-5 w-5" /> Ask on WhatsApp
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {colors.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                      Colour: <span data-color-label className="normal-case tracking-normal text-foreground" />
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {colors.map(([name, hex]) => {
                        const st = p.variants.filter((v) => v[1] === name).reduce((n, v) => n + v[3], 0);
                        return (
                          <button
                            key={name}
                            type="button"
                            data-color={name}
                            title={name}
                            className={`flex items-center gap-2 border border-border px-3 py-2 text-xs aria-pressed:border-foreground ${st <= 0 ? 'line-through opacity-40' : ''}`}
                          >
                            <span className="h-4 w-4 rounded-full border border-foreground/15" style={{ background: hex }} />
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sizes.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                        Size <span data-size-label className="normal-case tracking-normal text-foreground" />
                      </p>
                      {p.sizeChart && (
                        <button type="button" data-chart className="flex items-center gap-1 text-xs underline underline-offset-4">
                          <Ruler className="h-3.5 w-3.5" /> Size chart (cm)
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          data-size={sz}
                          className="h-11 border bg-card text-sm aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background disabled:cursor-not-allowed disabled:text-muted-foreground disabled:line-through disabled:opacity-50"
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="min-h-5 text-sm" data-msg />

                <div className="space-y-2" data-cta>
                  <button type="button" data-add className="flex h-12 w-full items-center justify-center bg-foreground text-sm font-medium tracking-wide text-background">
                    Add to bag <span lang="ne" className="ml-2 text-xs opacity-70">कार्टमा राख्नुहोस्</span>
                  </button>
                  <a href="#bag" data-added hidden className="flex h-12 items-center justify-center gap-2 bg-foreground text-sm font-medium tracking-wide text-background">
                    <Check className="h-4 w-4" /> Added — View bag &amp; checkout
                  </a>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" data-chat="WhatsApp" className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
                      <WhatsAppIcon className="h-5 w-5" /> WhatsApp
                    </button>
                    <button type="button" data-chat="Viber" className="flex h-12 items-center justify-center gap-2 bg-viber text-sm font-medium text-white">
                      <ViberIcon className="h-5 w-5" /> Viber
                    </button>
                  </div>
                  <p className="text-center text-xs text-muted-foreground">Order directly on WhatsApp or Viber · ह्वाट्सएप / भाइबरमा अर्डर</p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-3 border bg-card p-4 text-sm">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.5} />
            <div>
              <p className="font-medium">Same day delivery in {ZONES.filter((z) => z.active).map((z) => z.name).join(', ')}</p>
              <p className="mt-0.5 text-muted-foreground">Free delivery · Cash, eSewa or Khalti at your door</p>
            </div>
          </div>

          <div className="mt-6 divide-y border-y">
            <Panel title="Details" open>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">{p.description}</p>
              <p className="mt-3 text-sm"><span className="text-muted-foreground">Fabric:</span> {p.fabric}</p>
            </Panel>
            {p.sizeChart && (
              <Panel id={`chart-${p.slug}`} title="Size chart (cm)" ne="साइज चार्ट">
                <div className="-mx-1 overflow-x-auto">
                  <table className="w-full text-center text-sm">
                    <thead>
                      <tr className="border-b">
                        {p.sizeChart.headers.map((h) => (
                          <th key={h} className="px-2 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {p.sizeChart.rows.map((r) => (
                        <tr key={r[0]} className="border-b last:border-0">
                          {r.map((c, j) => (
                            <td key={j} className={`px-2 py-2 ${j === 0 ? 'font-medium' : ''}`}>{c}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Garment measurements in centimetres. Between sizes? Message us your height and usual size.
                </p>
              </Panel>
            )}
            <Panel title="Try at home" ne="घरमै लगाएर हेर्नुहोस्">
              <Policy text={s.tryAtHomePolicy} />
            </Panel>
            <Panel title="Exchange & returns" ne="साटफेर र फिर्ता">
              <Policy text={s.exchangePolicy} />
            </Panel>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Demo photo:{' '}
            {p.photos.map((ph, i) => (
              <a key={ph.id} href={ph.credit} target="_blank" rel="noopener" className="underline underline-offset-2">
                {photoSource(ph.id)}{p.photos.length > 1 ? ` ${i + 1}` : ''}
              </a>
            )).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, ' · ', el] : [el]), [])}
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="px-4 pt-14 lg:px-0">
          <h2 className="mb-5 text-2xl">You may also like</h2>
          <Grid items={related} />
        </section>
      )}
      <div className="h-16 lg:hidden" />
    </section>
  );
}

function BagView() {
  const input = 'h-12 w-full border bg-card px-3 text-base outline-none focus:border-foreground';
  return (
    <section data-view="bag" hidden className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
      <h1 className="text-4xl">
        Your bag <Ne className="text-lg">झोला</Ne>
      </h1>
      <div id="bag-empty" className="py-16 text-center">
        <p className="text-muted-foreground">Your bag is empty.</p>
        <a href="#new" className="mt-4 inline-block border-b border-foreground pb-0.5 text-sm">See what’s new</a>
      </div>
      <div id="bag-full" hidden>
        <ul id="bag-list" className="mt-6 divide-y border-y" />
        <div className="mt-4 space-y-1 text-sm">
          <p className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span id="bag-subtotal" /></p>
          <p className="flex justify-between"><span className="text-muted-foreground">Delivery (Gaighat Bazaar)</span><span>Free</span></p>
          <p className="flex justify-between pt-2 text-base font-medium"><span>Total</span><span id="bag-total" /></p>
        </div>

        <form id="checkout" className="mt-8 space-y-4" noValidate>
          <h2 className="text-2xl">Delivery details</h2>
          <label className="block text-sm">
            Name <span lang="ne" className="text-xs text-muted-foreground">नाम</span>
            <input id="co-name" name="name" required autoComplete="name" className={`mt-1 ${input}`} />
          </label>
          <label className="block text-sm">
            Phone <span lang="ne" className="text-xs text-muted-foreground">फोन</span>
            <input id="co-phone" name="phone" required inputMode="tel" autoComplete="tel" placeholder="98XXXXXXXX" className={`mt-1 ${input}`} />
          </label>
          <label className="block text-sm">
            Delivery area
            <select id="co-zone" name="zone" className={`mt-1 ${input}`}>
              {ZONES.map((z) => (
                <option key={z.name} disabled={!z.active}>
                  {z.name}
                  {z.active ? ' · Free' : ` · ${formatPrice(z.fee)} · coming soon`}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Address / landmark <span lang="ne" className="text-xs text-muted-foreground">ठेगाना</span>
            <input id="co-address" name="address" required className={`mt-1 ${input}`} />
          </label>
          <label className="flex items-start gap-3 border bg-card p-4 text-sm">
            <input id="co-try" name="try" type="checkbox" className="mt-0.5 h-5 w-5 accent-[hsl(var(--accent))]" />
            <span>
              <span className="font-medium">Try at home</span> — we wait while you try, you pay only for what you keep.
              <Ne className="block text-xs">घरमै लगाएर हेर्नुहोस्</Ne>
            </span>
          </label>
          <p className="text-sm text-muted-foreground">Pay at your door: cash, or eSewa / Khalti QR.</p>
          <p id="co-error" className="text-sm text-destructive" />
          <button type="submit" className="flex h-12 w-full items-center justify-center bg-foreground text-sm font-medium tracking-wide text-background">
            Place order
          </button>
        </form>
        <div id="co-done" hidden className="mt-8 border bg-card p-5 text-sm leading-relaxed">
          <p className="font-medium">Preview only: no order was sent.</p>
          <p className="mt-1 text-muted-foreground">
            In the real shop this creates an order the owner sees in the admin, and the customer gets an order page with the
            eSewa / Khalti QR to pay at the door.
          </p>
        </div>
      </div>
    </section>
  );
}

function HelpView() {
  return (
    <section data-view="help" hidden className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
      <h1 className="text-4xl">Help</h1>
      <h2 className="mt-8 text-2xl">Delivery areas</h2>
      <ul className="mt-3 divide-y border-y text-sm">
        {ZONES.map((z) => (
          <li key={z.name} className="flex justify-between py-3">
            <span>{z.name}</span>
            <span className={z.active ? '' : 'text-muted-foreground'}>
              {z.active ? 'Free · same day' : 'Coming soon'}
            </span>
          </li>
        ))}
      </ul>
      <h2 className="mt-8 text-2xl">Try at home <Ne className="text-sm">घरमै लगाएर हेर्नुहोस्</Ne></h2>
      <div className="mt-3"><Policy text={s.tryAtHomePolicy} /></div>
      <h2 className="mt-8 text-2xl">Exchange &amp; returns <Ne className="text-sm">साटफेर र फिर्ता</Ne></h2>
      <div className="mt-3"><Policy text={s.exchangePolicy} /></div>
    </section>
  );
}

function Body() {
  return (
    <>
      <Header />
      <main className="min-h-[60vh]">
        <Home />
        <NewView />
        <ShopView />
        {DEMO_PRODUCTS.map((p) => (
          <ProductView key={p.slug} p={p} />
        ))}
        <BagView />
        <HelpView />
      </main>
      <Footer />
      <div
        id="sticky-bar"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 flex translate-y-full gap-2 border-t bg-background/95 px-3 pt-3 backdrop-blur transition-transform duration-200 lg:hidden"
      >
        <button type="button" data-chat="WhatsApp" className="grid h-12 w-12 shrink-0 place-items-center bg-whatsapp text-white" aria-label="Order on WhatsApp">
          <WhatsAppIcon className="h-5 w-5" />
        </button>
        <button type="button" id="sticky-add" className="flex h-12 flex-1 items-center justify-center gap-2 bg-foreground text-sm font-medium text-background" />
      </div>
      <div
        id="toast"
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-20 z-50 mx-auto max-w-sm bg-foreground px-4 py-3 text-center text-sm text-background opacity-0 transition-opacity"
      />
    </>
  );
}

// Puts typed checkout fields back if the hosted page reloads for a new version
// (claude.ai artifact runtime); does nothing anywhere else.
const RESTORE_FIELDS = `<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>`;

// ─── Build ──────────────────────────────────────────────────────────────────

async function main() {
  const ids = [...new Set(DEMO_PRODUCTS.flatMap((p) => p.photos.map((ph) => ph.id)))];
  const photos: Record<string, string> = {};
  for (const id of ids) {
    photos[String(id)] = await photo(id);
    process.stdout.write('.');
  }
  process.stdout.write('\n');

  const body = renderToStaticMarkup(<Body />);
  const client = await readFile(path.join(ROOT, 'scripts', 'demo-preview-client.js'), 'utf8');

  const globals = await readFile(path.join(ROOT, 'src', 'app', 'globals.css'), 'utf8');
  const { css } = await postcss([
    tailwindcss({ ...twConfig, content: [{ raw: body, extension: 'html' }, { raw: client, extension: 'js' }] }),
  ]).process(globals, { from: undefined });
  const minCss = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,])\s*/g, '$1');

  const data = {
    photos,
    products: Object.fromEntries(
      DEMO_PRODUCTS.map((p) => [p.slug, { name: p.name, price: p.price, photo: p.photos[0].id, variants: p.variants.map((v) => [v[0], v[1], v[3]]) }])
    ),
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f9f6f1">
<title>Serin Charm shop preview</title>
<meta name="claude:search" content="A clickable phone preview of a small clothing shop's website, filled with demo kurtas, sarees, shirts, jackets and sweaters. Browse new arrivals and categories, open a product, pick a size and colour, add it to the bag and try the checkout; nothing is ordered. Quiet ivory and near-black design with an oxblood accent, like a boutique e-commerce storefront.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap">
<style>:root{--font-serif:'Cormorant Garamond'}${minCss}[hidden]{display:none!important}</style>
</head>
<body class="font-sans">
${body}
<script id="demo-data" type="application/json">${json}</script>
<script>${client}</script>
${RESTORE_FIELDS}
</body>
</html>
`;

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, html);
  console.log(`✓ ${path.relative(ROOT, OUT)} · ${DEMO_PRODUCTS.length} products · ${(html.length / 1024).toFixed(0)} KB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
