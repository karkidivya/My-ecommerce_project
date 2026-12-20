'use client';

/**
 * "Try it on" sheet: opens over the rack when the front piece is tapped, so
 * the visitor can pick a size and add to bag without leaving the shop.
 * Same size/colour rules as ProductBuy on the product page.
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { useBag } from '@/lib/cart/store';
import { cn, formatPrice, variantLabel } from '@/lib/utils';
import { ProductImage } from '../product-image';
import { WhatsAppIcon } from '../chat-icons';
import type { VRItem } from './types';

function track(type: string, productId: string) {
  try {
    const source = localStorage.getItem('ph_src');
    navigator.sendBeacon?.('/api/track', JSON.stringify({ type, productId, source }));
  } catch {}
}

interface Props {
  item: VRItem;
  whatsapp: string;
  onClose: () => void;
}

export function TryOnSheet({ item, whatsapp, onClose }: Props) {
  const { variants } = item;
  const colors = useMemo(() => {
    const m = new Map<string, { hex: string | null; stock: number }>();
    for (const v of variants) {
      if (!v.color) continue;
      const cur = m.get(v.color);
      m.set(v.color, { hex: cur?.hex ?? v.colorHex, stock: (cur?.stock ?? 0) + v.stock });
    }
    return [...m].map(([name, x]) => ({ name, ...x }));
  }, [variants]);
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size).filter(Boolean))], [variants]);

  const [color, setColor] = useState(() => colors.find((c) => c.stock > 0)?.name ?? colors[0]?.name ?? '');
  const [size, setSize] = useState(() => (sizes.length === 1 ? sizes[0] : ''));
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const [photo, setPhoto] = useState(0);
  const add = useBag((s) => s.add);

  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const stockFor = (sz: string) => variants.find((v) => v.size === sz && v.color === color)?.stock ?? 0;
  const selected = variants.find((v) => v.color === color && v.size === (sizes.length ? size : ''));
  const totalStock = variants.reduce((s, v) => s + v.stock, 0);
  const sale = item.compareAtPrice != null && item.compareAtPrice > item.price;
  const photos = item.images.length ? item.images : item.image ? [item.image] : [];

  const url = `${window.location.origin}/p/${item.slug}`;
  const message = [
    `Hi! I saw this in your virtual shop:`,
    `• ${item.name}`,
    variantLabel(size, color) ? `• ${variantLabel(size, color)}` : '',
    `• ${formatPrice(item.price)}`,
    url,
  ]
    .filter(Boolean)
    .join('\n');
  const waHref = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

  function addToBag() {
    setError('');
    if (sizes.length && !size) return setError('Please pick a size · साइज छान्नुहोस्');
    if (!selected || selected.stock <= 0) return setError('This option is sold out');
    add({
      variantId: selected.id,
      productId: item.id,
      slug: item.slug,
      name: item.name,
      size: selected.size,
      color: selected.color,
      image: item.image,
      price: item.price,
      quantity: 1,
      maxStock: selected.stock,
    });
    setAdded(true);
    navigator.vibrate?.(15);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="tryon-title">
      <button type="button" aria-label="Back to the rack" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-black/50 animate-in fade-in duration-200" />

      <div ref={panelRef} tabIndex={-1} className="pb-safe relative max-h-[92svh] w-full max-w-md overflow-y-auto overscroll-contain bg-background shadow-lift outline-none animate-in slide-in-from-bottom duration-300">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-background/95 px-4 py-1 backdrop-blur">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Try it on · लगाएर हेर्नुहोस्</p>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid h-10 w-10 place-items-center">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Photos: swipe sideways; the next one peeks in */}
        {photos.length > 0 && (
          <div className="relative">
            <div
              onScroll={(e) => {
                const el = e.currentTarget;
                const first = el.firstElementChild as HTMLElement | null;
                if (first) setPhoto(Math.round(el.scrollLeft / (first.offsetWidth + 8)));
              }}
              className={cn('flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', photos.length === 1 && 'justify-center')}
            >
              {photos.map((src, i) => (
                <div key={src} className="relative aspect-[4/5] h-[min(40svh,400px)] shrink-0 snap-center overflow-hidden bg-secondary">
                  <ProductImage src={src} alt={i === 0 ? item.name : `${item.name}, photo ${i + 1}`} sizes="320px" priority={i === 0} className={cn('h-full w-full object-cover', item.soldOut && 'grayscale')} />
                  {i === 0 && (item.isNew || sale) && (
                    <span className={cn('absolute left-2 top-2 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-background', sale ? 'bg-accent' : 'bg-foreground')}>
                      {sale ? 'Sale' : 'New'}
                    </span>
                  )}
                </div>
              ))}
            </div>
            {photos.length > 1 && (
              <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
                {photos.map((src, i) => (
                  <span key={src} className={cn('h-1.5 rounded-full bg-foreground transition-all', i === photo ? 'w-4' : 'w-1.5 opacity-25')} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-3 px-4 pb-4 pt-3">
          <div>
            <h2 id="tryon-title" className="font-serif text-2xl leading-tight">{item.name}</h2>
            {item.nameNe && <p lang="ne" className="text-sm text-muted-foreground">{item.nameNe}</p>}
            <p className="mt-1">
              <span className={cn('text-lg font-medium', sale && 'text-accent')}>{formatPrice(item.price)}</span>
              {sale && <span className="ml-2 text-sm text-muted-foreground line-through">{formatPrice(item.compareAtPrice!)}</span>}
            </p>
          </div>

          {totalStock <= 0 ? (
            <div className="space-y-3">
              <p className="border border-dashed px-4 py-3 text-sm">
                Sold out. Ask us — we may restock or have something similar.
                <span lang="ne" className="block text-xs text-muted-foreground">स्टक सकियो</span>
              </p>
              <a href={waHref} onClick={() => track('whatsapp_click', item.id)} className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
                <WhatsAppIcon className="h-5 w-5" /> Ask on WhatsApp
              </a>
            </div>
          ) : (
            <>
              {colors.length > 1 && (
                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    Colour: <span className="normal-case tracking-normal text-foreground">{color}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setColor(c.name);
                          setError('');
                          setAdded(false);
                        }}
                        aria-pressed={color === c.name}
                        className={cn('flex items-center gap-2 border px-3 py-2 text-xs', color === c.name ? 'border-foreground' : 'border-border', c.stock <= 0 && 'opacity-40 line-through')}
                      >
                        <span className="h-4 w-4 rounded-full border border-foreground/15" style={{ background: c.hex || '#d6d3d1' }} />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sizes.length > 0 && (
                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    Size {size && <span className="normal-case tracking-normal text-foreground">: {size}</span>}
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {sizes.map((sz) => {
                      const st = stockFor(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={st <= 0}
                          onClick={() => {
                            setSize(sz);
                            setError('');
                            setAdded(false);
                          }}
                          aria-pressed={size === sz}
                          className={cn('h-11 border text-sm', size === sz ? 'border-foreground bg-foreground text-background' : 'bg-card', st <= 0 && 'cursor-not-allowed text-muted-foreground line-through opacity-50')}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="min-h-5 text-sm" aria-live="polite">
                {error ? (
                  <span className="text-destructive">{error}</span>
                ) : selected && selected.stock > 0 && selected.stock <= 3 ? (
                  <span className="text-accent">Only {selected.stock} left · केवल {selected.stock} बाँकी</span>
                ) : selected && selected.stock > 0 ? (
                  <span className="flex items-center gap-1.5 text-success">
                    <Check className="h-4 w-4" /> In stock · same-day delivery
                  </span>
                ) : null}
              </p>

              {added ? (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={onClose} className="h-12 border border-foreground text-sm font-medium">
                    Keep browsing
                  </button>
                  <Link href="/bag" className="flex h-12 items-center justify-center gap-1.5 bg-foreground text-sm font-medium text-background">
                    <Check className="h-4 w-4" /> View bag
                  </Link>
                </div>
              ) : (
                <button type="button" onClick={addToBag} className="flex h-12 w-full items-center justify-center bg-foreground text-sm font-medium tracking-wide text-background">
                  Add to bag · {formatPrice(item.price)}
                </button>
              )}

              <a href={waHref} onClick={() => track('whatsapp_click', item.id)} className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
                <WhatsAppIcon className="h-5 w-5" /> Order or ask on WhatsApp
              </a>
            </>
          )}

          <Link href={`/p/${item.slug}`} className="flex items-center justify-center gap-1.5 py-1 text-sm underline underline-offset-4">
            Full details &amp; size chart <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
