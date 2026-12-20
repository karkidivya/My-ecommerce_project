import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Crown, MapPin, Phone } from 'lucide-react';
import { getCustomer, isVip } from '@/lib/customers';
import { CHANNEL_LABEL } from '@/lib/orders';
import { telLink, whatsappLink } from '@/lib/settings';
import { cld } from '@/lib/image';
import { formatDateTime, formatPrice, timeAgo, variantLabel } from '@/lib/utils';
import { Card } from '@/components/admin/form';
import { StatusBadge } from '@/components/admin/status-badge';
import { WhatsAppIcon } from '@/components/shop/chat-icons';

export const dynamic = 'force-dynamic';

export default async function CustomerPage({ params }: { params: Promise<{ phone: string }> }) {
  const { phone } = await params;
  if (!/^9[678]\d{8}$/.test(phone)) notFound();
  const data = await getCustomer(phone);
  if (!data) notFound();
  const { summary: c, history, addresses } = data;

  // Everything they kept, newest first, one line per product/size/colour.
  const bought = new Map<string, { name: string; variant: string; qty: number; image: string | null }>();
  for (const o of history) {
    if (o.status !== 'delivered' && o.status !== 'returned') continue;
    for (const it of o.items) {
      const kept = it.quantity - it.returnedQty;
      if (kept <= 0) continue;
      const key = `${it.productName}|${it.size}|${it.color}`;
      const prev = bought.get(key);
      if (prev) prev.qty += kept;
      else bought.set(key, { name: it.productName, variant: variantLabel(it.size, it.color), qty: kept, image: it.image });
    }
  }

  return (
    <div className="space-y-4">
      <Link href="/admin/customers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Customers
      </Link>

      <section className="rounded-2xl border bg-card p-5">
        <div className="flex items-start gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-secondary font-serif text-2xl">
            {(c.name || '?').trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-3xl leading-tight">
              <span className="truncate">{c.name}</span>
              {isVip(c) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-sans text-[11px] font-semibold uppercase tracking-wide text-amber-900">
                  <Crown className="h-3 w-3" /> VIP
                </span>
              )}
            </h1>
            <p className="text-sm text-muted-foreground">
              {c.phone} · customer since {formatDateTime(c.firstAt).split(',')[0]}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a href={telLink(c.phone)} className="btn btn-dark h-11 text-sm">
            <Phone className="h-4 w-4" /> Call
          </a>
          <a href={whatsappLink(`977${c.phone}`, `Namaste ${c.name}!`)} target="_blank" rel="noopener" className="btn btn-whatsapp h-11 text-sm">
            <WhatsAppIcon className="h-4 w-4" /> WhatsApp
          </a>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <Fact label="Orders" value={String(c.orders)} />
          <Fact label="Delivered" value={String(c.delivered)} />
          <Fact label="Kept value" value={formatPrice(c.spent)} />
          <Fact label="Try at home" value={`${c.tryAtHome} time${c.tryAtHome === 1 ? '' : 's'}`} />
        </dl>
        {c.cancelled > 0 && <p className="mt-3 text-xs text-muted-foreground">{c.cancelled} cancelled order{c.cancelled === 1 ? '' : 's'} not counted.</p>}
      </section>

      <div className="grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
        <Card title="Delivery addresses">
          <ul className="space-y-2.5 text-sm">
            {addresses.map((a) => (
              <li key={`${a.area}|${a.address}`} className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>
                  <span className="font-medium">{a.area}</span>
                  <span className="block text-muted-foreground">{a.address}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="What they kept">
          {bought.size === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing delivered yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {[...bought.values()].map((b) => (
                <li key={`${b.name}|${b.variant}`} className="flex items-center gap-3 py-2">
                  {b.image ? (
                    <img src={cld(b.image, 80)} alt="" className="h-10 w-8 shrink-0 rounded object-cover" loading="lazy" />
                  ) : (
                    <span className="h-10 w-8 shrink-0 rounded bg-secondary" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{b.name}</span>
                    {b.variant && <span className="text-xs text-muted-foreground">{b.variant}</span>}
                  </span>
                  <span className="tabular-nums text-muted-foreground">×{b.qty}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title={`Orders (${history.length})`}>
        <ul className="divide-y">
          {history.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium">
                    #{o.orderNumber} · {formatPrice(o.total)}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {timeAgo(o.createdAt)} · {o.items.reduce((n, it) => n + it.quantity, 0)} item(s) · {CHANNEL_LABEL[o.channel]}
                    {o.tryAtHome ? ' · try at home' : ''}
                  </span>
                </span>
                <StatusBadge status={o.status} />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium tabular-nums">{value}</dd>
    </div>
  );
}
