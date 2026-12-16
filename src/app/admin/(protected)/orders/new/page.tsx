import Link from 'next/link';
import { asc, eq } from 'drizzle-orm';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/lib/db';
import { products, productVariants } from '@/lib/db/schema';
import { getZones } from '@/lib/catalog';
import { variantLabel } from '@/lib/utils';
import { ManualOrderForm } from './manual-order-form';

export const dynamic = 'force-dynamic';

export default async function NewOrderPage() {
  const [zones, rows] = await Promise.all([
    getZones(true),
    db
      .select({
        id: productVariants.id,
        size: productVariants.size,
        color: productVariants.color,
        stock: productVariants.stock,
        name: products.name,
        price: products.price,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(eq(products.isActive, true))
      .orderBy(asc(products.name), asc(productVariants.sortOrder)),
  ]);

  return (
    <div>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Orders
      </Link>
      <h1 className="text-3xl">Add order</h1>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">
        For orders that came by WhatsApp, Viber, phone or in the shop — so stock and analytics stay correct.
      </p>
      <ManualOrderForm
        zones={zones.filter((z) => z.status === 'active').map((z) => ({ id: z.id, name: z.name, fee: z.fee }))}
        variants={rows.map((r) => ({
          id: r.id,
          label: `${r.name}${variantLabel(r.size, r.color) ? ` — ${variantLabel(r.size, r.color)}` : ''}`,
          stock: r.stock,
          price: r.price,
        }))}
      />
    </div>
  );
}
