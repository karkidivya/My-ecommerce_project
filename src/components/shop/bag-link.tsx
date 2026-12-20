'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useBag, bagCount, useHydrated } from '@/lib/cart/store';

/** Cart button. `compact` = icon only (the virtual shop's crowded top bar). */
export function BagLink({ compact = false }: { compact?: boolean }) {
  const items = useBag((s) => s.items);
  const count = useHydrated() ? bagCount(items) : 0;

  if (compact) {
    return (
      <Link href="/bag" className="relative -mr-2 p-2" aria-label={`Cart, ${count} items`}>
        <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
        {count > 0 && (
          <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-medium text-accent-foreground">
            {count}
          </span>
        )}
      </Link>
    );
  }

  return (
    <Link
      href="/bag"
      className="relative flex h-10 items-center gap-1.5 rounded-full border border-foreground/15 pl-3 pr-3.5 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors hover:border-foreground"
      aria-label={`Cart, ${count} items`}
    >
      <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
      Cart
      {count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold tracking-normal text-accent-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}
