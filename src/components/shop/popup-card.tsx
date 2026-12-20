'use client';

import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { PopupContent, PopupTheme } from '@/lib/popup';
import { cn } from '@/lib/utils';
import { LogoMark } from './logo';

const THEME: Record<PopupTheme, { card: string; eyebrow: string; soft: string; button: string; code: string; close: string }> = {
  cream: {
    card: 'bg-[#fdf4e3] text-[#532914]',
    eyebrow: 'text-[#8a4b2c]',
    soft: 'text-[#532914]/75',
    button: 'bg-[#532914] text-[#fdf4e3] hover:bg-[#3f1f0f]',
    code: 'border-[#532914]/35 bg-white/60',
    close: 'bg-[#532914]/10 text-[#532914] hover:bg-[#532914]/20',
  },
  oxblood: {
    card: 'bg-gradient-to-b from-[#7a2838] to-[#4b1520] text-[#fdf4e3]',
    eyebrow: 'text-[#f3c9a8]',
    soft: 'text-[#fdf4e3]/80',
    button: 'bg-[#fdf4e3] text-[#5b1d2a] hover:bg-white',
    code: 'border-[#fdf4e3]/40 bg-white/10',
    close: 'bg-white/15 text-white hover:bg-white/25',
  },
  dark: {
    card: 'bg-gradient-to-b from-[#2a2522] to-[#141110] text-[#f9f6f1]',
    eyebrow: 'text-[#e8b4a0]',
    soft: 'text-[#f9f6f1]/75',
    button: 'bg-[#f9f6f1] text-[#1c1917] hover:bg-white',
    code: 'border-white/30 bg-white/10',
    close: 'bg-white/15 text-white hover:bg-white/25',
  },
  festive: {
    card: 'bg-gradient-to-b from-[#c4262f] to-[#7d1019] text-white',
    eyebrow: 'text-[#ffd76a]',
    soft: 'text-white/85',
    button: 'bg-[#ffc940] text-[#5b0e14] hover:bg-[#ffd76a]',
    code: 'border-[#ffd76a]/70 bg-black/15 text-[#ffd76a]',
    close: 'bg-white/15 text-white hover:bg-white/25',
  },
  green: {
    card: 'bg-gradient-to-b from-[#1c6b3d] to-[#0f3d23] text-[#ecfdf5]',
    eyebrow: 'text-[#a7f3c4]',
    soft: 'text-[#ecfdf5]/80',
    button: 'bg-white text-[#14532d] hover:bg-[#ecfdf5]',
    code: 'border-white/35 bg-white/10',
    close: 'bg-white/15 text-white hover:bg-white/25',
  },
};

/**
 * The pop-up card itself. Used on the shop (inside SitePopup) and as the
 * live preview in Admin → Pop-up, so both always look the same.
 */
export function PopupCard({
  content: c,
  imageUrl,
  href,
  onClose,
  onCta,
  preview = false,
  titleId,
}: {
  content: PopupContent;
  imageUrl?: string;
  href?: string;
  onClose?: () => void;
  onCta?: () => void;
  preview?: boolean;
  titleId?: string;
}) {
  const t = THEME[c.theme] ?? THEME.cream;
  const [copied, setCopied] = useState(false);
  const external = href?.startsWith('http');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(c.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className={cn('relative w-full max-w-[360px] overflow-hidden rounded-[28px] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)]', t.card)}>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className={cn(
          'absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full backdrop-blur transition-colors',
          imageUrl ? 'bg-black/35 text-white hover:bg-black/50' : t.close
        )}
      >
        <X className="h-4 w-4" />
      </button>

      {c.theme === 'festive' && !imageUrl && (
        // a string of marigold dots along the top
        <div
          aria-hidden="true"
          className="h-2.5 w-full opacity-90"
          style={{ background: 'radial-gradient(circle at 6px 0, #ffc940 4px, transparent 4.5px) 0 0 / 14px 10px repeat-x' }}
        />
      )}

      {imageUrl && (
        <img src={imageUrl} alt="" className="aspect-[5/4] w-full object-cover" loading="eager" decoding="async" />
      )}

      <div className={cn('px-6 pb-6 text-center', imageUrl ? 'pt-5' : 'pt-8')}>
        {!imageUrl && (
          <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#fdf4e3] shadow-[inset_0_0_0_1px_rgb(83_41_20/0.12)]">
            <LogoMark className="h-12 w-12" />
          </span>
        )}
        {c.eyebrow && <p className={cn('text-[11px] font-semibold uppercase tracking-[0.24em]', t.eyebrow)}>{c.eyebrow}</p>}
        <h2 id={titleId} className="mt-1.5 text-balance font-serif text-[30px] font-semibold leading-[1.05]">
          {c.title}
        </h2>
        {c.titleNe && (
          <p lang="ne" className={cn('mt-1 text-[15px]', t.soft)}>
            {c.titleNe}
          </p>
        )}
        {c.text && <p className={cn('mx-auto mt-3 max-w-[290px] text-[14px] leading-relaxed', t.soft)}>{c.text}</p>}

        {c.code && (
          <button
            type="button"
            onClick={preview ? undefined : copy}
            className={cn('mx-auto mt-4 flex items-center gap-2.5 rounded-xl border-2 border-dashed px-4 py-2', t.code)}
            aria-label={`Copy code ${c.code}`}
          >
            <span className="text-[10px] uppercase tracking-[0.2em] opacity-75">Code</span>
            <span className="font-mono text-lg font-bold tracking-[0.12em]">{c.code}</span>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4 opacity-70" />}
          </button>
        )}

        {c.buttonText &&
          (href && !preview ? (
            <a
              href={href}
              onClick={onCta}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener' : undefined}
              className={cn('btn mt-5 h-12 w-full text-[15px] shadow-lg', t.button)}
            >
              {c.buttonText}
            </a>
          ) : (
            <button type="button" onClick={onClose} className={cn('btn mt-5 h-12 w-full text-[15px] shadow-lg', t.button)}>
              {c.buttonText}
            </button>
          ))}
        {c.dismissText && (
          <button type="button" onClick={onClose} className={cn('mt-3 text-[13px] underline-offset-4 hover:underline', t.soft)}>
            {c.dismissText}
          </button>
        )}
      </div>
    </div>
  );
}
