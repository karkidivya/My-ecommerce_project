import Link from 'next/link';
import { Clock, MapPin, Phone } from 'lucide-react';
import type { ShopSettings } from '@/lib/settings';
import { telLink, viberLink, whatsappLink } from '@/lib/settings';
import { WhatsAppIcon, ViberIcon } from './chat-icons';
import { LogoFull } from './logo';

export function Footer({ s }: { s: ShopSettings }) {
  const socials = [
    { href: s.facebookUrl, label: 'Facebook' },
    { href: s.instagramUrl, label: 'Instagram' },
    { href: s.tiktokUrl, label: 'TikTok' },
  ].filter((x) => x.href);

  return (
    <footer className="mt-16 bg-foreground text-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <LogoFull name={s.shopName} lazy className="w-44 rounded-xl sm:w-60 sm:rounded-2xl" />
          <p className="mt-4 text-sm leading-relaxed text-background/70">{s.tagline}</p>
        </div>

        <div className="space-y-3 text-sm">
          <p className="eyebrow !text-background/50">Visit or call</p>
          <a href={s.mapUrl} target="_blank" rel="noopener" className="flex gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {s.address}
              {s.addressNe && (
                <span lang="ne" className="block text-background/60">
                  {s.addressNe}
                </span>
              )}
              <span className="mt-0.5 block text-xs underline underline-offset-4 text-background/60">Open in Maps</span>
            </span>
          </a>
          <a href={telLink(s.phone)} className="flex items-center gap-2.5">
            <Phone className="h-4 w-4" /> {s.phone}
          </a>
          <p className="flex items-center gap-2.5 text-background/70">
            <Clock className="h-4 w-4" /> {s.hours}
          </p>
          <div className="flex gap-2 pt-1">
            <a href={whatsappLink(s.whatsapp)} className="btn h-9 bg-background/10 px-4 text-xs hover:bg-background/20">
              <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </a>
            <a href={viberLink(s.viber)} className="btn h-9 bg-background/10 px-4 text-xs hover:bg-background/20">
              <ViberIcon className="h-4 w-4" /> Viber
            </a>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <p className="eyebrow !text-background/50">Shop</p>
          <Link href="/new" className="block">New arrivals</Link>
          <Link href="/shop" className="block">All clothing</Link>
          <Link href="/help#delivery" className="block">Delivery areas</Link>
          <Link href="/help#try" className="block">Try at home</Link>
          <Link href="/help#exchange" className="block">Exchange &amp; returns</Link>
          {socials.length > 0 && (
            <div className="flex gap-4 pt-3 text-background/70">
              {socials.map((x) => (
                <a key={x.label} href={x.href} target="_blank" rel="noopener" className="underline-offset-4 hover:underline">
                  {x.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col items-center justify-between gap-1.5 border-t border-background/10 px-5 py-4 text-center text-[11px] text-background/50 sm:flex-row sm:px-8">
        <p>© {new Date().getFullYear()} {s.shopName} · Gaighat, Udayapur, Nepal</p>
        <p>
          Created by <span className="font-medium text-background/80">Serin Charm Tech</span> · 2026
        </p>
      </div>
    </footer>
  );
}
