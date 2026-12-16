'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Minus, Plus, X, Loader2 } from 'lucide-react';
import { useBag, bagCount, bagSubtotal, useHydrated } from '@/lib/cart/store';
import { cld } from '@/lib/image';
import { cn, formatPrice, variantLabel } from '@/lib/utils';
import { submitOrder } from './actions';

interface Zone {
  id: string;
  name: string;
  nameNe: string | null;
  fee: number;
  eta: string;
  status: 'active' | 'coming_soon' | 'hidden';
}

type Pay = 'cod' | 'esewa_qr' | 'khalti_qr';
type Source = 'facebook' | 'tiktok' | 'instagram' | 'friend' | 'google' | 'returning' | 'other';

const PAYMENTS: { id: Pay; en: string; ne: string }[] = [
  { id: 'cod', en: 'Cash on delivery', ne: 'डेलिभरीमा नगद' },
  { id: 'esewa_qr', en: 'eSewa QR at the door', ne: 'ढोकामै eSewa QR' },
  { id: 'khalti_qr', en: 'Khalti QR at the door', ne: 'ढोकामै Khalti QR' },
];

const SOURCES: { id: Source; label: string }[] = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'friend', label: 'Friend / family' },
  { id: 'returning', label: 'I’ve bought before' },
  { id: 'google', label: 'Google' },
  { id: 'other', label: 'Other' },
];

const SAVED = 'pahiran-customer';

type Props = {
  zones: Zone[];
  freeDeliveryAbove: number; // paisa
  tryAtHomeMaxItems: number;
  phone: string;
};

export function CheckoutForm(props: Props) {
  // The bag and saved details live in localStorage, so render client-side only.
  if (!useHydrated()) return <div className="h-64" />;
  return <Checkout {...props} />;
}

function initialDetails(active: Zone[]) {
  let saved: { customerName?: string; phone?: string; address?: string; zoneId?: string } | null = null;
  let src: string | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(SAVED) || 'null');
    src = localStorage.getItem('ph_src');
  } catch {}
  const zoneId =
    saved?.zoneId && active.some((z) => z.id === saved.zoneId) ? saved.zoneId : active.length === 1 ? active[0].id : '';
  return {
    customerName: saved?.customerName ?? '',
    phone: saved?.phone ?? '',
    zoneId,
    address: saved?.address ?? '',
    notes: '',
    paymentMethod: 'cod' as Pay,
    tryAtHome: false,
    // Returning customer, else wherever the visit came from (Facebook, TikTok…).
    source: (saved ? 'returning' : SOURCES.find((s) => s.id === src)?.id ?? '') as Source | '',
    website: '',
  };
}

function Checkout({
  zones,
  freeDeliveryAbove,
  tryAtHomeMaxItems,
  phone: shopPhone,
}: Props) {
  const router = useRouter();
  const { items, setQty, remove, clear } = useBag();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(false);

  const active = zones.filter((z) => z.status === 'active');
  const soon = zones.filter((z) => z.status === 'coming_soon');

  const [f, setF] = useState(() => initialDetails(active));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  if (placed) {
    return (
      <p className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Order placed — opening your receipt…
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground">Your bag is empty.</p>
        <Link href="/new" className="mt-6 inline-flex h-12 items-center bg-foreground px-8 text-sm font-medium text-background">
          See new arrivals
        </Link>
      </div>
    );
  }

  const subtotal = bagSubtotal(items);
  const zone = active.find((z) => z.id === f.zoneId);
  const free = freeDeliveryAbove > 0 && subtotal >= freeDeliveryAbove;
  const delivery = zone ? (free ? 0 : zone.fee) : null;
  const count = bagCount(items);
  const tryBlocked = tryAtHomeMaxItems > 0 && count > tryAtHomeMaxItems;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!f.zoneId) return setError('Please choose your delivery area');
    start(async () => {
      const res = await submitOrder({
        customerName: f.customerName,
        phone: f.phone,
        zoneId: f.zoneId,
        address: f.address,
        notes: f.notes,
        paymentMethod: f.paymentMethod,
        tryAtHome: f.tryAtHome && !tryBlocked,
        source: f.source || null,
        website: f.website,
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      try {
        localStorage.setItem(
          SAVED,
          JSON.stringify({ customerName: f.customerName, phone: f.phone, address: f.address, zoneId: f.zoneId })
        );
      } catch {}
      setPlaced(true);
      clear();
      router.push(`/order/${res.id}?new=1`);
    });
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        {/* Items */}
        <ul className="divide-y border-y">
          {items.map((i) => (
            <li key={i.variantId} className="flex gap-3 py-4">
              <Link href={`/p/${i.slug}`} className="h-24 w-[72px] shrink-0 overflow-hidden bg-secondary">
                {i.image && <img src={cld(i.image, 160)} alt="" className="h-full w-full object-cover" />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-2">
                  <Link href={`/p/${i.slug}`} className="text-sm leading-snug">
                    {i.name}
                  </Link>
                  <button type="button" onClick={() => remove(i.variantId)} aria-label="Remove" className="-mr-1 -mt-1 p-1 text-muted-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">{variantLabel(i.size, i.color)}</p>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center border">
                    <button type="button" onClick={() => setQty(i.variantId, i.quantity - 1)} className="grid h-8 w-8 place-items-center" aria-label="Decrease">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-sm">{i.quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQty(i.variantId, i.quantity + 1)}
                      disabled={i.quantity >= i.maxStock}
                      className="grid h-8 w-8 place-items-center disabled:opacity-30"
                      aria-label="Increase"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-sm font-medium">{formatPrice(i.price * i.quantity)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Details */}
        <fieldset className="space-y-4">
          <legend className="mb-3 font-serif text-2xl">Delivery details</legend>
          <Field label="Full name" ne="पूरा नाम">
            <input
              required
              autoComplete="name"
              value={f.customerName}
              onChange={(e) => set('customerName', e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Mobile number" ne="मोबाइल नम्बर" hint="We’ll call to confirm before delivering.">
            <input
              required
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="98XXXXXXXX"
              value={f.phone}
              onChange={(e) => set('phone', e.target.value)}
              className={inputCls}
            />
          </Field>

          <div>
            <p className="mb-2 text-sm font-medium">
              Delivery area <span lang="ne" className="font-normal text-muted-foreground">डेलिभरी क्षेत्र</span>
            </p>
            <div className="space-y-2">
              {active.map((z) => (
                <label
                  key={z.id}
                  className={cn(
                    'flex cursor-pointer items-center justify-between border bg-card px-4 py-3 text-sm',
                    f.zoneId === z.id && 'border-foreground'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <input type="radio" name="zone" checked={f.zoneId === z.id} onChange={() => set('zoneId', z.id)} className="accent-foreground" />
                    <span>
                      {z.name} {z.nameNe && <span lang="ne" className="text-muted-foreground">{z.nameNe}</span>}
                      <span className="block text-xs text-muted-foreground">{z.eta}</span>
                    </span>
                  </span>
                  <span className="font-medium">{z.fee === 0 || free ? 'Free' : formatPrice(z.fee)}</span>
                </label>
              ))}
            </div>
            {soon.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Coming soon: {soon.map((z) => z.name).join(', ')}. Outside these areas? Call {shopPhone}.
              </p>
            )}
          </div>

          <Field label="Address" ne="ठेगाना" hint="Tole, nearby landmark, house colour — whatever helps us find you.">
            <textarea
              required
              rows={2}
              autoComplete="street-address"
              value={f.address}
              onChange={(e) => set('address', e.target.value)}
              className={cn(inputCls, 'h-auto py-2.5')}
            />
          </Field>
          <Field label="Notes (optional)" ne="थप कुरा" hint="Best time to deliver, size questions, etc.">
            <textarea rows={2} value={f.notes} onChange={(e) => set('notes', e.target.value)} className={cn(inputCls, 'h-auto py-2.5')} />
          </Field>

          {/* Honeypot */}
          <input
            tabIndex={-1}
            autoComplete="off"
            value={f.website}
            onChange={(e) => set('website', e.target.value)}
            className="hidden"
            aria-hidden="true"
            name="website"
          />
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-serif text-2xl">Try at home</legend>
          <label className={cn('flex cursor-pointer gap-3 border bg-card p-4', f.tryAtHome && !tryBlocked && 'border-foreground', tryBlocked && 'opacity-60')}>
            <input
              type="checkbox"
              checked={f.tryAtHome && !tryBlocked}
              disabled={tryBlocked}
              onChange={(e) => set('tryAtHome', e.target.checked)}
              className="mt-1 accent-foreground"
            />
            <span className="text-sm">
              <span className="font-medium">Yes, I’d like to try before paying</span>{' '}
              <span lang="ne" className="text-muted-foreground">घरमै लगाएर हेर्छु</span>
              <span className="mt-1 block text-muted-foreground">
                {tryBlocked
                  ? `Available for up to ${tryAtHomeMaxItems} items — remove some to use it.`
                  : 'We wait while you try it on. Pay only for what you keep.'}
              </span>
            </span>
          </label>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-serif text-2xl">Payment</legend>
          <p className="-mt-2 mb-3 text-sm text-muted-foreground">Nothing to pay now — pay when your order arrives.</p>
          <div className="space-y-2">
            {PAYMENTS.map((p) => (
              <label key={p.id} className={cn('flex cursor-pointer items-center gap-3 border bg-card px-4 py-3 text-sm', f.paymentMethod === p.id && 'border-foreground')}>
                <input type="radio" name="pay" checked={f.paymentMethod === p.id} onChange={() => set('paymentMethod', p.id)} className="accent-foreground" />
                {p.en} <span lang="ne" className="text-muted-foreground">{p.ne}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="How did you find us? (optional)" ne="हामीलाई कसरी चिन्नुभयो?">
          <select value={f.source} onChange={(e) => set('source', e.target.value as Source | '')} className={inputCls}>
            <option value="">Choose…</option>
            {SOURCES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-40 lg:self-start">
        <div className="border bg-card p-5">
          <h2 className="text-2xl">Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <Row k={`Items (${count})`} v={formatPrice(subtotal)} />
            <Row k="Delivery" v={delivery === null ? 'Choose area' : delivery === 0 ? 'Free' : formatPrice(delivery)} />
            <div className="border-t pt-3">
              <Row k="Total" v={formatPrice(subtotal + (delivery ?? 0))} strong />
            </div>
          </dl>
          {freeDeliveryAbove > 0 && !free && (
            <p className="mt-3 text-xs text-muted-foreground">
              Add {formatPrice(freeDeliveryAbove - subtotal)} more for free delivery.
            </p>
          )}
          {error && <p className="mt-4 border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending || active.length === 0}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 bg-foreground text-sm font-medium tracking-wide text-background disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Place order <span lang="ne" className="text-xs opacity-70">अर्डर गर्नुहोस्</span>
          </button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            We’ll call you on your number to confirm. No advance payment.
          </p>
        </div>
      </aside>
    </form>
  );
}

const inputCls =
  'flex h-11 w-full border border-input bg-card px-3 text-[16px] placeholder:text-muted-foreground/70 focus-visible:border-foreground focus-visible:outline-none';

function Field({ label, ne, hint, children }: { label: string; ne?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">
        {label} {ne && <span lang="ne" className="font-normal text-muted-foreground">{ne}</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={cn('flex justify-between', strong && 'text-base font-medium')}>
      <dt className={strong ? '' : 'text-muted-foreground'}>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
