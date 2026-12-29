import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { saveSettingsPatch } from '@/lib/settings-save';
import {
  DEFAULT_SETTINGS,
  HOME_SECTIONS,
  getSettings,
  homeSectionOrder,
  type HomeSectionKey,
  type ShopSettings,
} from '@/lib/settings';
import { RACK_THEMES } from '@/lib/rack-theme';
import { Card, F, Flash, PageTitle, inputCls } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

type Field = { key: keyof ShopSettings; label: string; hint?: string; rows?: number; ne?: boolean; swatches?: boolean };

/** The text each section shows. Every key here is saved by this page. */
const FIELDS: Record<HomeSectionKey, Field[]> = {
  hero: [
    { key: 'heroEyebrow', label: 'Small line above the title' },
    { key: 'heroTitle', label: 'Title' },
    { key: 'heroTitleItalic', label: 'Title, second line (italic)' },
    { key: 'tagline', label: 'Text under the title' },
    { key: 'taglineNe', label: 'Text under the title, Nepali', ne: true },
    { key: 'heroPrimaryCta', label: 'Main button', hint: 'Opens New arrivals. Leave empty to hide.' },
    { key: 'heroImage', label: 'Background photo link (optional)', hint: 'A wide photo. Leave empty for a plain background.' },
  ],
  trust: [{ key: 'trustItems', label: 'Promises, one per line', hint: 'English | नेपाली — up to 4 look best.', rows: 5 }],
  virtual: [
    { key: 'virtualTitle', label: 'Title' },
    { key: 'virtualText', label: 'Text' },
    { key: 'virtualTextNe', label: 'Text, Nepali', ne: true },
  ],
  new: [
    { key: 'newEyebrow', label: 'Small line above the title' },
    { key: 'newTitle', label: 'Title' },
    { key: 'newTitleNe', label: 'Title, Nepali', ne: true },
  ],
  categories: [
    { key: 'categoriesEyebrow', label: 'Small line above the title' },
    { key: 'categoriesTitle', label: 'Title' },
    { key: 'rackTheme', label: 'Rack colour', hint: 'The colour visitors see first. They can pick another with the dots under the rack.', swatches: true },
  ],
  how: [
    { key: 'howEyebrow', label: 'Small line above the title' },
    { key: 'howTitle', label: 'Title' },
    { key: 'howSteps', label: 'Steps, one per line', hint: 'Title | description | नेपाली', rows: 5 },
  ],
  visit: [
    { key: 'visitEyebrow', label: 'Small line above the title' },
    { key: 'visitTitle', label: 'Title' },
  ],
};

const SECTION_HELP: Record<HomeSectionKey, string> = {
  hero: 'The big welcome at the top.',
  trust: 'Four small promises with icons.',
  virtual: 'Link to the 3D virtual shop.',
  new: 'Your newest clothes (shown automatically).',
  categories: 'A clothes rack with a button for each category.',
  how: 'Numbered steps explaining how to order.',
  visit: 'Address, hours, call and WhatsApp buttons.',
};

const TEXT_KEYS = Object.values(FIELDS).flat().map((f) => f.key);

async function saveHomepage(formData: FormData) {
  'use server';
  await requireAdmin();
  const patch: Record<string, string> = {};

  const order = HOME_SECTIONS.map((sec, i) => ({
    key: sec.key,
    show: formData.get(`show_${sec.key}`) === 'on',
    pos: Number(formData.get(`pos_${sec.key}`)) || i + 1,
    i,
  }))
    .filter((x) => x.show)
    .sort((a, b) => a.pos - b.pos || a.i - b.i)
    .map((x) => x.key);
  patch.homeSections = order.join(',');

  for (const k of TEXT_KEYS) {
    const v = formData.get(k);
    if (v !== null) patch[k] = String(v).replace(/\r\n/g, '\n').trim();
  }

  await saveSettingsPatch(patch);
  revalidatePath('/', 'layout');
  redirect('/admin/homepage?ok=Home%20page%20saved');
}

async function restoreDefaults() {
  'use server';
  await requireAdmin();
  const patch: Record<string, string> = { homeSections: DEFAULT_SETTINGS.homeSections };
  for (const k of TEXT_KEYS) patch[k] = String(DEFAULT_SETTINGS[k]);
  await saveSettingsPatch(patch);
  revalidatePath('/', 'layout');
  redirect('/admin/homepage?ok=Home%20page%20reset%20to%20the%20original%20text');
}

export default async function HomepageEditor({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const s = await getSettings();
  const shown = homeSectionOrder(s.homeSections);
  // Shown sections first, in their order; hidden ones after.
  const rows = [
    ...shown.map((k) => HOME_SECTIONS.find((x) => x.key === k)!),
    ...HOME_SECTIONS.filter((x) => !shown.includes(x.key)),
  ];

  return (
    <form action={saveHomepage} className="space-y-4">
      <PageTitle
        action={
          <a href="/" target="_blank" className="btn btn-outline h-9 px-4 text-xs">
            View home page <ExternalLink className="h-3.5 w-3.5" />
          </a>
        }
      >
        Home page
      </PageTitle>
      <Flash ok={ok} />

      <Card title="Sections: show, hide and reorder">
        <p className="-mt-2 mb-4 text-sm text-muted-foreground">
          Untick a section to hide it. Change the numbers to move sections up or down (1 is the top).
        </p>
        <ul className="divide-y rounded-xl border">
          {rows.map((sec, i) => {
            const on = shown.includes(sec.key);
            return (
              <li key={sec.key} className="flex items-center gap-3 px-3 py-2.5">
                <input
                  type="number"
                  name={`pos_${sec.key}`}
                  defaultValue={on ? shown.indexOf(sec.key) + 1 : shown.length + i + 1}
                  min={1}
                  max={20}
                  aria-label={`Position of ${sec.label}`}
                  className="h-9 w-14 rounded-lg border border-input bg-background text-center text-sm tabular-nums focus-visible:border-foreground focus-visible:outline-none"
                />
                <label className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{sec.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{SECTION_HELP[sec.key]}</span>
                  </span>
                  <span className="relative inline-flex shrink-0 items-center">
                    <input type="checkbox" name={`show_${sec.key}`} defaultChecked={on} className="peer sr-only" />
                    <span className="h-6 w-11 rounded-full bg-muted shadow-inner transition-colors peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-accent" />
                    <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </Card>

      {rows.map((sec) => (
        <Card key={sec.key} title={sec.key === 'categories' ? `${sec.label} · text and colour` : `${sec.label} · text`}>
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS[sec.key].map((f) => f.swatches ? (
              <RackColours key={f.key} name={f.key} label={f.label} hint={f.hint} value={String(s[f.key])} />
            ) : (
              <F key={f.key} label={f.label} hint={f.hint} className={f.rows ? 'sm:col-span-2' : undefined}>
                {f.rows ? (
                  <textarea
                    name={f.key}
                    rows={f.rows}
                    defaultValue={String(s[f.key] ?? '')}
                    className={`${inputCls} h-auto py-2`}
                    lang={f.ne ? 'ne' : undefined}
                  />
                ) : (
                  <input name={f.key} defaultValue={String(s[f.key] ?? '')} className={inputCls} lang={f.ne ? 'ne' : undefined} />
                )}
              </F>
            ))}
          </div>
        </Card>
      ))}

      <p className="text-xs text-muted-foreground">
        The shop name, top banner, contact details and policies are in <a href="/admin/settings" className="underline">Settings</a>.
      </p>

      <div className="sticky bottom-0 -mx-3 flex gap-2 border-t bg-background/95 px-3 py-3 backdrop-blur sm:mx-0">
        <SubmitButton className="flex-1">Save home page</SubmitButton>
        <SubmitButton
          variant="outline"
          formAction={restoreDefaults}
          confirm="Put back the original home page text and sections? Your changes here will be lost."
        >
          Reset
        </SubmitButton>
      </div>
    </form>
  );
}

function RackColours({ name, label, hint, value }: { name: string; label: string; hint?: string; value: string }) {
  const current = RACK_THEMES.some((t) => t.key === value) ? value : RACK_THEMES[0].key;
  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {RACK_THEMES.map((t) => (
          <label key={t.key} className="cursor-pointer text-center text-xs">
            <input type="radio" name={name} value={t.key} defaultChecked={t.key === current} className="peer sr-only" />
            <span
              className="mb-1 flex h-16 items-start justify-center rounded-xl border pt-4 ring-offset-2 peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
              style={{ background: `linear-gradient(rgb(${t.top}), rgb(${t.bottom}))` }}
            >
              <span className="h-1 w-3/4 rounded-full bg-[#c9a25c]" />
            </span>
            {t.label}
          </label>
        ))}
      </div>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  );
}
