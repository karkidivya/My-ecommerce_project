import { getSettings, whatsappLink, type ShopSettings } from '@/lib/settings';
import { getCategories, listProducts } from '@/lib/catalog';
import { normalizePopup, popupLiveNow, type PopupConfig } from '@/lib/popup';
import { cld } from '@/lib/image';
import { Header } from '@/components/shop/header';
import { Footer } from '@/components/shop/footer';
import { FloatingWhatsApp } from '@/components/shop/floating-whatsapp';
import { SitePopup } from '@/components/shop/site-popup';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  const popup = normalizePopup(s.popup);
  const live = popupLiveNow(popup);
  return (
    <>
      <Header s={s} categories={categories} />
      <main className="min-h-[60vh]">{children}</main>
      <Footer s={s} />
      {s.whatsapp && <FloatingWhatsApp href={whatsappLink(s.whatsapp, `Hi ${s.shopName}! I have a question.`)} />}
      {live && <Popup s={s} p={popup} />}
    </>
  );
}

/** Resolves the pop-up's picture and button link on the server. */
async function Popup({ s, p }: { s: ShopSettings; p: PopupConfig }) {
  let image = p.imageMode === 'custom' ? p.image : '';
  if (p.imageMode === 'newest') {
    const [newest] = await listProducts({ newArrivalDays: s.newArrivalDays, limit: 1 });
    image = newest?.image ?? '';
  }
  const href =
    p.buttonLink === 'whatsapp'
      ? whatsappLink(s.whatsapp, `Hi ${s.shopName}! I saw your message on the website.`)
      : p.buttonLink || undefined;
  return <SitePopup config={p} imageUrl={image ? cld(image, 720) : undefined} href={href} />;
}
