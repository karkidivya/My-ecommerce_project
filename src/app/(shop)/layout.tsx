import { getSettings } from '@/lib/settings';
import { getCategories } from '@/lib/catalog';
import { Header } from '@/components/shop/header';
import { Footer } from '@/components/shop/footer';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  return (
    <>
      <Header s={s} categories={categories} />
      <main className="min-h-[60vh]">{children}</main>
      <Footer s={s} />
    </>
  );
}
