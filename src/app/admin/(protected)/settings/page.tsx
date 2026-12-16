import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { settings as settingsTable } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { DEFAULT_SETTINGS, getSettings, type ShopSettings } from '@/lib/settings';
import { Card, F, Flash, PageTitle, inputCls } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

const NUMERIC: (keyof ShopSettings)[] = ['newArrivalDays', 'tryAtHomeMaxItems', 'freeDeliveryAbove'];

async function saveSettings(formData: FormData) {
  'use server';
  await requireAdmin();
  const data: Record<string, string | number> = {};
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof ShopSettings)[]) {
    const v = formData.get(k);
    if (v === null) continue;
    data[k] = NUMERIC.includes(k) ? Math.max(0, Math.floor(Number(v) || 0)) : String(v).trim();
  }
  for (const k of ['whatsapp', 'viber'] as const) {
    if (typeof data[k] === 'string') {
      let n = (data[k] as string).replace(/\D/g, '');
      if (/^9[678]\d{8}$/.test(n)) n = `977${n}`; // add Nepal code if missing
      data[k] = n;
    }
  }
  await db
    .insert(settingsTable)
    .values({ id: 1, data })
    .onConflictDoUpdate({ target: settingsTable.id, set: { data, updatedAt: sql`now()` } });
  revalidatePath('/', 'layout');
  redirect('/admin/settings?ok=Settings%20saved');
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const s = await getSettings();
  const t = (k: keyof ShopSettings, label: string, hint?: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <F label={label} hint={hint}>
      <input name={k} defaultValue={String(s[k] ?? '')} className={inputCls} {...props} />
    </F>
  );
  const area = (k: keyof ShopSettings, label: string, hint?: string) => (
    <F label={label} hint={hint} className="sm:col-span-2">
      <textarea name={k} rows={5} defaultValue={String(s[k] ?? '')} className={`${inputCls} h-auto py-2`} />
    </F>
  );

  return (
    <form action={saveSettings} className="space-y-4">
      <PageTitle>Settings</PageTitle>
      <Flash ok={ok} />

      <Card title="Contact (shown on every page)">
        <div className="grid gap-3 sm:grid-cols-2">
          {t('phone', 'Phone number', 'Shown in the header — customers tap to call.', { inputMode: 'tel' })}
          {t('hours', 'Opening hours')}
          {t('whatsapp', 'WhatsApp number', 'With or without 977, e.g. 98XXXXXXXX', { inputMode: 'tel' })}
          {t('viber', 'Viber number', 'With or without 977', { inputMode: 'tel' })}
          {t('address', 'Shop address')}
          {t('addressNe', 'Address in Nepali', undefined, { lang: 'ne' })}
          {t('mapUrl', 'Google Maps link', 'Open your shop in Google Maps → Share → Copy link')}
        </div>
      </Card>

      <Card title="Brand">
        <div className="grid gap-3 sm:grid-cols-2">
          {t('shopName', 'Shop name')}
          {t('announcement', 'Top banner text')}
          {t('tagline', 'Tagline')}
          {t('taglineNe', 'Tagline in Nepali', undefined, { lang: 'ne' })}
          {t('heroImage', 'Homepage photo link (optional)', 'A wide photo for the top of the homepage.')}
          {t('facebookUrl', 'Facebook page link')}
          {t('instagramUrl', 'Instagram link')}
          {t('tiktokUrl', 'TikTok link')}
        </div>
      </Card>

      <Card title="eSewa / Khalti QR (shown on the customer's order page)">
        <div className="grid gap-3 sm:grid-cols-2">
          {t('esewaId', 'eSewa ID / number')}
          {t('esewaQrUrl', 'eSewa QR image link', 'Upload the QR photo to Cloudinary (or any host) and paste its link.')}
          {t('khaltiId', 'Khalti ID / number')}
          {t('khaltiQrUrl', 'Khalti QR image link')}
        </div>
      </Card>

      <Card title="Policies (one point per line)">
        <div className="grid gap-3 sm:grid-cols-2">
          {area('exchangePolicy', 'Exchange & return policy')}
          {area('tryAtHomePolicy', 'Try at home')}
        </div>
      </Card>

      <Card title="Rules">
        <div className="grid gap-3 sm:grid-cols-3">
          {t('newArrivalDays', 'Days a product counts as “New”', undefined, { type: 'number', min: 1 })}
          {t('tryAtHomeMaxItems', 'Max items for try at home', '0 = no limit', { type: 'number', min: 0 })}
          {t('freeDeliveryAbove', 'Free delivery above (Rs)', '0 = never free', { type: 'number', min: 0 })}
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-3 border-t bg-background/95 px-3 py-3 backdrop-blur sm:mx-0">
        <SubmitButton className="w-full">Save settings</SubmitButton>
      </div>
    </form>
  );
}
