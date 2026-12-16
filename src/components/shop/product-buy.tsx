'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Ruler } from 'lucide-react';
import { useBag } from '@/lib/cart/store';
import { cn, formatPrice, variantLabel } from '@/lib/utils';
import { WhatsAppIcon, ViberIcon } from './chat-icons';

interface V {
  id: string;
  size: string;
  color: string;
  colorHex: string | null;
  stock: number;
}

interface Props {
  product: { id: string; slug: string; name: string; price: number; image: string | null };
  variants: V[];
  whatsapp: string;
  viber: string;
  url: string;
  hasSizeChart: boolean;
}

function track(type: string, productId: string) {
  try {
    const source = localStorage.getItem('ph_src');
    navigator.sendBeacon?.('/api/track', JSON.stringify({ type, productId, source }));
  } catch {}
}

export function ProductBuy({ product, variants, whatsapp, viber, url, hasSizeChart }: Props) {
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
  const [copied, setCopied] = useState(false);
  const add = useBag((s) => s.add);

  const stockFor = (sz: string) =>
    variants.find((v) => v.size === sz && v.color === color)?.stock ?? 0;
  const selected = variants.find(
    (v) => v.color === color && v.size === (sizes.length ? size : '')
  );
  const totalStock = variants.reduce((s, v) => s + v.stock, 0);
  const needSize = sizes.length > 0 && !size;

  // Sticky bar on phones appears once the main buttons scroll out of view.
  const ctaRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    const el = ctaRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const message = [
    `Hi! I'd like to order:`,
    `• ${product.name}`,
    variantLabel(size, color) ? `• ${variantLabel(size, color)}` : '',
    `• ${formatPrice(product.price)}`,
    url,
    '',
    'Name:',
    'Address:',
  ]
    .filter((l, i) => l !== '' || i === 5)
    .join('\n');

  function addToBag() {
    setError('');
    if (needSize) {
      setError('Please select a size');
      document.getElementById('size-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!selected || selected.stock <= 0) {
      setError('This option is sold out');
      return;
    }
    add({
      variantId: selected.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      size: selected.size,
      color: selected.color,
      image: product.image,
      price: product.price,
      quantity: 1,
      maxStock: selected.stock,
    });
    setAdded(true);
  }

  function openSizeChart() {
    const el = document.getElementById('size-chart') as HTMLDetailsElement | null;
    if (el) {
      el.open = true;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const waHref = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
  const viberHref = `viber://chat?number=%2B${viber.replace(/\D/g, '')}`;

  async function onViber() {
    track('viber_click', product.id);
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {}
  }

  if (totalStock <= 0) {
    return (
      <div className="space-y-3">
        <p className="border border-dashed px-4 py-3 text-sm">
          Sold out. Ask us — we may restock or have something similar.
          <span lang="ne" className="block text-xs text-muted-foreground">स्टक सकियो</span>
        </p>
        <a
          href={waHref}
          onClick={() => track('whatsapp_click', product.id)}
          className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white"
        >
          <WhatsAppIcon className="h-5 w-5" /> Ask on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {colors.length > 0 && (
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
                title={c.name}
                className={cn(
                  'flex items-center gap-2 border px-3 py-2 text-xs',
                  color === c.name ? 'border-foreground' : 'border-border',
                  c.stock <= 0 && 'opacity-40 line-through'
                )}
              >
                <span
                  className="h-4 w-4 rounded-full border border-foreground/15"
                  style={{ background: c.hex || '#d6d3d1' }}
                />
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div id="size-picker">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Size {size && <span className="normal-case tracking-normal text-foreground">: {size}</span>}
            </p>
            {hasSizeChart && (
              <button type="button" onClick={openSizeChart} className="flex items-center gap-1 text-xs underline underline-offset-4">
                <Ruler className="h-3.5 w-3.5" /> Size chart (cm)
              </button>
            )}
          </div>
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
                  className={cn(
                    'h-11 border text-sm',
                    size === sz ? 'border-foreground bg-foreground text-background' : 'bg-card',
                    st <= 0 && 'cursor-not-allowed text-muted-foreground line-through opacity-50'
                  )}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="min-h-5 text-sm">
        {error ? (
          <p className="text-destructive">{error}</p>
        ) : selected && selected.stock > 0 && selected.stock <= 3 ? (
          <p className="text-accent">
            Only {selected.stock} left <span lang="ne">· केवल {selected.stock} बाँकी</span>
          </p>
        ) : selected && selected.stock > 0 ? (
          <p className="flex items-center gap-1.5 text-success">
            <Check className="h-4 w-4" /> In stock · ready for same-day delivery
          </p>
        ) : null}
      </div>

      <div ref={ctaRef} className="space-y-2">
        {added ? (
          <Link
            href="/bag"
            className="flex h-12 items-center justify-center gap-2 bg-foreground text-sm font-medium tracking-wide text-background"
          >
            <Check className="h-4 w-4" /> Added — View bag &amp; checkout
          </Link>
        ) : (
          <button
            type="button"
            onClick={addToBag}
            className="flex h-12 w-full items-center justify-center bg-foreground text-sm font-medium tracking-wide text-background"
          >
            Add to bag <span lang="ne" className="ml-2 text-xs opacity-70">कार्टमा राख्नुहोस्</span>
          </button>
        )}
        <div className="grid grid-cols-2 gap-2">
          <a
            href={waHref}
            onClick={() => track('whatsapp_click', product.id)}
            className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white"
          >
            <WhatsAppIcon className="h-5 w-5" /> WhatsApp
          </a>
          <a
            href={viberHref}
            onClick={onViber}
            className="flex h-12 items-center justify-center gap-2 bg-viber text-sm font-medium text-white"
          >
            <ViberIcon className="h-5 w-5" /> Viber
          </a>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {copied
            ? 'Order message copied — paste it in the Viber chat.'
            : 'Order directly on WhatsApp or Viber · ह्वाट्सएप / भाइबरमा अर्डर'}
        </p>
      </div>

      {/* Mobile sticky bar */}
      <div
        className={cn(
          'pb-safe fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t bg-background/95 px-3 pt-3 backdrop-blur transition-transform duration-200 lg:hidden',
          showSticky ? 'translate-y-0' : 'translate-y-full'
        )}
        aria-hidden={!showSticky}
      >
        <a
          href={waHref}
          onClick={() => track('whatsapp_click', product.id)}
          tabIndex={showSticky ? 0 : -1}
          className="grid h-12 w-12 shrink-0 place-items-center bg-whatsapp text-white"
          aria-label="Order on WhatsApp"
        >
          <WhatsAppIcon className="h-5 w-5" />
        </a>
        {added ? (
          <Link href="/bag" tabIndex={showSticky ? 0 : -1} className="flex h-12 flex-1 items-center justify-center bg-foreground text-sm font-medium text-background">
            View bag
          </Link>
        ) : (
          <button
            type="button"
            onClick={addToBag}
            tabIndex={showSticky ? 0 : -1}
            className="flex h-12 flex-1 items-center justify-center gap-2 bg-foreground text-sm font-medium text-background"
          >
            Add to bag · {formatPrice(product.price)}
          </button>
        )}
      </div>
    </div>
  );
}
