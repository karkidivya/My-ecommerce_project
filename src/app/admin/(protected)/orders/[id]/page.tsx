import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { ArrowLeft, MapPin, Phone, Shirt } from 'lucide-react';
import { db } from '@/lib/db';
import { orders, type OrderStatus } from '@/lib/db/schema';
import { CHANNEL_LABEL, nextStatuses, PAYMENT_LABEL, SOURCE_LABEL } from '@/lib/orders';
import { telLink, whatsappLink } from '@/lib/settings';
import { cld } from '@/lib/image';
import { formatDateTime, formatPrice, variantLabel } from '@/lib/utils';
import { StatusBadge } from '@/components/admin/status-badge';
import { SubmitButton } from '@/components/admin/ui';
import { Card, Flash, inputCls } from '@/components/admin/form';
import { WhatsAppIcon } from '@/components/shop/chat-icons';
import { changeStatus, saveNote, setReturned, togglePaid } from '../actions';

export const dynamic = 'force-dynamic';

const ACTION: Record<OrderStatus, { label: string; variant: 'primary' | 'outline' | 'danger'; confirm?: string }> = {
  confirmed: { label: 'Confirm order', variant: 'primary' },
  delivered: { label: 'Mark delivered', variant: 'primary' },
  returned: {
    label: 'Whole order returned',
    variant: 'danger',
    confirm: 'Mark the whole order as returned? All items go back into stock.',
  },
  cancelled: { label: 'Cancel order', variant: 'danger', confirm: 'Cancel this order? Items go back into stock.' },
  pending: { label: 'Back to New', variant: 'outline' },
};

export default async function OrderDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ err?: string }>;
}) {
  const { id } = await params;
  const { err } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await db.query.orders.findFirst({ where: eq(orders.id, id), with: { items: true } });
  if (!o) notFound();

  const next = nextStatuses(o.status);
  // Primary forward action first.
  next.sort((a, b) => (ACTION[a].variant === 'primary' ? -1 : 0) - (ACTION[b].variant === 'primary' ? -1 : 0));
  const kept = o.items.reduce((s, i) => s + i.unitPrice * (i.quantity - i.returnedQty), 0);
  const anyReturned = o.items.some((i) => i.returnedQty > 0);
  const waPhone = `977${o.phone}`;

  return (
    <div className="space-y-4">
      <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl">{o.orderNumber}</h1>
          <p className="text-xs text-muted-foreground">
            {formatDateTime(o.createdAt)} · {CHANNEL_LABEL[o.channel]}
            {o.source && ` · found us on ${SOURCE_LABEL[o.source]}`}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {o.tryAtHome && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-900">
              <Shirt className="h-3 w-3" /> Try at home
            </span>
          )}
          <StatusBadge status={o.status} />
        </div>
      </div>

      <Flash err={err} />

      {next.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {next.map((s) => (
            <form key={s} action={changeStatus.bind(null, o.id)}>
              <input type="hidden" name="status" value={s} />
              <SubmitButton variant={ACTION[s].variant} confirm={ACTION[s].confirm}>
                {ACTION[s].label}
              </SubmitButton>
            </form>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Customer">
          <Link href={`/admin/customers/${o.phone}`} className="text-lg font-medium underline-offset-4 hover:underline">{o.customerName}</Link>
          <p className="mt-1 flex items-start gap-2 text-sm">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            {o.address}, {o.zoneName}
          </p>
          {o.notes && <p className="mt-3 rounded-sm bg-amber-50 p-2.5 text-sm">“{o.notes}”</p>}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <a href={telLink(o.phone)} className="flex h-10 items-center justify-center gap-2 border border-foreground text-sm">
              <Phone className="h-4 w-4" /> {o.phone}
            </a>
            <a
              href={whatsappLink(waPhone, `Namaste ${o.customerName.split(' ')[0]}! This is about your order ${o.orderNumber}.`)}
              className="flex h-10 items-center justify-center gap-2 bg-whatsapp text-sm text-white"
            >
              <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        </Card>

        <Card title="Payment">
          <p className="text-sm">{PAYMENT_LABEL[o.paymentMethod]}</p>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Items</dt><dd>{formatPrice(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>{o.deliveryFee ? formatPrice(o.deliveryFee) : 'Free'}</dd></div>
            <div className="flex justify-between border-t pt-1.5 font-medium"><dt>Order total</dt><dd>{formatPrice(o.total)}</dd></div>
            {anyReturned && (
              <div className="flex justify-between font-medium text-accent">
                <dt>To collect (kept items + delivery)</dt>
                <dd>{formatPrice(kept + o.deliveryFee)}</dd>
              </div>
            )}
          </dl>
          <form action={togglePaid.bind(null, o.id)} className="mt-4">
            <SubmitButton variant={o.isPaid ? 'outline' : 'primary'} className="w-full">
              {o.isPaid ? '✓ Paid — tap to undo' : 'Mark payment received'}
            </SubmitButton>
          </form>
        </Card>
      </div>

      <Card title="Items">
        <ul className="divide-y">
          {o.items.map((i) => (
            <li key={i.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <div className="h-16 w-12 shrink-0 overflow-hidden bg-secondary">
                {i.image && <img src={cld(i.image, 120)} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{i.productName}</p>
                <p className="text-muted-foreground">
                  {variantLabel(i.size, i.color) || 'One size'} · {formatPrice(i.unitPrice)} × {i.quantity}
                </p>
                {i.returnedQty > 0 && (
                  <p className="text-xs font-medium text-rose-700">{i.returnedQty} returned</p>
                )}
              </div>
              {o.status === 'delivered' && (
                <form action={setReturned.bind(null, o.id, i.id)} className="flex items-center gap-1.5 self-center">
                  <label className="text-xs text-muted-foreground" htmlFor={`r-${i.id}`}>Returned</label>
                  <select id={`r-${i.id}`} name="qty" defaultValue={i.returnedQty} className="h-9 rounded-sm border bg-card px-1.5 text-sm">
                    {Array.from({ length: i.quantity + 1 }, (_, n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <SubmitButton variant="outline" className="h-9 px-2.5 text-xs">Save</SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
        {o.status === 'delivered' && (
          <p className="mt-3 text-xs text-muted-foreground">
            Try-at-home or exchange: set how many of each item came back. Stock updates automatically.
          </p>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Private note">
          <form action={saveNote.bind(null, o.id)} className="space-y-2">
            <textarea name="adminNote" rows={3} defaultValue={o.adminNote ?? ''} placeholder="e.g. Deliver after 5pm, wants blue instead" className={`${inputCls} h-auto py-2`} />
            <SubmitButton variant="outline">Save note</SubmitButton>
          </form>
        </Card>
        <Card title="Timeline">
          <ul className="space-y-1.5 text-sm">
            <li>Placed · {formatDateTime(o.createdAt)}</li>
            {o.confirmedAt && <li>Confirmed · {formatDateTime(o.confirmedAt)}</li>}
            {o.deliveredAt && <li>Delivered · {formatDateTime(o.deliveredAt)}</li>}
            {o.returnedAt && <li>Returned · {formatDateTime(o.returnedAt)}</li>}
            {o.cancelledAt && <li>Cancelled · {formatDateTime(o.cancelledAt)}</li>}
          </ul>
          <Link href={`/order/${o.id}`} target="_blank" className="mt-3 inline-block text-xs underline underline-offset-4">
            Customer’s order page ↗
          </Link>
        </Card>
      </div>
    </div>
  );
}
