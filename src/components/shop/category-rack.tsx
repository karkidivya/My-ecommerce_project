'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { CategoryRackData } from '@/lib/catalog';
import { RackRail } from '@/components/shop/rack-rail';
import { RACK_THEMES, rackThemeStyle } from '@/lib/rack-theme';
import { cn } from '@/lib/utils';

const GOLD_BAR = 'bg-gradient-to-b from-[#f6e3b4] via-[#c9a25c] to-[#7a5a26]';
const GOLD_POST = 'bg-gradient-to-r from-[#8a6830] via-[#e3c587] to-[#7a5a26]';

// The shopper's own rack colour, kept on their phone. No choice = the owner's colour.
const COLOUR_KEY = 'ph_rack';
const listeners = new Set<() => void>();
let unsaved: string | null = null; // used when the browser blocks storage

function readColour() {
  try {
    return localStorage.getItem(COLOUR_KEY);
  } catch {
    return unsaved;
  }
}
function saveColour(key: string) {
  unsaved = key;
  try {
    localStorage.setItem(COLOUR_KEY, key);
  } catch {
    // storage blocked: the colour lasts until the page is closed
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/**
 * One clothes rack on the home page. The category buttons change what hangs on
 * it. Plain HTML/CSS (the 3D racks live in /virtual), and only the chosen
 * category is rendered, so other photos aren't downloaded until asked for.
 */
export function CategoryRack({ racks, theme, eager }: { racks: CategoryRackData[]; theme: string; eager?: boolean }) {
  const [activeId, setActiveId] = useState(racks[0]?.id);
  const chosen = useSyncExternalStore(subscribe, readColour, () => null);
  const colour = [chosen, theme].find((k) => RACK_THEMES.some((t) => t.key === k)) ?? RACK_THEMES[0].key;
  const active = racks.find((r) => r.id === activeId) ?? racks[0];
  if (!active) return null;

  return (
    <div style={rackThemeStyle(colour)} className="rack-room relative -mx-4 overflow-hidden pb-9 pt-7 text-[rgb(var(--rk-ink))] sm:mx-0 sm:rounded-[28px] sm:pt-9">
      <div
        role="group"
        aria-label="Choose what hangs on the rack"
        className="no-scrollbar relative flex overflow-x-auto"
      >
        <div className="mx-auto flex w-max gap-2 px-5">
          {racks.map((r) => {
            const on = r.id === active.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={on}
                onClick={(e) => {
                  setActiveId(r.id);
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                }}
                className={cn(
                  'h-11 shrink-0 rounded-full border px-5 text-[12px] uppercase tracking-[0.16em] transition-colors duration-300',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--rk-accent))]',
                  on
                    ? 'border-[rgb(var(--rk-accent))] bg-[rgb(var(--rk-accent))] font-medium text-[rgb(var(--rk-on-accent))]'
                    : 'border-[rgb(var(--rk-accent)/0.35)] text-[rgb(var(--rk-ink)/0.85)] hover:border-[rgb(var(--rk-accent))] hover:text-[rgb(var(--rk-ink))]'
                )}
              >
                {r.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative mt-6 sm:mt-8">
        {/* The stand: slim gold posts and rail with round ends */}
        <div aria-hidden="true">
          <span className={cn('absolute bottom-0 left-4 top-7 w-[3px] sm:left-10', GOLD_POST)} />
          <span className={cn('absolute bottom-0 right-4 top-7 w-[3px] sm:right-10', GOLD_POST)} />
          <span className={cn('absolute -bottom-0.5 left-1.5 h-[3px] w-6 rounded-full sm:left-6 sm:w-9', GOLD_BAR)} />
          <span className={cn('absolute -bottom-0.5 right-1.5 h-[3px] w-6 rounded-full sm:right-6 sm:w-9', GOLD_BAR)} />
          <span className={cn('absolute left-3 right-3 top-[29px] h-[5px] rounded-full shadow-[0_6px_10px_rgb(0_0_0/0.5)] sm:left-8 sm:right-8', GOLD_BAR)} />
          <span className="absolute left-2 top-[26px] h-[11px] w-[11px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3d0,#c9a25c_55%,#7a5a26)] sm:left-7" />
          <span className="absolute right-2 top-[26px] h-[11px] w-[11px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3d0,#c9a25c_55%,#7a5a26)] sm:right-7" />
        </div>

        {/* key: a new category is a new set of hangers */}
        <RackRail key={active.id} rack={active} eager={eager} />
      </div>

      <div className="relative mt-7 text-center">
        <Link
          href={`/shop?c=${active.slug}`}
          className="group inline-flex h-11 items-center gap-2 text-[12px] uppercase tracking-[0.18em] text-[rgb(var(--rk-accent))] hover:text-[rgb(var(--rk-ink))]"
        >
          See all {active.name} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <div role="group" aria-label="Rack colour" className="relative mt-4 flex justify-center">
        {RACK_THEMES.map((t) => (
          <button
            key={t.key}
            type="button"
            title={t.label}
            aria-label={t.label}
            aria-pressed={t.key === colour}
            onClick={() => saveColour(t.key)}
            className="group grid h-11 w-11 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--rk-accent))]"
          >
            <span
              className={cn(
                'grid place-items-center rounded-full border p-[3px] transition-colors duration-300',
                t.key === colour ? 'border-[rgb(var(--rk-accent))]' : 'border-transparent group-hover:border-[rgb(var(--rk-accent)/0.5)]'
              )}
            >
              <span
                className="block h-5 w-5 rounded-full ring-1 ring-[rgb(var(--rk-ink)/0.45)]"
                style={{ background: `linear-gradient(135deg, rgb(${t.top}), rgb(${t.bottom}))` }}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
