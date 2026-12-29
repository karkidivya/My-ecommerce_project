'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CategoryRackData } from '@/lib/catalog';
import { cld, cldSrcSet } from '@/lib/image';
import { cn, formatPrice } from '@/lib/utils';

const DRAG_START_PX = 8;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Where a hanger sits, d places from the front. The same idea as hangerPose()
 * in virtual/scene.ts: the front piece faces you, the rest turn on their hooks
 * and bunch up towards the ends. Spacing (--near, --far) is set in globals.css.
 */
function pose(d: number) {
  const ad = Math.abs(d);
  const near = Math.min(ad, 1);
  const beyond = Math.max(ad - 1, 0);
  const far = Math.min(beyond, 3);
  return {
    '--n': (Math.sign(d) * near).toFixed(4),
    '--f': (Math.sign(d) * beyond).toFixed(4),
    '--s': (1.1 - 0.18 * near - 0.04 * far).toFixed(4),
    '--shade': (0.36 * near + 0.08 * far).toFixed(4),
    zIndex: String(20 - Math.round(ad * 2)),
  };
}

interface RailApi {
  glide(to: number): void;
  target(): number;
}

/** The hangers of one category: swipe, use the arrows, or tap a piece to bring it to the front. */
export function RackRail({ rack, eager }: { rack: CategoryRackData; eager?: boolean }) {
  const items = rack.items;
  const n = items.length;
  const start = Math.min(2, Math.floor((n - 1) / 2)); // clothes on both sides from the first look
  const [front, setFront] = useState(start);
  const stage = useRef<HTMLUListElement>(null);
  const api = useRef<RailApi | null>(null);

  // Moves are written straight to the DOM, so a swipe never re-renders React.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const pieces = [...el.children] as HTMLElement[];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let offset = start;
    let target = start;
    let swing = 0;
    let swingV = reduced ? 0 : 1.1; // freshly hung clothes sway a little
    let glideFrom: { from: number; t0: number } | null = null;
    let frame = 0;
    let last = 0;
    let wheelTimer = 0;
    let suppressClick = false;
    let drag: { id: number; x: number; o0: number; t: number; v: number; on: boolean } | null = null;

    const draw = () =>
      pieces.forEach((piece, j) => {
        for (const [k, v] of Object.entries(pose(j - offset))) piece.style.setProperty(k === 'zIndex' ? 'z-index' : k, v);
        piece.style.setProperty('--swing', `${(-swing * (1 + 0.18 * Math.sin(j * 2.3))).toFixed(4)}rad`);
      });
    const moveTo = (next: number) => {
      if (!reduced) swingV += (next - offset) * 0.9; // the push sets the hangers swinging
      offset = next;
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      if (glideFrom) {
        const k = reduced ? 1 : clamp((now - glideFrom.t0) / 420, 0, 1);
        moveTo(glideFrom.from + (target - glideFrom.from) * (1 - (1 - k) ** 3));
        if (k === 1) glideFrom = null;
      }
      // Damped pendulum, about one swing a second.
      const w = 5.7;
      swingV += (-w * w * swing - 2 * 0.22 * w * swingV) * dt;
      swing = clamp(swing + swingV * dt, -0.2, 0.2);
      const still = !glideFrom && Math.abs(swing) < 5e-4 && Math.abs(swingV) < 5e-3;
      if (still) swing = swingV = 0;
      draw();
      frame = still ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const glide = (to: number) => {
      target = clamp(to, 0, n - 1);
      glideFrom = { from: offset, t0: performance.now() };
      setFront(target);
      wake();
    };
    api.current = { glide, target: () => target };

    const onDown = (e: PointerEvent) => {
      suppressClick = false;
      if (e.button !== 0 || !e.isPrimary) return;
      drag = { id: e.pointerId, x: e.clientX, o0: offset, t: e.timeStamp, v: 0, on: false };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.on) {
        if (Math.abs(dx) < DRAG_START_PX) return;
        drag = { ...drag, on: true, x: e.clientX, o0: offset, t: e.timeStamp };
        glideFrom = null;
        suppressClick = true;
        el.setPointerCapture(e.pointerId);
        return;
      }
      const next = clamp(drag.o0 - dx / (pieces[0].offsetWidth * 0.85), -0.4, n - 0.6);
      drag.v = (next - offset) / Math.max(1, e.timeStamp - drag.t);
      drag.t = e.timeStamp;
      moveTo(next);
      wake();
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.on) return;
      const v = e.timeStamp - d.t > 80 ? 0 : d.v; // held still before letting go: no flick
      glide(Math.round(offset + v * 180));
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // up/down still scrolls the page
      e.preventDefault();
      glideFrom = null;
      moveTo(clamp(offset + e.deltaX / 220, -0.4, n - 0.6));
      wake();
      clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => glide(Math.round(offset)), 140);
    };
    // The front piece opens; any other piece slides to the front first.
    const onClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      const j = pieces.findIndex((piece) => piece.contains(e.target as Node));
      if (!suppressClick && (j < 0 || j === target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!suppressClick) glide(j);
      suppressClick = false;
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('click', onClick, true);
    wake();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(wheelTimer);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('click', onClick, true);
      api.current = null;
    };
  }, [n, start]);

  const step = (dir: number) => api.current?.glide(api.current.target() + dir);
  const piece = items[front];

  return (
    <div
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }}
    >
      <div className="rack-window relative mx-[19px] overflow-hidden pt-[18px] sm:mx-[43px]">
        <ul ref={stage} aria-label={rack.name} className="rack-stage relative cursor-grab select-none active:cursor-grabbing">
          {items.map((p, i) => (
            <li key={p.id} className="rack-piece" style={pose(i - start) as CSSProperties}>
              <Link
                href={`/p/${p.slug}`}
                draggable={false}
                aria-label={`${p.name}, ${formatPrice(p.price)}`}
                className="block"
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) api.current?.glide(i);
                }}
              >
                <Hanger />
                <span className="relative -mt-3 block aspect-[3/4] shadow-[0_22px_30px_-14px_rgb(0_0_0/var(--rk-shadow))]">
                  <img
                    src={cld(p.image, 360)}
                    srcSet={cldSrcSet(p.image, [240, 360, 480])}
                    sizes="(min-width: 768px) 220px, 44vw"
                    alt=""
                    draggable={false}
                    loading={eager ? 'eager' : 'lazy'}
                    fetchPriority={eager && i === start ? 'high' : undefined}
                    decoding="async"
                    className={cn('h-full w-full rounded-[3px] bg-secondary object-cover', p.soldOut && 'opacity-70 grayscale-[40%]')}
                  />
                  {(p.soldOut || p.isNew) && (
                    <span
                      className={cn(
                        'absolute bottom-2.5 left-2.5 rounded-full px-2.5 py-1 text-[9px] font-medium uppercase leading-none tracking-[0.16em]',
                        p.soldOut ? 'bg-black/70 text-white' : 'bg-[#f7f0e4] text-[#25180e]'
                      )}
                    >
                      {p.soldOut ? 'Sold out' : 'New'}
                    </span>
                  )}
                  <span className="rack-shade absolute inset-0 rounded-[3px] bg-[#140c06] ring-1 ring-inset ring-white/10" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mx-8 flex items-center justify-center gap-3 pb-6 pt-1 sm:mx-16 sm:gap-6">
        <Arrow dir={-1} disabled={front === 0} onClick={() => step(-1)} />
        <Link href={`/p/${piece.slug}`} className="w-0 min-w-0 max-w-[300px] flex-1 text-center">
          <span className="block truncate font-serif text-[22px] leading-tight sm:text-[28px]">{piece.name}</span>
          <span className="mt-1 block text-sm tabular-nums tracking-wide text-[rgb(var(--rk-accent))]">{formatPrice(piece.price)}</span>
        </Link>
        <Arrow dir={1} disabled={front === n - 1} onClick={() => step(1)} />
      </div>
    </div>
  );
}

function Arrow({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled={disabled}
      aria-label={dir < 0 ? 'Previous piece' : 'Next piece'}
      className={cn(
        'grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[rgb(var(--rk-accent)/0.5)] text-[rgb(var(--rk-accent))] transition-all duration-300',
        disabled ? 'opacity-30' : 'hover:bg-[rgb(var(--rk-accent))] hover:text-[rgb(var(--rk-on-accent))]'
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.5} />
    </button>
  );
}

/** Gold hook over the rail and slim walnut shoulders. */
function Hanger() {
  return (
    <svg viewBox="0 0 160 62" aria-hidden="true" className="relative z-10 block w-full" fill="none" strokeLinecap="round">
      <path d="M70 17a10 10 0 1 1 15 8c-4 2-5 4-5 9" stroke="#d9b978" strokeWidth="2.4" />
      <path d="M12 56 Q56 38 80 34 Q104 38 148 56" stroke="#4a2a17" strokeWidth="7" strokeLinejoin="round" />
      <path d="M14 54 Q57 36 80 32 Q103 36 146 54" stroke="#a06b43" strokeWidth="1.4" />
    </svg>
  );
}
