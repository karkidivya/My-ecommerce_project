import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, gte, inArray, sql } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { events } from '@/lib/db/schema';
import { getSettings } from '@/lib/settings';
import { saveSettingsPatch } from '@/lib/settings-save';
import { listProducts } from '@/lib/catalog';
import { cld } from '@/lib/image';
import { normalizePopup } from '@/lib/popup';
import { Flash, PageTitle } from '@/components/admin/form';
import { PopupEditor } from '@/components/admin/popup-editor';

export const dynamic = 'force-dynamic';

async function savePopup(formData: FormData) {
  'use server';
  await requireAdmin();
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(formData.get('popup') || 'null'));
  } catch {}
  const popup = normalizePopup(raw);
  if (popup.startsOn && popup.endsOn && popup.endsOn < popup.startsOn) {
    redirect('/admin/popup?err=' + encodeURIComponent('The end date is before the start date.'));
  }
  // A new version makes "once per visitor" pop-ups show again after an edit.
  popup.version = newVersion();
  await saveSettingsPatch({ popup });
  revalidatePath('/', 'layout');
  redirect('/admin/popup?ok=' + encodeURIComponent(popup.enabled ? 'Saved. The pop-up is on.' : 'Saved. The pop-up is off.'));
}

function newVersion() {
  return Date.now().toString(36);
}

function thirtyDaysAgo() {
  return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
}

export default async function PopupPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { ok, err } = await searchParams;
  const [s, [newest], counts] = await Promise.all([
    getSettings(),
    listProducts({ newArrivalDays: 21, limit: 1 }),
    db
      .select({ type: events.type, n: sql<number>`count(*)::int` })
      .from(events)
      .where(and(inArray(events.type, ['popup_view', 'popup_click']), gte(events.createdAt, thirtyDaysAgo())))
      .groupBy(events.type),
  ]);
  const views = counts.find((c) => c.type === 'popup_view')?.n ?? 0;
  const clicks = counts.find((c) => c.type === 'popup_click')?.n ?? 0;

  return (
    <div>
      <PageTitle>Pop-up</PageTitle>
      <p className="-mt-3 mb-4 text-sm text-muted-foreground">
        A message that appears when someone opens your shop: new arrivals, a festival offer, free delivery, a notice.
      </p>
      <Flash ok={ok} err={err} />

      <div className="mb-4 grid grid-cols-3 gap-2.5 text-center">
        <Stat label="Seen (30 days)" value={views} />
        <Stat label="Button taps" value={clicks} />
        <Stat label="Tap rate" value={views ? `${Math.round((clicks / views) * 100)}%` : '–'} />
      </div>

      <PopupEditor
        key={normalizePopup(s.popup).version}
        initial={normalizePopup(s.popup)}
        newestImage={newest?.image ? cld(newest.image, 720) : undefined}
        action={savePopup}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-sm border bg-card px-2 py-3">
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}
