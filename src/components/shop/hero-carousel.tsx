'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CardProduct } from '@/lib/catalog';
import { cld, cldSrcSet } from '@/lib/image';
import { cn, formatPrice } from '@/lib/utils';

const SLIDE_MS = 4000;
const PAUSE_AFTER_TOUCH_MS = 8000;
const now = () => Date.now();

/**
 * Hero product photos: one framed picture at a time, on phones and computers.
 * Swipe (native scroll-snap, so it stays smooth on cheap phones), tap the
 * arrows or dots, or let it move on by itself. It pauses while touched or
 * hovered, and doesn't auto-advance for people who ask for reduced motion.
 */
export function HeroCarousel({ products }: { products: CardProduct[] }) {
  const items = products.filter((p) => p.image).slice(0, 6);
  const n = items.length;
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const pausedUntil = useRef(0);
  const hovering = useRef(false);

  const pause = () => {
    pausedUntil.current = now() + PAUSE_AFTER_TOUCH_MS;
  };
  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    pause();
    el.scrollTo({ left: ((i + n) % n) * el.clientWidth, behavior: 'smooth' });
  };

  useEffect(() => {
    if (n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      const el = track.current;
      if (!el || document.hidden || hovering.current || now() < pausedUntil.current) return;
      const current = Math.round(el.scrollLeft / el.clientWidth);
      el.scrollTo({ left: ((current + 1) % n) * el.clientWidth, behavior: 'smooth' });
    }, SLIDE_MS);
    return () => window.clearInterval(id);
  }, [n]);

  if (n === 0) return null;

  return (
    <div className="relative mx-auto mt-9 w-full max-w-[420px] md:mt-0 md:w-[min(400px,38vw)] md:justify-self-end">
      {/* soft offset card behind the frame */}
      <div className="absolute -inset-2 translate-x-3 translate-y-3 rotate-[2.5deg] rounded-[28px] bg-secondary" aria-hidden="true" />

      <div
        className="group relative overflow-hidden rounded-[24px] bg-secondary shadow-[0_30px_60px_-30px_hsl(24_10%_10%/0.55)]"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') hovering.current = true;
        }}
        onPointerLeave={() => {
          hovering.current = false;
        }}
      >
        <div
          ref={track}
          role="region"
          aria-roledescription="carousel"
          aria-label="New arrivals"
          className="no-scrollbar flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== index) setIndex(i);
          }}
          onTouchStart={pause}
          onWheel={pause}
        >
          {items.map((p, i) => (
            <Link
              key={p.id}
              href={`/p/${p.slug}`}
              draggable={false}
              aria-label={`${p.name}, ${formatPrice(p.price)}`}
              className="relative block h-full w-full shrink-0 snap-center snap-always"
            >
              <img
                src={cld(p.image!, 600)}
                srcSet={cldSrcSet(p.image!, [400, 600, 900])}
                sizes="(min-width: 768px) 400px, 92vw"
                alt=""
                draggable={false}
                loading={i === 0 ? undefined : 'lazy'}
                fetchPriority={i === 0 ? 'high' : undefined}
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
        </div>

        {n > 1 && (
          <>
            <div className="absolute inset-x-0 top-3 flex justify-center gap-1.5">
              {items.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Show ${p.name}`}
                  aria-current={i === index}
                  className="grid h-6 place-items-center px-0.5"
                >
                  <span
                    className={cn(
                      'block h-1 rounded-full bg-white shadow-sm transition-all duration-300',
                      i === index ? 'w-6 opacity-100' : 'w-2.5 opacity-50'
                    )}
                  />
                </button>
              ))}
            </div>
            <ArrowButton side="left" onClick={() => goTo(index - 1)} />
            <ArrowButton side="right" onClick={() => goTo(index + 1)} />
          </>
        )}
      </div>
    </div>
  );
}

function ArrowButton({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Previous' : 'Next'}
      className={cn(
        'absolute top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-foreground shadow-md backdrop-blur transition-opacity hover:bg-white',
        'opacity-90 md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100',
        side === 'left' ? 'left-3' : 'right-3'
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
