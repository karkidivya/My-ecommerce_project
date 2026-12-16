import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getCategories } from '@/lib/catalog';
import { Flash } from '@/components/admin/form';
import { ProductForm } from '../product-form';

export const dynamic = 'force-dynamic';

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  const categories = await getCategories();
  return (
    <div>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Products
      </Link>
      <h1 className="mb-4 text-3xl">New product</h1>
      <Flash err={err} />
      <ProductForm categories={categories} />
    </div>
  );
}
