'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { PopupConfig } from '@/lib/popup';
import { PopupCard } from './popup-card';

const KEY = 'sc-popup';
const DAY = 24 * 60 * 60 * 1000;
let shownThisLoad = false; // "every time the site opens" = once per page load, not per click

function alreadySeen(p: PopupConfig): boolean {
  try {
    if (p.frequency === 'always') return false;
    if (p.frequency === 'session') return sessionStorage.getItem(KEY) === p.version;
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null') as {
      v?: string;
      at?: number;
    } | null;
    if (!saved || saved.v !== p.version) return false;
    if (p.frequency === 'once') return true;
    return Date.now() - (saved.at ?? 0) < DAY; // daily
  } catch {
    return false;
  }
}

function markSeen(p: PopupConfig) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: p.version, at: Date.now() }));
    sessionStorage.setItem(KEY, p.version);
  } catch {}
}

function track(type: 'popup_view' | 'popup_click') {
  try {
    navigator.sendBeacon?.('/api/track', JSON.stringify({ type, source: localStorage.getItem('ph_src') }));
  } catch {}
}

/** Shows the Admin → Pop-up message once the visitor has had a moment to look around. */
export function SitePopup({ config, imageUrl, href }: { config: PopupConfig; imageUrl?: string; href?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);

  // Never interrupt someone who is ordering.
  const busy = /^\/(bag|order|checkout)/.test(path);
  const eligible = !busy && (config.pages === 'all' || path === '/');
  const { version, frequency, delaySeconds } = config;

  useEffect(() => {
    if (!eligible || shownThisLoad) return;
    const force = new URLSearchParams(window.location.search).get('popup') === 'show';
    if (!force && alreadySeen(config)) return;
    const timer = window.setTimeout(
      () => {
        shownThisLoad = true;
        markSeen(config);
        setOpen(true);
        track('popup_view');
      },
      force ? 300 : delaySeconds * 1000
    );
    return () => window.clearTimeout(timer);
    // `config` only changes when these do
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligible, version, frequency, delaySeconds]);

  // While open: Esc closes, focus moves into the dialog, the page behind stops scrolling.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLElement>('a[href], button')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = before;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="popup-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-4 pb-6 backdrop-blur-[2px] sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      {/* the empty space around the card lets taps through to the backdrop, which closes */}
      <div className="popup-card pointer-events-none flex w-full justify-center">
        <div className="pointer-events-auto flex w-full max-w-[360px] justify-center">
          <PopupCard
            content={config}
            imageUrl={imageUrl}
            href={href}
            titleId={titleId}
            onClose={() => setOpen(false)}
            onCta={() => {
              track('popup_click');
              setOpen(false);
            }}
          />
        </div>
      </div>
    </div>
  );
}
