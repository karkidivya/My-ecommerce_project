import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { CheckCircle2, Phone } from 'lucide-react';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { getSettings, telLink, whatsappLink } from '@/lib/settings';
import { PAYMENT_LABEL, STATUS_LABEL } from '@/lib/orders';
import { cld } from '@/lib/image';
import { cn, formatDateTime, formatPrice, variantLabel } from '@/lib/utils';
import { WhatsAppIcon } from '@/components/shop/chat-icons';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your order', robots: { index: false } };

const STEPS = ['pending', 'confirmed', 'delivered'] as const;

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [order, s] = await Promise.all([
    db.query.orders.findFirst({ where: eq(orders.id, id), with: { items: true } }),
    getSettings(),
  ]);
  if (!order) notFound();

  const stepIdx = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const qr =
    order.paymentMethod === 'esewa_qr'
      ? { url: s.esewaQrUrl, id: s.esewaId, name: 'eSewa' }
      : order.paymentMethod === 'khalti_qr'
        ? { url: s.khaltiQrUrl, id: s.khaltiId, name: 'Khalti' }
        : null;
  const waText = `Hi! I just placed order ${order.orderNumber} (${formatPrice(order.total)}). Name: ${order.customerName}`;

  return (
    <div className="mx-auto max-w-xl px-5 pt-10 sm:px-6">
      {isNew && (
        <div className="mb-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-success" strokeWidth={1.3} />
          <h1 className="mt-3 text-4xl">Thank you, {order.customerName.split(' ')[0]}!</h1>
          <p lang="ne" className="text-sm text-muted-foreground">धन्यवाद! तपाईंको अर्डर प्राप्त भयो।</p>
          <p className="mt-3 text-sm text-muted-foreground">
            We’ll call <strong className="text-foreground">{order.phone}</strong> shortly to confirm your delivery time.
          </p>
        </div>
      )}

      <div className="border bg-card p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="eyebrow">Order</p>
            <p className="font-serif text-2xl">{order.orderNumber}</p>
            <p className="text-xs text-muted-foreground">{formatDateTime(order.createdAt)}</p>
          </div>
          <span
            className={cn(
              'px-2.5 py-1 text-xs font-medium',
              order.status === 'cancelled' || order.status === 'returned' ? 'bg-muted' : 'bg-foreground text-background'
            )}
          >
            {STATUS_LABEL[order.status] === 'New' ? 'Received' : STATUS_LABEL[order.status]}
          </span>
        </div>

        {stepIdx >= 0 && (
          <ol className="mt-5 grid grid-cols-3 gap-1 text-[11px] text-muted-foreground">
            {['Received', 'Confirmed', 'Delivered'].map((l, i) => (
              <li key={l}>
                <div className={cn('h-1', i <= stepIdx ? 'bg-foreground' : 'bg-muted')} />
                <p className={cn('mt-1.5', i <= stepIdx && 'text-foreground')}>{l}</p>
              </li>
            ))}
          </ol>
        )}

        <ul className="mt-5 divide-y border-y">
          {order.items.map((i) => (
            <li key={i.id} className="flex gap-3 py-3">
              <div className="h-16 w-12 shrink-0 overflow-hidden bg-secondary">
                {i.image && <img src={cld(i.image, 120)} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1 text-sm">
                <p>{i.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {variantLabel(i.size, i.color)} {i.quantity > 1 && `× ${i.quantity}`}
                </p>
              </div>
              <p className="text-sm">{formatPrice(i.unitPrice * i.quantity)}</p>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Delivery · {order.zoneName}</dt><dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}</dd></div>
          <div className="flex justify-between border-t pt-2 text-base font-medium"><dt>Total to pay</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>

        <div className="mt-5 space-y-1 bg-secondary p-4 text-sm">
          <p><span className="text-muted-foreground">Payment:</span> {PAYMENT_LABEL[order.paymentMethod]}</p>
          <p><span className="text-muted-foreground">Deliver to:</span> {order.address}, {order.zoneName}</p>
          {order.tryAtHome && <p className="font-medium text-accent">Try at home — pay only for what you keep.</p>}
        </div>

        {qr?.url && order.status !== 'cancelled' && (
          <div className="mt-5 text-center">
            <p className="text-sm font-medium">{qr.name} QR</p>
            <p className="text-xs text-muted-foreground">Scan at delivery{qr.id ? ` · ${qr.name} ID ${qr.id}` : ''}</p>
            <img src={cld(qr.url, 480)} alt={`${qr.name} QR code`} className="mx-auto mt-3 w-56 border bg-white p-2" loading="lazy" />
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <a href={whatsappLink(s.whatsapp, waText)} className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
          <WhatsAppIcon className="h-5 w-5" /> Message us on WhatsApp
        </a>
        <a href={telLink(s.phone)} className="flex h-12 items-center justify-center gap-2 border border-foreground text-sm font-medium">
          <Phone className="h-4 w-4" /> Call {s.phone}
        </a>
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">Bookmark this page to check your order status.</p>
    </div>
  );
}
