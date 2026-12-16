import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/lib/db';
import { products, productVariants } from '@/lib/db/schema';
import { getCategories } from '@/lib/catalog';
import { Flash } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';
import { ProductForm } from '../product-form';
import { deleteProduct } from '../actions';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ err?: string }>;
}) {
  const { id } = await params;
  const { err } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p, categories] = await Promise.all([
    db.query.products.findFirst({
      where: eq(products.id, id),
      with: { variants: { orderBy: [asc(productVariants.sortOrder)] } },
    }),
    getCategories(),
  ]);
  if (!p) notFound();

  return (
    <div>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Products
      </Link>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-3xl">{p.name}</h1>
        <Link href={`/p/${p.slug}`} target="_blank" className="shrink-0 text-xs underline underline-offset-4">View in shop ↗</Link>
      </div>
      <Flash err={err} />
      <ProductForm product={p} variants={p.variants} categories={categories} />

      <form action={deleteProduct.bind(null, p.id)} className="mt-10 border-t pt-6">
        <p className="mb-2 text-sm text-muted-foreground">
          Tip: untick “Show in shop” to hide a sold-out design instead of deleting it — sales history stays intact either way.
        </p>
        <SubmitButton variant="danger" confirm={`Delete “${p.name}” permanently?`}>Delete product</SubmitButton>
      </form>
    </div>
  );
}
