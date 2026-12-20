'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { logout } from './logout-action';

const NAV = [
  { href: '/admin', label: 'Home' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/stock', label: 'Stock' },
  { href: '/admin/analytics', label: 'Analytics' },
  { href: '/admin/zones', label: 'Delivery areas' },
  { href: '/admin/categories', label: 'Categories' },
  { href: '/admin/settings', label: 'Settings' },
];

export function AdminNav() {
  const path = usePathname();
  const active = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));
  return (
    <header className="sticky top-0 z-30 border-b bg-background">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-3 sm:px-6">
        <Link href="/admin" className="font-serif text-xl font-semibold uppercase tracking-[0.16em]">
          Serin Charm <span className="font-sans text-[10px] font-normal tracking-widest text-muted-foreground">admin</span>
        </Link>
        <div className="flex items-center gap-4 text-xs">
          <Link href="/" target="_blank" className="text-muted-foreground">View shop ↗</Link>
          <form action={logout}>
            <button className="text-muted-foreground">Log out</button>
          </form>
        </div>
      </div>
      <nav className="no-scrollbar mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 pb-2 sm:px-5">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={cn(
              'shrink-0 rounded-sm px-3 py-1.5 text-[13px]',
              active(n.href) ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted'
            )}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
