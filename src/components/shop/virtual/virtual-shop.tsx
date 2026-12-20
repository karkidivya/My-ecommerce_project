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
import { AXIS_LOCK_PX, createShopScene, layoutShop, type ShopScene } from './scene';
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
  const stageRef = useRef<HTMLDivElement>(null);
  const unitRef = useRef<HTMLDivElement>(null); // 100svh: the scroll distance between two stops
  const hostRef = useRef<HTMLDivElement>(null);
  const goToRef = useRef<(i: number) => void>(() => {});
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
    const stage = stageRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    let current = 0;
    let stopped = true;
    let raf = 0;
    const html = document.documentElement;

    // ── Where we are: one stop every 100svh of scrolling ──
    // svh, not the window height, so the phone's address bar sliding in and
    // out can't shift the stops.
    const unit = () => unitRef.current?.offsetHeight || window.innerHeight;
    const outerTop = () => outer.getBoundingClientRect().top + window.scrollY;
    const progress = () => clamp((window.scrollY - outerTop()) / unit(), 0, K - 1);

    // ── Gliding to a stop (our own animation, so it always finishes the same way) ──
    let settled = Math.round(progress()); // the stop we last came to rest at
    let anim = 0;
    let animating = false;
    let touching = false;
    let idle = 0;
    const stopGlide = () => {
      cancelAnimationFrame(anim);
      animating = false;
    };
    const glideTo = (i: number) => {
      stopGlide();
      const target = clamp(Math.round(i), 0, K - 1);
      settled = target;
      const from = window.scrollY;
      const to = outerTop() + target * unit();
      if (reduced || Math.abs(to - from) < 2) {
        window.scrollTo(0, to);
        return;
      }
      const dur = clamp(380 + (160 * Math.abs(to - from)) / unit(), 420, 1000);
      const t0 = performance.now();
      animating = true;
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
        window.scrollTo(0, from + (to - from) * e);
        if (k < 1) anim = requestAnimationFrame(tick);
        else animating = false;
      };
      anim = requestAnimationFrame(tick);
    };
    goToRef.current = glideTo;

    // Never rest between two stops: once scrolling (wheel, trackpad, keys)
    // goes quiet, carry on to the next stop in that direction, or fall back
    // if it was only a nudge.
    const settle = () => {
      if (animating || touching || sheetOpen.current) return;
      const s = progress();
      const near = Math.round(s);
      if (Math.abs(s - near) < 0.01) {
        settled = near;
        return;
      }
      glideTo(s > settled ? Math.ceil(s - 0.08) : s < settled ? Math.floor(s + 0.08) : near);
    };
    const settleSoon = () => {
      clearTimeout(idle);
      idle = window.setTimeout(settle, 150);
    };

    // ── Touch: one swipe up or down = one stop, like stories ──
    // The stage takes touches itself (touch-action: none), so a sideways
    // flick on the rail can't scroll the page and a pull at the top can't
    // reload it. The first few pixels decide: sideways = rail (scene.ts),
    // up/down = walk.
    type Gesture = {
      id: number;
      x0: number;
      y0: number;
      sy0: number;
      from: number;
      mode: 'pending' | 'walk' | 'rail';
      pts: { t: number; y: number }[];
    };
    let g: Gesture | null = null;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !e.isPrimary || sheetOpen.current) return;
      stopGlide();
      touching = true;
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, sy0: window.scrollY, from: Math.round(progress()), mode: 'pending', pts: [{ t: e.timeStamp, y: e.clientY }] };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x0;
      const dy = e.clientY - g.y0;
      if (g.mode === 'pending') {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < AXIS_LOCK_PX) return;
        g.mode = Math.abs(dy) > Math.abs(dx) ? 'walk' : 'rail';
      }
      if (g.mode !== 'walk') return;
      window.scrollTo(0, g.sy0 - dy); // the aisle follows the finger
      g.pts.push({ t: e.timeStamp, y: e.clientY });
      while (g.pts.length > 2 && e.timeStamp - g.pts[0].t > 100) g.pts.shift();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id) return;
      const d = g;
      g = null;
      touching = false;
      if (d.mode !== 'walk') {
        settleSoon();
        return;
      }
      const first = d.pts[0];
      const v = (e.clientY - first.y) / Math.max(16, e.timeStamp - first.t); // px/ms; up is negative
      const dy = e.clientY - d.y0;
      const dir = Math.abs(v) > 0.3 ? -Math.sign(v) : Math.abs(dy) > 40 ? -Math.sign(dy) : 0;
      const s = progress();
      glideTo(dir > 0 ? Math.max(d.from + 1, Math.round(s)) : dir < 0 ? Math.min(d.from - 1, Math.round(s)) : d.from);
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) stopGlide(); // the visitor takes over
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
      if (!animating && !touching) settleSoon();
    };
    const onKey = (e: KeyboardEvent) => {
      if (sheetOpen.current || e.altKey || e.ctrlKey || e.metaKey) return;
      const walkDir = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (walkDir) {
        e.preventDefault();
        glideTo(Math.round(progress()) + (e.key === ' ' && e.shiftKey ? -1 : walkDir));
        return;
      }
      const r = stations[current]?.rack;
      if (r == null || !stopped || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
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
    window.addEventListener('wheel', onWheel, { passive: true });
    stage?.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      cancelled = true;
      stopGlide();
      clearTimeout(idle);
      goToRef.current = () => {};
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      stage?.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [racks, stations, K, shop.name, shop.hours, openSheet]);

  const toStation = (i: number) => goToRef.current(i);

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
        <Link href="/shop" className="btn btn-dark mt-6 flex h-12 items-center px-6 text-sm">
          Browse all clothing
        </Link>
      </div>
    );
  }

  return (
    // Stops are 100svh apart; the extra 100lvh keeps the last stop reachable
    // even when the phone's address bar is hidden.
    <div ref={outerRef} className="relative bg-[#141a17]" style={{ height: `calc(${K - 1} * 100svh + 100lvh)` }}>
      <div ref={unitRef} aria-hidden className="pointer-events-none invisible absolute left-0 top-0 h-[100svh] w-px" />

      <div ref={stageRef} className="sticky top-0 h-[100svh] touch-none select-none overflow-hidden">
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
                <button type="button" onClick={() => window.location.reload()} className="btn btn-light mt-4 h-11 px-6 text-sm">
                  Reload
                </button>
              </div>
            )}
          </div>
        )}

        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/45 to-transparent px-3 pb-8 pt-3">
          <div className="flex items-center justify-between gap-2">
            <Link href="/" aria-label={`Leave the virtual shop, back to ${shop.name}`} className="btn btn-glass h-10 shrink-0 gap-1.5 pl-3 pr-3.5 font-serif text-base font-semibold uppercase !tracking-[0.08em] sm:pr-4 sm:text-lg sm:!tracking-[0.14em]">
              <ArrowLeft className="h-4 w-4" /> <span className="hidden min-[360px]:inline">{shop.name}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-haspopup="dialog"
              className="btn btn-glass h-10 min-w-0 gap-1 px-4 text-[11px] uppercase !tracking-[0.14em]"
            >
              <span className="truncate">{st?.title}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </button>
            <div className="btn btn-glass h-10 w-10 shrink-0 pl-1">
              <BagLink compact />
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
          <button type="button" onClick={() => toStation(1)} className="btn btn-light h-12 px-7 text-sm">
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
              <button type="button" onClick={() => openSheet(rackIdx, at)} className="btn btn-dark flex h-11 shrink-0 items-center px-4 text-sm">
                Try it on
              </button>
              <a
                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hi! Can you show me the ${item.name} on a video call?`)}`}
                onClick={() => track('whatsapp_click', item.id)}
                aria-label="Ask for a WhatsApp video call"
                className="btn btn-whatsapp grid h-11 w-11 shrink-0 place-items-center"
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
            className="btn btn-whatsapp flex h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-2 text-[13px] sm:text-sm"
          >
            <WhatsAppIcon className="h-5 w-5 shrink-0" /> Ask the shop
          </a>
          {inBag > 0 ? (
            <Link href="/bag" className="btn btn-dark flex h-12 flex-1 items-center justify-center text-sm">
              Checkout · {inBag}
            </Link>
          ) : (
            <Link href="/shop" className="btn btn-dark flex h-12 flex-1 items-center justify-center text-sm">
              Shop all
            </Link>
          )}
          <button type="button" onClick={() => toStation(0)} className="btn btn-glass h-12 flex-1 !bg-black/35 text-sm !text-background">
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
