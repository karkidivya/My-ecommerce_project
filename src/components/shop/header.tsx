import Link from 'next/link';
import { MapPin, Phone } from 'lucide-react';
import type { ShopSettings } from '@/lib/settings';
import { telLink } from '@/lib/settings';
import type { Category } from '@/lib/db/schema';
import { BagLink } from './bag-link';
import { Logo } from './logo';

export function Header({ s, categories }: { s: ShopSettings; categories: Category[] }) {
  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      {s.announcement && (
        <p className="bg-foreground px-4 py-2 text-center text-[11px] tracking-wide text-background">
          {s.announcement}
        </p>
      )}

      {/* Contact is always one tap away */}
      <div className="flex items-center justify-between border-b px-4 py-1.5 text-[11px] text-muted-foreground sm:px-6">
        <a href={telLink(s.phone)} className="flex items-center gap-1.5 font-medium text-foreground">
          <Phone className="h-3 w-3" />
          {s.phone}
        </a>
        <a href={s.mapUrl} target="_blank" rel="noopener" className="flex items-center gap-1.5">
          <MapPin className="h-3 w-3" />
          {s.address.split(',').slice(-2).join(',').trim() || s.address}
        </a>
      </div>

      <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between px-4 sm:h-[84px] sm:px-6">
        <Link href="/" aria-label={`${s.shopName} home`}>
          <Logo name={s.shopName} />
        </Link>
        <BagLink />
      </div>

      <nav className="border-b">
        <ul className="no-scrollbar mx-auto flex max-w-6xl gap-6 overflow-x-auto whitespace-nowrap px-4 text-[12px] uppercase tracking-[0.14em] sm:px-6">
          <li>
            <Link href="/new" className="block py-2.5 text-accent">
              New In
            </Link>
          </li>
          <li>
            <Link href="/virtual" className="block py-2.5">
              Virtual shop
            </Link>
          </li>
          <li>
            <Link href="/shop" className="block py-2.5">
              Shop All
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={`/shop?c=${c.slug}`} className="block py-2.5">
                {c.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/help" className="block py-2.5 text-muted-foreground">
              Help
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
