import { getSettings, whatsappLink } from '@/lib/settings';
import { getCategories } from '@/lib/catalog';
import { Header } from '@/components/shop/header';
import { Footer } from '@/components/shop/footer';
import { FloatingWhatsApp } from '@/components/shop/floating-whatsapp';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  return (
    <>
      <Header s={s} categories={categories} />
      <main className="min-h-[60vh]">{children}</main>
      <Footer s={s} />
      {s.whatsapp && <FloatingWhatsApp href={whatsappLink(s.whatsapp, `Hi ${s.shopName}! I have a question.`)} />}
    </>
  );
}
