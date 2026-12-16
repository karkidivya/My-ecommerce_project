import type { Metadata } from 'next';
import { Phone } from 'lucide-react';
import { getSettings, telLink, whatsappLink } from '@/lib/settings';
import { getZones } from '@/lib/catalog';
import { formatPrice } from '@/lib/utils';
import { PolicyList } from '@/components/shop/policy-list';
import { Ne } from '@/components/shop/ne';
import { WhatsAppIcon } from '@/components/shop/chat-icons';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Delivery, try at home & exchange' };

export default async function HelpPage() {
  const [s, zones] = await Promise.all([getSettings(), getZones()]);
  const active = zones.filter((z) => z.status === 'active');
  const soon = zones.filter((z) => z.status === 'coming_soon');

  return (
    <div className="mx-auto max-w-2xl px-5 pt-8 sm:px-6">
      <h1 className="text-4xl">How we work</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        A small local shop — every order is delivered by the owner personally.
      </p>

      <Section id="delivery" title="Delivery areas" ne="डेलिभरी क्षेत्र">
        <div className="divide-y border bg-card">
          {active.map((z) => (
            <div key={z.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span>
                {z.name} {z.nameNe && <Ne className="text-xs">{z.nameNe}</Ne>}
                <span className="block text-xs text-muted-foreground">{z.eta}</span>
              </span>
              <span className="font-medium">{z.fee === 0 ? 'Free' : formatPrice(z.fee)}</span>
            </div>
          ))}
        </div>
        {s.freeDeliveryAbove > 0 && (
          <p className="mt-2 text-sm">Free delivery on orders above Rs {s.freeDeliveryAbove.toLocaleString('en-IN')}.</p>
        )}
        {soon.length > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            Coming soon: {soon.map((z) => z.name).join(', ')}. Message us — we may still be able to help.
          </p>
        )}
      </Section>

      <Section id="try" title="Try at home" ne="घरमै लगाएर हेर्नुहोस्">
        <PolicyList text={s.tryAtHomePolicy} />
      </Section>

      <Section id="exchange" title="Exchange & returns" ne="साटफेर र फिर्ता">
        <PolicyList text={s.exchangePolicy} />
      </Section>

      <Section id="payment" title="Payment" ne="भुक्तानी">
        <PolicyList
          text={[
            'Cash on delivery — pay when you receive your order.',
            'eSewa or Khalti — scan our QR code at your door.',
            'No advance payment needed.',
          ].join('\n')}
        />
      </Section>

      <div className="mt-10 grid gap-2 sm:grid-cols-2">
        <a href={telLink(s.phone)} className="flex h-12 items-center justify-center gap-2 bg-foreground text-sm font-medium text-background">
          <Phone className="h-4 w-4" /> Call {s.phone}
        </a>
        <a href={whatsappLink(s.whatsapp, 'Hi! I have a question.')} className="flex h-12 items-center justify-center gap-2 bg-whatsapp text-sm font-medium text-white">
          <WhatsAppIcon className="h-5 w-5" /> WhatsApp us
        </a>
      </div>
    </div>
  );
}

function Section({ id, title, ne, children }: { id: string; title: string; ne: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-40 pt-10">
      <h2 className="mb-4 border-b pb-2 text-2xl">
        {title} <Ne className="text-sm">{ne}</Ne>
      </h2>
      {children}
    </section>
  );
}
