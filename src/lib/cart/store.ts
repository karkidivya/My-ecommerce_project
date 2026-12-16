'use client';

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface BagItem {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  size: string;
  color: string;
  image: string | null;
  price: number; // paisa
  quantity: number;
  maxStock: number;
}

interface BagStore {
  items: BagItem[];
  add: (item: BagItem) => void;
  setQty: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}

export const useBag = create<BagStore>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) => {
        const existing = get().items.find((i) => i.variantId === item.variantId);
        if (existing) {
          set({
            items: get().items.map((i) =>
              i.variantId === item.variantId
                ? { ...i, quantity: Math.min(i.quantity + item.quantity, item.maxStock), maxStock: item.maxStock }
                : i
            ),
          });
        } else {
          set({ items: [...get().items, item] });
        }
      },
      setQty: (variantId, quantity) => {
        if (quantity <= 0) return get().remove(variantId);
        set({
          items: get().items.map((i) =>
            i.variantId === variantId ? { ...i, quantity: Math.min(quantity, i.maxStock) } : i
          ),
        });
      },
      remove: (variantId) => set({ items: get().items.filter((i) => i.variantId !== variantId) }),
      clear: () => set({ items: [] }),
    }),
    { name: 'pahiran-bag' }
  )
);

export const bagCount = (items: BagItem[]) => items.reduce((s, i) => s + i.quantity, 0);
export const bagSubtotal = (items: BagItem[]) => items.reduce((s, i) => s + i.price * i.quantity, 0);

const noop = () => () => {};
/** false during SSR + hydration, true after — the bag lives in localStorage. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
