import Link from 'next/link';
import type { CardProduct } from '@/lib/catalog';
import { cld, cldSrcSet } from '@/lib/image';
import { formatPrice } from '@/lib/utils';

const SLIDE_SECONDS = 4;
const FADE = 0.25; // share of one slide's time spent cross-fading

/**
 * Product photos for the hero, with no client JavaScript:
 * - phones: a swipeable strip (scroll-snap);
 * - tablets and up: one framed photo that cross-fades through the products (CSS keyframes).
 */
export function HeroCarousel({ products }: { products: CardProduct[] }) {
  const items = products.filter((p) => p.image).slice(0, 6);
  if (items.length === 0) return null;
  return (
    <>
      <PhoneStrip items={items} />
      <FadeFrame items={items} />
    </>
  );
}

function PhoneStrip({ items }: { items: CardProduct[] }) {
  return (
    <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 md:hidden">
      {items.map((p, i) => (
        <Link
          key={p.id}
          href={`/p/${p.slug}`}
          className="relative w-[44%] shrink-0 snap-start overflow-hidden rounded-2xl bg-secondary shadow-[0_14px_30px_-20px_hsl(24_10%_10%/0.6)]"
        >
          <img
            src={cld(p.image!, 360)}
            srcSet={cldSrcSet(p.image!, [240, 360, 540])}
            sizes="44vw"
            alt={p.name}
            loading={i < 2 ? undefined : 'lazy'}
            decoding="async"
            className="aspect-[4/5] w-full object-cover"
          />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-2.5 pb-2 pt-8 text-white">
            <span className="block truncate text-[12px] leading-tight">{p.name}</span>
            <span className="text-[12px] font-medium">{formatPrice(p.price)}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function FadeFrame({ items }: { items: CardProduct[] }) {
  const n = items.length;
  const cycle = n * SLIDE_SECONDS;
  // Percent of the cycle: fade in over `f`, hold until `t`, fade out over `f`.
  const t = 100 / n;
  const f = t * FADE;
  const pct = (x: number) => `${Math.min(x, 100).toFixed(3)}%`;
  const css =
    n === 1
      ? ''
      : `@keyframes hero-fade{0%{opacity:0;visibility:hidden}${pct(f)}{opacity:1;visibility:visible}${pct(t)}{opacity:1;visibility:visible}${pct(t + f)}{opacity:0;visibility:hidden}100%{opacity:0;visibility:hidden}}
@keyframes hero-dot{0%{opacity:.35;transform:scaleX(1)}${pct(f)}{opacity:1;transform:scaleX(2.2)}${pct(t)}{opacity:1;transform:scaleX(2.2)}${pct(t + f)}{opacity:.35;transform:scaleX(1)}100%{opacity:.35;transform:scaleX(1)}}
.hero-slide,.hero-dot{animation:${cycle}s linear infinite both}
.hero-slide{animation-name:hero-fade}.hero-dot{animation-name:hero-dot}
@media (prefers-reduced-motion:reduce){.hero-slide,.hero-dot{animation:none}.hero-slide:not(:first-child){visibility:hidden}}`;
  // Start the first slide already faded in; the rest follow one slide apart.
  const delay = (i: number) => `${(i * SLIDE_SECONDS - (f / 100) * cycle).toFixed(3)}s`;

  return (
    <div className="relative hidden justify-self-end md:block">
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      {/* soft offset card behind the frame */}
      <div className="absolute -inset-2 translate-x-3 translate-y-3 rotate-[2.5deg] rounded-[28px] bg-secondary" aria-hidden="true" />
      <div className="relative aspect-[4/5] w-[min(400px,38vw)] overflow-hidden rounded-[24px] bg-secondary shadow-[0_30px_60px_-30px_hsl(24_10%_10%/0.55)]">
        {items.map((p, i) => (
          <Link
            key={p.id}
            href={`/p/${p.slug}`}
            className="hero-slide absolute inset-0 block"
            style={n > 1 ? { animationDelay: delay(i), opacity: i === 0 ? 1 : 0 } : undefined}
            tabIndex={i === 0 ? 0 : -1}
          >
            <img
              src={cld(p.image!, 600)}
              srcSet={cldSrcSet(p.image!, [400, 600, 900])}
              sizes="400px"
              alt={p.name}
              loading={i === 0 ? undefined : 'lazy'}
              decoding="async"
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-5 pb-5 pt-16 text-white">
              <span className="min-w-0">
                <span className="block truncate font-serif text-2xl leading-tight">{p.name}</span>
                <span className="text-sm text-white/85">{formatPrice(p.price)}</span>
              </span>
              <span className="shrink-0 rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-foreground">
                View
              </span>
            </span>
          </Link>
        ))}
        {n > 1 && (
          <span className="pointer-events-none absolute inset-x-0 top-4 flex justify-center gap-2.5" aria-hidden="true">
            {items.map((p, i) => (
              <span
                key={p.id}
                className="hero-dot h-1 w-2.5 rounded-full bg-white opacity-35"
                style={{ animationDelay: delay(i) }}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
