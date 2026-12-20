'use client';

/**
 * Virtual walk through the shop. Scrolling the page walks the visitor down
 * the aisle and stops at each rack; swiping flicks through the hangers and
 * tapping the front piece opens a "try it on" sheet with sizes and Add to bag.
 * The 3D is three.js (see scene.ts); everything you tap besides the clothes
 * is ordinary HTML on top of it.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, MoveHorizontal, Pointer, X } from 'lucide-react';
import { bagCount, useBag, useHydrated } from '@/lib/cart/store';
import { cn, formatPrice } from '@/lib/utils';
import { BagLink } from '../bag-link';
import { WhatsAppIcon } from '../chat-icons';
import { createShopScene, layoutShop, type ShopScene } from './scene';
import { TryOnSheet } from './try-on-sheet';
import type { VRRack } from './types';

interface Shop {
  name: string;
  whatsapp: string;
  hours: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const FOCUS_KEY = 'ph_vr_focus'; // where each rail was left, for coming back

function track(type: string, productId: string) {
  try {
    const source = localStorage.getItem('ph_src');
    navigator.sendBeacon?.('/api/track', JSON.stringify({ type, productId, source }));
  } catch {}
}

function savedFocus(racks: VRRack[]): number[] {
  try {
    const m = JSON.parse(sessionStorage.getItem(FOCUS_KEY) || '{}') as Record<string, number>;
    return racks.map((r) => clamp(Math.round(Number(m[r.key]) || 0), 0, Math.max(r.items.length - 1, 0)));
  } catch {
    return racks.map(() => 0);
  }
}

export function VirtualShop({ racks, shop }: { racks: VRRack[]; shop: Shop }) {
  const { stations } = useMemo(() => layoutShop(racks), [racks]);
  const K = stations.length;

  const outerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ShopScene | null>(null);
  const focusRef = useRef<number[]>(racks.map(() => 0));
  const sheetPushed = useRef(false);

  const [station, setStation] = useState(0);
  const [atStop, setAtStop] = useState(true);
  const [focus, setFocus] = useState<number[]>(() => racks.map(() => 0));
  const [hint, setHint] = useState<'swipe' | 'tap' | null>('swipe');
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed' | 'lost'>('loading');
  const [sheet, setSheet] = useState<{ r: number; j: number } | null>(null);
  const [menu, setMenu] = useState(false);
  const sheetOpen = useRef(false);
  useEffect(() => {
    sheetOpen.current = sheet != null || menu;
  }, [sheet, menu]);

  const bagItems = useBag((s) => s.items);
  const inBag = useHydrated() ? bagCount(bagItems) : 0;

  // The phone's Back button closes the sheet instead of leaving the shop.
  const openSheet = useCallback((r: number, j: number) => {
    setSheet({ r, j });
    setHint(null);
    if (!sheetPushed.current) {
      window.history.pushState({ vrSheet: true }, '');
      sheetPushed.current = true;
    }
  }, []);
  const closeSheet = useCallback(() => {
    if (sheetPushed.current) window.history.back(); // popstate closes it
    else setSheet(null);
  }, []);
  useEffect(() => {
    const onPop = () => {
      sheetPushed.current = false;
      setSheet(null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Hold the walk still while a sheet or the rack list is open.
  useEffect(() => {
    if (!sheet && !menu) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prev;
    };
  }, [sheet, menu]);

  useEffect(() => {
    const outer = outerRef.current;
    const host = hostRef.current;
    if (!outer || !host) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    let current = 0;
    let stopped = true;
    let raf = 0;

    // Ease scrolling to rest at each stop.
    const html = document.documentElement;
    const prevSnap = html.style.scrollSnapType;
    html.style.scrollSnapType = 'y proximity';

    const progress = () => {
      const total = outer.offsetHeight - window.innerHeight;
      return total > 0 ? clamp(-outer.getBoundingClientRect().top / total, 0, 1) * (K - 1) : 0;
    };
    const walk = () => {
      const s = progress();
      sceneRef.current?.walkTo(s);
      const idx = Math.round(s);
      const stop = Math.abs(s - idx) < 0.22;
      if (idx !== current) {
        current = idx;
        setStation(idx);
      }
      if (stop !== stopped) {
        stopped = stop;
        setAtStop(stop);
      }
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(walk);
    };
    const onKey = (e: KeyboardEvent) => {
      const r = stations[current]?.rack;
      if (r == null || !stopped || sheetOpen.current || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      sceneRef.current?.step(r, e.key === 'ArrowRight' ? 1 : -1);
    };

    const onFocus = (r: number, j: number) => {
      if (focusRef.current[r] === j) return;
      focusRef.current = focusRef.current.map((v, i) => (i === r ? j : v));
      setFocus(focusRef.current);
      navigator.vibrate?.(6); // a small click as the hanger lands (Android)
      try {
        sessionStorage.setItem(FOCUS_KEY, JSON.stringify(Object.fromEntries(racks.map((rk, i) => [rk.key, focusRef.current[i]]))));
      } catch {}
    };

    (async () => {
      // Signs are drawn with the heading font, so wait for it.
      const serif = getComputedStyle(html).getPropertyValue('--font-serif').trim() || 'Georgia, serif';
      await document.fonts?.load(`500 48px ${serif}`).catch(() => undefined);
      if (cancelled) return;
      const initialFocus = savedFocus(racks);
      try {
        sceneRef.current = createShopScene(host, {
          racks,
          shopName: shop.name,
          hours: shop.hours,
          serif,
          reduced,
          initialFocus,
          stoppedRack: () => (stopped ? stations[current]?.rack ?? null : null),
          onFocus,
          onOpen: openSheet,
          onSwipe: () => setHint((h) => (h === 'swipe' ? 'tap' : h)),
          onReady: () => setStatus('ready'),
          onLost: () => setStatus('lost'),
        });
        focusRef.current = initialFocus;
        setFocus(initialFocus);
        walk();
      } catch {
        setStatus('failed'); // no WebGL on this device
      }
    })();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      cancelled = true;
      html.style.scrollSnapType = prevSnap;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [racks, stations, K, shop.name, shop.hours, openSheet]);

  const toStation = (i: number) => {
    const outer = outerRef.current;
    if (!outer) return;
    const top = outer.getBoundingClientRect().top + window.scrollY;
    const step = (outer.offsetHeight - window.innerHeight) / (K - 1);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top + clamp(i, 0, K - 1) * step, behavior: reduced ? 'auto' : 'smooth' });
  };

  const st = stations[station];
  const rackIdx = st?.rack;
  const rack = rackIdx != null ? racks[rackIdx] : null;
  const at = rackIdx != null ? focus[rackIdx] : 0;
  const item = rack ? rack.items[at] : null;
  const next = stations[station + 1];
  const waNumber = shop.whatsapp.replace(/\D/g, '');
  const showRack = !!(rack && item && atStop && status === 'ready');
  const sheetItem = sheet ? racks[sheet.r]?.items[sheet.j] : null;

  if (status === 'failed') {
    return (
      <div className="mx-auto flex min-h-[100svh] max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="font-serif text-3xl">This phone can’t show the 3D shop</p>
        <p className="mt-2 text-sm text-muted-foreground">Everything on the racks is in the shop list too.</p>
        <Link href="/shop" className="mt-6 flex h-12 items-center bg-foreground px-6 text-sm font-medium text-background">
          Browse all clothing
        </Link>
      </div>
    );
  }

  return (
    <div ref={outerRef} className="relative bg-[#141a17]" style={{ height: `${K * 100}svh` }}>
      {/* Scroll stops, one per station */}
      {stations.map((s, i) => (
        <div key={s.key} aria-hidden className="pointer-events-none absolute inset-x-0 h-px snap-start" style={{ top: `${i * 100}svh` }} />
      ))}

      <div className="sticky top-0 h-[100svh] select-none overflow-hidden">
        <div ref={hostRef} className="absolute inset-0" />

        {/* Soft vignette for depth */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgba(20,14,10,.4))]" />

        {(status === 'loading' || status === 'lost') && (
          <div className="absolute inset-0 grid place-items-center bg-[#141a17] text-center text-background">
            {status === 'loading' ? (
              <div>
                <p className="font-serif text-2xl">Opening the shop…</p>
                <p lang="ne" className="mt-1 text-sm opacity-70">पसल खुल्दैछ</p>
                <div className="mx-auto mt-4 h-0.5 w-32 overflow-hidden bg-background/20">
                  <div className="h-full w-1/3 animate-[vr-load_1.1s_ease-in-out_infinite] bg-background/80" />
                </div>
              </div>
            ) : (
              <div className="px-6">
                <p className="font-serif text-2xl">The 3D view stopped</p>
                <button type="button" onClick={() => window.location.reload()} className="mt-4 h-11 bg-background px-5 text-sm text-foreground">
                  Reload
                </button>
              </div>
            )}
          </div>
        )}

        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/45 to-transparent px-3 pb-8 pt-3">
          <div className="flex items-center justify-between gap-2">
            <Link href="/" aria-label={`Leave the virtual shop, back to ${shop.name}`} className="flex h-10 shrink-0 items-center gap-1.5 bg-background/90 px-3 font-serif text-lg font-semibold uppercase tracking-[0.14em]">
              <ArrowLeft className="h-4 w-4" /> <span className="hidden min-[360px]:inline">{shop.name}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-haspopup="dialog"
              className="flex h-10 min-w-0 items-center gap-1 bg-background/90 px-3 text-[11px] uppercase tracking-[0.14em]"
            >
              <span className="truncate">{st?.title}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </button>
            <div className="grid h-10 w-10 shrink-0 place-items-center bg-background/90 pl-2">
              <BagLink />
            </div>
          </div>
          {/* Where you are in the walk */}
          <div className="mx-auto mt-2 flex max-w-xs gap-1" aria-hidden>
            {stations.map((s, i) => (
              <span key={s.key} className={cn('h-0.5 flex-1 transition-colors duration-300', i <= station ? 'bg-background' : 'bg-background/30')} />
            ))}
          </div>
        </div>

        {/* Entrance */}
        <div className={cn('absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 text-background transition-opacity duration-300', station === 0 && atStop && status === 'ready' ? 'opacity-100' : 'pointer-events-none opacity-0')}>
          <button type="button" onClick={() => toStation(1)} className="flex h-12 items-center gap-2 bg-background px-6 text-sm font-medium text-foreground shadow-lift">
            Start the walk <span lang="ne" className="text-xs opacity-60">भित्र आउनुहोस्</span>
          </button>
          <p className="flex items-center gap-1 text-xs opacity-80">
            <ChevronDown className="h-4 w-4 animate-bounce" /> or scroll to walk in
          </p>
        </div>

        {/* Rail arrows */}
        {rack && rackIdx != null && rack.items.length > 1 && (
          <>
            {([-1, 1] as const).map((dir) => {
              const disabled = dir < 0 ? at <= 0 : at >= rack.items.length - 1;
              const Icon = dir < 0 ? ChevronLeft : ChevronRight;
              return (
                <button
                  key={dir}
                  type="button"
                  disabled={disabled}
                  onClick={() => sceneRef.current?.step(rackIdx, dir)}
                  aria-label={dir < 0 ? 'Previous piece' : 'Next piece'}
                  className={cn(
                    'absolute top-[42%] grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-background/85 shadow-lift transition-opacity duration-300 disabled:opacity-0',
                    dir < 0 ? 'left-2' : 'right-2',
                    showRack ? 'opacity-100' : 'pointer-events-none opacity-0'
                  )}
                >
                  <Icon className="h-5 w-5" />
                </button>
              );
            })}
          </>
        )}

        {/* The piece at the front of the rail */}
        {rack && item && rackIdx != null && (
          <div className={cn('absolute inset-x-3 bottom-3 transition-all duration-300 sm:inset-x-auto sm:left-1/2 sm:w-[420px] sm:-translate-x-1/2', showRack ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0')}>
            {hint && (hint === 'tap' || rack.items.length > 1) && (
              <p className="mx-auto mb-2 flex w-fit items-center gap-2 bg-foreground/85 px-3 py-1.5 text-xs text-background">
                {hint === 'swipe' ? (
                  <>
                    <MoveHorizontal className="h-4 w-4 animate-pulse" /> Swipe the rail to see more
                  </>
                ) : (
                  <>
                    <Pointer className="h-4 w-4 animate-pulse" /> Tap the front piece to try it on
                  </>
                )}
              </p>
            )}
            <p className="sr-only" aria-live="polite">
              {item.name}, {formatPrice(item.price)}, {at + 1} of {rack.items.length}
            </p>
            <div className="flex items-center gap-3 bg-background/95 p-3 shadow-lift">
              <button type="button" onClick={() => openSheet(rackIdx, at)} className="min-w-0 flex-1 text-left">
                <p className="truncate font-serif text-xl leading-tight">{item.name}</p>
                {item.nameNe && <p lang="ne" className="truncate text-xs text-muted-foreground">{item.nameNe}</p>}
                <p className="mt-0.5 text-sm">
                  <span className="font-medium">{formatPrice(item.price)}</span>
                  {item.compareAtPrice && item.compareAtPrice > item.price && (
                    <span className="ml-1.5 text-xs text-muted-foreground line-through">{formatPrice(item.compareAtPrice)}</span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {' · '}
                    {item.soldOut ? 'Sold out' : item.sizes.length ? item.sizes.join(' ') : 'In stock'}
                  </span>
                </p>
              </button>
              <button type="button" onClick={() => openSheet(rackIdx, at)} className="flex h-11 shrink-0 items-center bg-foreground px-4 text-sm font-medium text-background">
                Try it on
              </button>
              <a
                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hi! Can you show me the ${item.name} on a video call?`)}`}
                onClick={() => track('whatsapp_click', item.id)}
                aria-label="Ask for a WhatsApp video call"
                className="grid h-11 w-11 shrink-0 place-items-center bg-whatsapp text-white"
              >
                <WhatsAppIcon className="h-5 w-5" />
              </a>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-background/85">
              <span>
                {at + 1} of {rack.items.length} on this rail
              </span>
              {next && (
                <button type="button" onClick={() => toStation(station + 1)} className="-my-2 flex items-center gap-1 py-2 underline-offset-4 hover:underline">
                  Next: {next.title} <ArrowDown className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* End of the aisle */}
        <div className={cn('absolute inset-x-3 bottom-4 flex gap-2 transition-opacity duration-300 sm:inset-x-auto sm:left-1/2 sm:w-[460px] sm:-translate-x-1/2', station === K - 1 && atStop ? 'opacity-100' : 'pointer-events-none opacity-0')}>
          <a
            href={`https://wa.me/${waNumber}?text=${encodeURIComponent('Namaste! I just walked through your virtual shop.')}`}
            className="flex h-12 flex-1 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white"
          >
            <WhatsAppIcon className="h-5 w-5" /> Ask the shop
          </a>
          {inBag > 0 ? (
            <Link href="/bag" className="flex h-12 flex-1 items-center justify-center bg-foreground text-sm font-medium text-background">
              Checkout · {inBag}
            </Link>
          ) : (
            <Link href="/shop" className="flex h-12 flex-1 items-center justify-center bg-foreground text-sm font-medium text-background">
              Shop all
            </Link>
          )}
          <button type="button" onClick={() => toStation(0)} className="h-12 flex-1 border border-background/70 bg-black/30 text-sm text-background">
            Start again
          </button>
        </div>

        {/* Jump to a rack */}
        {menu && (
          <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Go to a rack">
            <button type="button" aria-label="Close" tabIndex={-1} onClick={() => setMenu(false)} className="absolute inset-0 bg-black/50 animate-in fade-in duration-200" />
            <div className="absolute inset-x-3 top-3 mx-auto max-w-sm bg-background shadow-lift animate-in slide-in-from-top-4 fade-in duration-200">
              <div className="flex items-center justify-between border-b px-4 py-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Go to</p>
                <button type="button" autoFocus onClick={() => setMenu(false)} aria-label="Close" className="-mr-2 grid h-10 w-10 place-items-center">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ul className="py-1">
                {stations.map((s, i) => {
                  const r = s.rack != null ? racks[s.rack] : null;
                  return (
                    <li key={s.key}>
                      <button
                        type="button"
                        onClick={() => {
                          // Unlock scrolling first so the walk can start now.
                          document.documentElement.style.overflow = '';
                          toStation(i);
                          setMenu(false);
                        }}
                        aria-current={i === station ? 'location' : undefined}
                        className={cn('flex w-full items-center justify-between gap-3 px-4 py-3 text-left', i === station && 'bg-secondary')}
                      >
                        <span>
                          <span className="font-serif text-lg">{s.title}</span>
                          {r?.titleNe && (
                            <span lang="ne" className="ml-2 text-xs text-muted-foreground">
                              {r.titleNe}
                            </span>
                          )}
                        </span>
                        <span className="text-xs text-muted-foreground">{r ? `${r.items.length} pieces` : i === 0 ? 'Entrance' : 'Pay & ask'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </div>

      {sheetItem && <TryOnSheet key={sheetItem.id} item={sheetItem} whatsapp={shop.whatsapp} onClose={closeSheet} />}
    </div>
  );
}
