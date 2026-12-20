import Link from 'next/link';
import { ArrowRight, Clock, MapPin, Phone } from 'lucide-react';
import { getSettings, telLink, whatsappLink } from '@/lib/settings';
import { getCategories, listProducts } from '@/lib/catalog';
import { cld } from '@/lib/image';
import { ProductGrid } from '@/components/shop/product-card';
import { TrustStrip } from '@/components/shop/trust-strip';
import { WhatsAppIcon } from '@/components/shop/chat-icons';
import { Ne } from '@/components/shop/ne';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const s = await getSettings();
  const [fresh, categories] = await Promise.all([
    listProducts({ newOnly: true, newArrivalDays: s.newArrivalDays, limit: 8 }),
    getCategories(),
  ]);
  // Between drops, show the latest pieces instead of an empty section.
  const newIn = fresh.length >= 2 ? fresh : await listProducts({ newArrivalDays: s.newArrivalDays, limit: 8 });

  return (
    <>
      {/* Hero */}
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
          <div className="mx-auto max-w-6xl px-5 pb-12 pt-12 sm:px-6 sm:pt-20">
            <HeroText s={s} />
          </div>
        )}
      </section>

      <TrustStrip />

      {/* Virtual walk-around */}
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <Link href="/virtual" className="flex items-center justify-between gap-4 bg-accent px-5 py-5 text-accent-foreground">
          <span>
            <span className="block font-serif text-2xl leading-tight">Step inside the shop</span>
            <span className="mt-0.5 block text-sm text-accent-foreground/80">
              Look around our racks from your phone · <span lang="ne">पसल घुम्नुहोस्</span>
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0" />
        </Link>
      </section>

      {/* New arrivals */}
      {newIn.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="eyebrow">Just landed</p>
              <h2 className="mt-1 text-3xl">
                New Arrivals <Ne className="text-base">नयाँ आगमन</Ne>
              </h2>
            </div>
            <Link href="/new" className="flex items-center gap-1 text-xs uppercase tracking-[0.14em]">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ProductGrid products={newIn} priorityCount={s.heroImage ? 0 : 2} />
        </section>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
          <p className="eyebrow">Browse</p>
          <h2 className="mt-1 text-3xl">Shop by category</h2>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/shop?c=${c.slug}`}
                className="flex items-center justify-between border bg-card px-4 py-4 transition-colors hover:border-foreground"
              >
                <span>
                  <span className="block font-serif text-xl leading-tight">{c.name}</span>
                  {c.nameNe && <Ne className="text-xs">{c.nameNe}</Ne>}
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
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

      {/* Visit / contact */}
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
                  {s.addressNe && <Ne className="block">{s.addressNe}</Ne>}
                </span>
              </p>
              <p className="flex gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {s.hours}
              </p>
            </div>
          </div>
          <div className="flex flex-col justify-end gap-2">
            <a href={telLink(s.phone)} className="flex h-12 items-center justify-center gap-2 bg-foreground text-sm font-medium text-background">
              <Phone className="h-4 w-4" /> Call {s.phone}
            </a>
            <a href={whatsappLink(s.whatsapp, 'Hi! I have a question.')} className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
              <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
            </a>
            <a href={s.mapUrl} target="_blank" rel="noopener" className="flex h-12 items-center justify-center gap-2 border border-foreground text-sm font-medium">
              <MapPin className="h-4 w-4" /> Get directions
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function HeroText({ s, light }: { s: Awaited<ReturnType<typeof getSettings>>; light?: boolean }) {
  return (
    <div className="max-w-xl">
      <p className={light ? 'eyebrow !text-white/80' : 'eyebrow'}>Gaighat · Udayapur</p>
      <h1 className="mt-3 text-balance text-[44px] leading-[1.02] sm:text-6xl">
        Dressed well,
        <br />
        <em className="font-medium">delivered today.</em>
      </h1>
      <p className={`mt-4 max-w-md text-[15px] leading-relaxed ${light ? 'text-white/85' : 'text-muted-foreground'}`}>
        {s.tagline}
      </p>
      {s.taglineNe && (
        <p lang="ne" className={`mt-1 text-sm ${light ? 'text-white/75' : 'text-muted-foreground'}`}>
          {s.taglineNe}
        </p>
      )}
      <div className="mt-7 flex flex-wrap gap-3">
        <Link
          href="/new"
          className={`inline-flex h-12 items-center gap-2 px-7 text-sm font-medium tracking-wide ${light ? 'bg-white text-foreground' : 'bg-foreground text-background'}`}
        >
          Shop New In <ArrowRight className="h-4 w-4" />
        </Link>
        <a
          href={whatsappLink(s.whatsapp, 'Hi! I would like to see your latest collection.')}
          className={`inline-flex h-12 items-center gap-2 border px-6 text-sm font-medium ${light ? 'border-white/70 text-white' : 'border-foreground'}`}
        >
          <WhatsAppIcon className="h-4 w-4" /> Ask on WhatsApp
        </a>
      </div>
    </div>
  );
}
