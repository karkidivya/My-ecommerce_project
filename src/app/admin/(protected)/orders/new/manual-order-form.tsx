'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { CHANNEL_LABEL, PAYMENT_LABEL, SOURCE_LABEL } from '@/lib/order-labels';
import { formatPrice } from '@/lib/utils';
import { F, inputCls } from '@/components/admin/form';
import { createManualOrder } from '../actions';

type Channel = keyof typeof CHANNEL_LABEL;
type Source = keyof typeof SOURCE_LABEL;
type Pay = keyof typeof PAYMENT_LABEL;

interface Props {
  zones: { id: string; name: string; fee: number }[];
  variants: { id: string; label: string; stock: number; price: number }[];
}

export function ManualOrderForm({ zones, variants }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [lines, setLines] = useState<{ variantId: string; quantity: number }[]>([{ variantId: '', quantity: 1 }]);
  const [f, setF] = useState({
    customerName: '',
    phone: '',
    zoneId: zones[0]?.id ?? '',
    address: '',
    notes: '',
    channel: 'whatsapp' as Channel,
    source: '' as Source | '',
    paymentMethod: 'cod' as Pay,
    tryAtHome: false,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const subtotal = lines.reduce((s, l) => s + (variants.find((v) => v.id === l.variantId)?.price ?? 0) * l.quantity, 0);
  const fee = zones.find((z) => z.id === f.zoneId)?.fee ?? 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const items = lines.filter((l) => l.variantId);
    if (!items.length) return setError('Add at least one item');
    start(async () => {
      const res = await createManualOrder({ ...f, source: f.source || null, items });
      if (!res.ok) return setError(res.error);
      router.push(`/admin/orders/${res.id}`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <section className="space-y-3 rounded-sm border bg-card p-4">
        <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Items</p>
        {lines.map((l, idx) => (
          <div key={idx} className="flex gap-2">
            <select
              value={l.variantId}
              onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, variantId: e.target.value } : x)))}
              className={`${inputCls} flex-1`}
            >
              <option value="">Choose item…</option>
              {variants.map((v) => (
                <option key={v.id} value={v.id} disabled={v.stock <= 0}>
                  {v.label} · {formatPrice(v.price)} ({v.stock} left)
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={20}
              value={l.quantity}
              onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x)))}
              className={`${inputCls} w-16`}
              aria-label="Quantity"
            />
            <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== idx))} className="px-1 text-muted-foreground" aria-label="Remove">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setLines([...lines, { variantId: '', quantity: 1 }])} className="inline-flex items-center gap-1 text-sm">
          <Plus className="h-4 w-4" /> Another item
        </button>
      </section>

      <section className="grid gap-3 rounded-sm border bg-card p-4 sm:grid-cols-2">
        <F label="Customer name"><input required value={f.customerName} onChange={(e) => set('customerName', e.target.value)} className={inputCls} /></F>
        <F label="Phone"><input required type="tel" inputMode="numeric" value={f.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls} placeholder="98XXXXXXXX" /></F>
        <F label="Delivery area">
          <select value={f.zoneId} onChange={(e) => set('zoneId', e.target.value)} className={inputCls}>
            {zones.map((z) => <option key={z.id} value={z.id}>{z.name} ({z.fee ? formatPrice(z.fee) : 'free'})</option>)}
          </select>
        </F>
        <F label="Address"><input required value={f.address} onChange={(e) => set('address', e.target.value)} className={inputCls} /></F>
        <F label="Order came by">
          <select value={f.channel} onChange={(e) => set('channel', e.target.value as Channel)} className={inputCls}>
            {Object.entries(CHANNEL_LABEL).filter(([k]) => k !== 'website').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </F>
        <F label="Found us on">
          <select value={f.source} onChange={(e) => set('source', e.target.value as Source | '')} className={inputCls}>
            <option value="">Don’t know</option>
            {Object.entries(SOURCE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </F>
        <F label="Payment">
          <select value={f.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value as Pay)} className={inputCls}>
            {Object.entries(PAYMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </F>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" checked={f.tryAtHome} onChange={(e) => set('tryAtHome', e.target.checked)} className="accent-foreground" />
          Try at home
        </label>
        <F label="Notes" className="sm:col-span-2"><input value={f.notes} onChange={(e) => set('notes', e.target.value)} className={inputCls} /></F>
      </section>

      <div className="flex items-center justify-between rounded-sm border bg-card p-4">
        <p className="text-sm">
          Total <strong className="ml-1 text-base">{formatPrice(subtotal + fee)}</strong>
          <span className="ml-1 text-xs text-muted-foreground">incl. delivery</span>
        </p>
        <button disabled={pending} className="inline-flex h-10 items-center gap-2 bg-foreground px-5 text-sm font-medium text-background disabled:opacity-60">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Save order
        </button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
