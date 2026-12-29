import Link from 'next/link';
import { ArrowRight, Clock, MapPin, Phone } from 'lucide-react';
import { getSettings, homeSectionOrder, splitLines, telLink, whatsappLink, type HomeSectionKey, type ShopSettings } from '@/lib/settings';
import { getCategories, listCategoryRacks, listProducts, type CardProduct, type CategoryRackData } from '@/lib/catalog';
import { cld } from '@/lib/image';
import { ProductGrid } from '@/components/shop/product-card';
import { CategoryRack } from '@/components/shop/category-rack';
import { HeroCarousel } from '@/components/shop/hero-carousel';
import { WhatsAppIcon } from '@/components/shop/chat-icons';
import { TrustStrip } from '@/components/shop/trust-strip';
import { Ne } from '@/components/shop/ne';

export const dynamic = 'force-dynamic';

type Categories = Awaited<ReturnType<typeof getCategories>>;
type Products = Awaited<ReturnType<typeof listProducts>>;

/** Sections, their order and their text are edited in Admin → Home page. */
export default async function HomePage() {
  const s = await getSettings();
  const order = homeSectionOrder(s.homeSections);
  const wants = (k: HomeSectionKey) => order.includes(k);

  const [fresh, categories] = await Promise.all([
    wants('new') ? listProducts({ newOnly: true, newArrivalDays: s.newArrivalDays, limit: 8 }) : Promise.resolve([] as Products),
    wants('categories') ? getCategories() : Promise.resolve([] as Categories),
  ]);
  const racks = categories.length > 0 ? await listCategoryRacks(categories, s.newArrivalDays) : [];
  // Between drops, show the latest pieces instead of an empty section.
  const newIn =
    !wants('new') || fresh.length >= 2 ? fresh : await listProducts({ newArrivalDays: s.newArrivalDays, limit: 8 });
  // Photos beside the hero text (only when there is no full-width hero photo).
  const heroPicks =
    wants('hero') && !s.heroImage
      ? newIn.length >= 3
        ? newIn
        : await listProducts({ newArrivalDays: s.newArrivalDays, limit: 8 })
      : [];

  const heroFirst = order[0] === 'hero';
  const render: Record<HomeSectionKey, () => React.ReactNode> = {
    hero: () => <Hero s={s} picks={heroPicks} />,
    trust: () => <TrustStrip items={s.trustItems} />,
    virtual: () => <VirtualBanner s={s} />,
    new: () => <NewArrivals s={s} products={newIn} priority={heroFirst && s.heroImage ? 0 : 2} />,
    categories: () => <ShopByCategory s={s} categories={categories} racks={racks} first={order[0] === 'categories'} />,
    how: () => <HowItWorks s={s} />,
    visit: () => <Visit s={s} />,
  };

  return (
    <>
      {order.map((k) => (
        <div key={k}>{render[k]()}</div>
      ))}
    </>
  );
}

function SectionHead({ eyebrow, title, ne, action }: { eyebrow: string; title: string; ne?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="mt-1 text-3xl">
          {title} {ne && <Ne className="block text-base sm:inline">{ne}</Ne>}
        </h2>
      </div>
      {action}
    </div>
  );
}

function Hero({ s, picks }: { s: ShopSettings; picks: CardProduct[] }) {
  return (
    <section className="relative overflow-hidden">
      {s.heroImage ? (
        <div className="relative h-[68vh] max-h-[620px] min-h-[420px]">
          <img
            src={cld(s.heroImage, 900)}
            srcSet={`${cld(s.heroImage, 600)} 600w, ${cld(s.heroImage, 900)} 900w, ${cld(s.heroImage, 1600)} 1600w`}
            sizes="100vw"
            alt=""
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 pb-10 text-white sm:px-6">
            <HeroText s={s} light />
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-10 sm:px-6 sm:pt-14 md:grid md:grid-cols-[1fr_auto] md:items-center md:gap-10 md:pb-16">
          <HeroText s={s} />
          <HeroCarousel products={picks} />
        </div>
      )}
    </section>
  );
}

function HeroText({ s, light }: { s: ShopSettings; light?: boolean }) {
  return (
    <div className="max-w-xl">
      {s.heroEyebrow && <p className={light ? 'eyebrow !text-white/80' : 'eyebrow'}>{s.heroEyebrow}</p>}
      <h1 className="mt-3 text-balance text-[44px] leading-[1.02] sm:text-6xl">
        {s.heroTitle}
        {s.heroTitleItalic && (
          <>
            <br />
            <em className="font-medium">{s.heroTitleItalic}</em>
          </>
        )}
      </h1>
      {s.tagline && (
        <p className={`mt-4 max-w-md text-[15px] leading-relaxed ${light ? 'text-white/85' : 'text-muted-foreground'}`}>
          {s.tagline}
        </p>
      )}
      {s.taglineNe && (
        <p lang="ne" className={`mt-1 text-sm ${light ? 'text-white/75' : 'text-muted-foreground'}`}>
          {s.taglineNe}
        </p>
      )}
      <div className="mt-7 flex flex-wrap gap-3">
        {s.heroPrimaryCta && (
          <Link href="/new" className={`btn h-12 px-7 text-sm ${light ? 'btn-light' : 'btn-dark'}`}>
            {s.heroPrimaryCta} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

function VirtualBanner({ s }: { s: ShopSettings }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <Link
        href="/virtual"
        className="group flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-br from-accent to-[hsl(350_45%_24%)] px-5 py-5 text-accent-foreground shadow-[0_18px_40px_-24px_hsl(350_45%_25%)] transition-transform hover:-translate-y-0.5"
      >
        <span>
          <span className="block font-serif text-2xl leading-tight">{s.virtualTitle}</span>
          <span className="mt-0.5 block text-sm text-accent-foreground/80">
            {s.virtualText}
            {s.virtualTextNe && (
              <>
                {' · '}
                <span lang="ne">{s.virtualTextNe}</span>
              </>
            )}
          </span>
        </span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
          <ArrowRight className="h-5 w-5" />
        </span>
      </Link>
    </section>
  );
}

function NewArrivals({ s, products, priority }: { s: ShopSettings; products: Products; priority: number }) {
  if (products.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
      <SectionHead
        eyebrow={s.newEyebrow}
        title={s.newTitle}
        ne={s.newTitleNe}
        action={
          <Link href="/new" className="btn btn-outline h-9 shrink-0 px-4 text-[11px] uppercase tracking-[0.14em]">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />
      <ProductGrid products={products} priorityCount={priority} />
    </section>
  );
}

/** The clothes rack, or plain category links while no product has a photo yet. */
function ShopByCategory({ s, categories, racks, first }: { s: ShopSettings; categories: Categories; racks: CategoryRackData[]; first: boolean }) {
  if (categories.length === 0) return null;
  if (racks.length > 0) {
    return (
      <section className={`mx-auto max-w-6xl px-4 sm:px-6 ${first ? 'pt-6' : 'pt-14'}`}>
        <SectionHead eyebrow={s.categoriesEyebrow} title={s.categoriesTitle} />
        <CategoryRack racks={racks} theme={s.rackTheme} eager={first} />
      </section>
    );
  }
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <SectionHead eyebrow={s.categoriesEyebrow} title={s.categoriesTitle} />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/shop?c=${c.slug}`}
            className="group flex items-center justify-between rounded-xl border bg-card px-4 py-4 transition-all hover:-translate-y-0.5 hover:border-foreground hover:shadow-[0_12px_28px_-20px_hsl(24_10%_10%)]"
          >
            <span>
              <span className="block font-serif text-xl leading-tight">{c.name}</span>
              {c.nameNe && <Ne className="text-xs">{c.nameNe}</Ne>}
            </span>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function HowItWorks({ s }: { s: ShopSettings }) {
  const steps = splitLines(s.howSteps).slice(0, 6);
  if (steps.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <SectionHead eyebrow={s.howEyebrow} title={s.howTitle} />
      <ol className="grid gap-6 sm:grid-cols-3">
        {steps.map(([t, d, ne], i) => (
          <li key={`${t}-${i}`} className="flex gap-4">
            <span className="font-serif text-4xl leading-none text-accent">{i + 1}</span>
            <div>
              <p className="font-medium">{t}</p>
              {d && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>}
              {ne && <Ne className="text-xs">{ne}</Ne>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Visit({ s }: { s: ShopSettings }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <div className="grid gap-6 rounded-2xl border bg-card p-6 sm:grid-cols-2 sm:p-8">
        <div>
          {s.visitEyebrow && <p className="eyebrow">{s.visitEyebrow}</p>}
          <h2 className="mt-1 text-3xl">{s.visitTitle}</h2>
          <div className="mt-4 space-y-2.5 text-sm">
            <p className="flex gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>
                {s.address}
                {s.addressNe && <Ne className="block">{s.addressNe}</Ne>}
              </span>
            </p>
            <p className="flex gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {s.hours}
            </p>
          </div>
        </div>
        <div className="flex flex-col justify-end gap-2.5">
          <a href={telLink(s.phone)} className="btn btn-dark h-12 text-sm">
            <Phone className="h-4 w-4" /> Call {s.phone}
          </a>
          <a href={whatsappLink(s.whatsapp, 'Hi! I have a question.')} className="btn btn-whatsapp h-12 text-sm">
            <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
          </a>
          <a href={s.mapUrl} target="_blank" rel="noopener" className="btn btn-outline h-12 text-sm">
            <MapPin className="h-4 w-4" /> Get directions
          </a>
        </div>
      </div>
    </section>
  );
}
