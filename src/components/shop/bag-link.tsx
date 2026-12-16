'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useBag, bagCount, useHydrated } from '@/lib/cart/store';

export function BagLink() {
  const items = useBag((s) => s.items);
  const count = useHydrated() ? bagCount(items) : 0;

  return (
    <Link href="/bag" className="relative -mr-2 p-2" aria-label={`Bag, ${count} items`}>
      <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-medium text-accent-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}
