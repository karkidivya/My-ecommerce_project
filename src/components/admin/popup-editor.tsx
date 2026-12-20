'use client';

import { useState } from 'react';
import { Eye, ExternalLink } from 'lucide-react';
import {
  POPUP_FREQUENCIES,
  POPUP_LINKS,
  POPUP_TEMPLATES,
  POPUP_THEMES,
  popupLiveNow,
  type PopupConfig,
  type PopupContent,
  type PopupTemplate,
} from '@/lib/popup';
import { PopupCard } from '@/components/shop/popup-card';
import { Card, F, inputCls } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';
import { cn } from '@/lib/utils';

const CONTENT_KEYS = Object.keys(POPUP_TEMPLATES[0].content) as (keyof PopupContent)[];
const LINK_KEYS: string[] = POPUP_LINKS.map((l) => l.key).filter((k) => k !== 'custom');

function sameContent(a: PopupContent, b: PopupContent) {
  return CONTENT_KEYS.every((k) => a[k] === b[k]);
}

export function PopupEditor({
  initial,
  newestImage,
  action,
}: {
  initial: PopupConfig;
  newestImage?: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const [p, setP] = useState<PopupConfig>(initial);
  const [phonePreview, setPhonePreview] = useState(false);
  const [customLink, setCustomLink] = useState(() => !['', ...LINK_KEYS].includes(initial.buttonLink));
  const set = <K extends keyof PopupConfig>(k: K, v: PopupConfig[K]) => setP((x) => ({ ...x, [k]: v }));

  const current = POPUP_TEMPLATES.find((t) => t.key === p.template);
  const edited = current ? !sameContent(current.content, p) : true;

  const pickTemplate = (t: PopupTemplate) => {
    if (t.key === p.template && !edited) return;
    if (edited && !window.confirm(`Use the "${t.name}" template? Your text in the pop-up will be replaced.`)) return;
    setP((x) => ({ ...x, ...t.content, template: t.key }));
    setCustomLink(false);
  };

  const previewImage = p.imageMode === 'newest' ? newestImage : p.imageMode === 'custom' ? p.image : undefined;
  const live = popupLiveNow(p);
  const status = !p.enabled
    ? { text: 'Off: visitors don’t see it', cls: 'bg-muted text-muted-foreground' }
    : live
      ? { text: 'On: visitors see it', cls: 'bg-emerald-100 text-emerald-900' }
      : { text: 'On, but outside its dates', cls: 'bg-amber-100 text-amber-900' };

  const linkSelect = customLink ? 'custom' : p.buttonLink;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="popup" value={JSON.stringify(p)} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-4">
          {/* On / off */}
          <section className="flex items-center justify-between gap-4 rounded-sm border bg-card p-4 sm:p-5">
            <div className="min-w-0">
              <p className="font-medium">Show the pop-up on the website</p>
              <span className={cn('mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium', status.cls)}>
                {status.text}
              </span>
            </div>
            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
              <input
                type="checkbox"
                checked={p.enabled}
                onChange={(e) => set('enabled', e.target.checked)}
                className="peer sr-only"
                aria-label="Show the pop-up on the website"
              />
              <span className="h-7 w-12 rounded-full bg-muted shadow-inner transition-colors peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-accent" />
              <span className="absolute left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </label>
          </section>

          {/* Templates */}
          <Card title="1 · Start from a template">
            <p className="-mt-2 mb-3 text-sm text-muted-foreground">Pick one, then change any text below.</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {POPUP_TEMPLATES.map((t) => {
                const theme = POPUP_THEMES.find((x) => x.key === t.content.theme)!;
                const active = t.key === p.template;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => pickTemplate(t)}
                    className={cn(
                      'group overflow-hidden rounded-xl border text-left transition-all hover:-translate-y-0.5 hover:shadow-md',
                      active ? 'border-foreground ring-1 ring-foreground' : 'border-border'
                    )}
                  >
                    <span
                      className="flex h-14 items-end px-3 pb-2 font-serif text-[15px] font-semibold leading-tight"
                      style={{ background: theme.swatch, color: theme.ink }}
                    >
                      {t.content.title}
                    </span>
                    <span className="block px-3 py-2">
                      <span className="flex items-center justify-between gap-2 text-sm font-medium">
                        {t.name}
                        {active && (
                          <span className="text-[10px] font-normal uppercase tracking-wider text-muted-foreground">
                            {edited ? 'edited' : 'in use'}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{t.about}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Content */}
          <Card title="2 · What it says">
            <div className="grid gap-3 sm:grid-cols-2">
              <F label="Colour style" className="sm:col-span-2">
                <span className="flex flex-wrap gap-2">
                  {POPUP_THEMES.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => set('theme', t.key)}
                      aria-pressed={p.theme === t.key}
                      className={cn(
                        'flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs transition-colors',
                        p.theme === t.key ? 'border-foreground bg-secondary' : 'hover:bg-secondary/60'
                      )}
                    >
                      <span className="h-6 w-6 rounded-full border border-black/10" style={{ background: t.swatch }} />
                      {t.label}
                    </button>
                  ))}
                </span>
              </F>
              <F label="Small line above the title" hint="e.g. Today only, New, Dashain offer">
                <input value={p.eyebrow} onChange={(e) => set('eyebrow', e.target.value)} maxLength={60} className={inputCls} />
              </F>
              <F label="Title">
                <input value={p.title} onChange={(e) => set('title', e.target.value)} maxLength={80} required className={inputCls} />
              </F>
              <F label="Title, Nepali (optional)">
                <input lang="ne" value={p.titleNe} onChange={(e) => set('titleNe', e.target.value)} maxLength={80} className={inputCls} />
              </F>
              <F label="Offer code (optional)" hint="Customers mention it when ordering. Leave empty to hide.">
                <input
                  value={p.code}
                  onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))}
                  maxLength={24}
                  className={cn(inputCls, 'font-mono uppercase tracking-wider')}
                />
              </F>
              <F label="Message" className="sm:col-span-2">
                <textarea
                  value={p.text}
                  onChange={(e) => set('text', e.target.value)}
                  maxLength={400}
                  rows={3}
                  className={cn(inputCls, 'h-auto py-2')}
                />
              </F>
              <F label="Button text" hint="Leave empty for no button.">
                <input value={p.buttonText} onChange={(e) => set('buttonText', e.target.value)} maxLength={40} className={inputCls} />
              </F>
              <F label="Button opens">
                <select
                  value={linkSelect}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCustomLink(v === 'custom');
                    set('buttonLink', v === 'custom' ? '' : v);
                  }}
                  className={inputCls}
                >
                  <option value="">Nothing, just closes</option>
                  {POPUP_LINKS.map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </F>
              {customLink && (
                <F label="Link" hint="A page on this site like /p/blue-kurta, or a full https:// link." className="sm:col-span-2">
                  <input
                    value={p.buttonLink}
                    onChange={(e) => set('buttonLink', e.target.value.trim())}
                    placeholder="/shop?c=women"
                    className={inputCls}
                  />
                </F>
              )}
              <F label="Close text under the button" hint="e.g. Maybe later. Leave empty to hide (the ✕ always works).">
                <input value={p.dismissText} onChange={(e) => set('dismissText', e.target.value)} maxLength={30} className={inputCls} />
              </F>
              <F label="Picture">
                <select
                  value={p.imageMode}
                  onChange={(e) => set('imageMode', e.target.value as PopupConfig['imageMode'])}
                  className={inputCls}
                >
                  <option value="none">No picture (shows your logo)</option>
                  <option value="newest">Newest product photo (changes by itself)</option>
                  <option value="custom">My own picture link</option>
                </select>
              </F>
              {p.imageMode === 'custom' && (
                <F label="Picture link" hint="Paste an https:// image link, e.g. from Cloudinary." className="sm:col-span-2">
                  <input
                    value={p.image}
                    onChange={(e) => set('image', e.target.value.trim())}
                    placeholder="https://res.cloudinary.com/…"
                    className={inputCls}
                  />
                </F>
              )}
            </div>
          </Card>

          {/* When & where */}
          <Card title="3 · When and where">
            <div className="grid gap-3 sm:grid-cols-2">
              <F label="Show on">
                <select value={p.pages} onChange={(e) => set('pages', e.target.value as PopupConfig['pages'])} className={inputCls}>
                  <option value="home">Home page only</option>
                  <option value="all">Any shop page (not the bag or checkout)</option>
                </select>
              </F>
              <F label="Appears after">
                <select value={p.delaySeconds} onChange={(e) => set('delaySeconds', Number(e.target.value))} className={inputCls}>
                  {[0, 1, 2, 3, 5, 8, 10, 15].map((n) => (
                    <option key={n} value={n}>
                      {n === 0 ? 'Straight away' : `${n} second${n > 1 ? 's' : ''}`}
                    </option>
                  ))}
                </select>
              </F>
              <F label="How often" className="sm:col-span-2">
                <span className="grid gap-2 sm:grid-cols-2">
                  {POPUP_FREQUENCIES.map((f) => (
                    <label
                      key={f.key}
                      className={cn(
                        'flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors',
                        p.frequency === f.key ? 'border-foreground bg-secondary' : 'hover:bg-secondary/50'
                      )}
                    >
                      <input
                        type="radio"
                        checked={p.frequency === f.key}
                        onChange={() => set('frequency', f.key)}
                        className="mt-0.5 accent-foreground"
                      />
                      <span>
                        <span className="block font-medium">{f.label}</span>
                        {'hint' in f && <span className="block text-xs text-muted-foreground">{f.hint}</span>}
                      </span>
                    </label>
                  ))}
                </span>
              </F>
              <F label="Start date (optional)" hint="Nepal time. Empty = starts now.">
                <input type="date" value={p.startsOn} onChange={(e) => set('startsOn', e.target.value)} className={inputCls} />
              </F>
              <F label="End date (optional)" hint="Shown up to and including this day.">
                <input
                  type="date"
                  value={p.endsOn}
                  min={p.startsOn || undefined}
                  onChange={(e) => set('endsOn', e.target.value)}
                  className={inputCls}
                />
              </F>
            </div>
          </Card>
        </div>

        {/* Live preview */}
        <aside className="lg:sticky lg:top-28">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preview</p>
          <div className="mx-auto w-full max-w-[380px] rounded-[40px] border-[6px] border-[#1c1917] bg-[#1c1917] shadow-xl">
            <div className="relative flex min-h-[540px] items-end justify-center overflow-hidden rounded-[34px] bg-[linear-gradient(180deg,#f9f6f1,#efe9df)] p-3 pb-5">
              {/* a faint shop page behind */}
              <div className="absolute inset-x-5 top-6 space-y-3 opacity-60" aria-hidden="true">
                <div className="h-3 w-24 rounded-full bg-foreground/15" />
                <div className="h-7 w-48 rounded-full bg-foreground/15" />
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="aspect-[3/4] rounded-xl bg-foreground/10" />
                  <div className="aspect-[3/4] rounded-xl bg-foreground/10" />
                </div>
              </div>
              <div className="absolute inset-0 bg-black/50" />
              <div className="relative flex w-full justify-center">
                <PopupCard content={p} imageUrl={previewImage || undefined} preview />
              </div>
            </div>
          </div>
          <a
            href="/?popup=show"
            target="_blank"
            className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            See it on the real site (after saving, when on) <ExternalLink className="h-3 w-3" />
          </a>
        </aside>
      </div>

      <div className="sticky bottom-0 -mx-3 flex gap-2 border-t bg-background/95 px-3 py-3 backdrop-blur sm:mx-0">
        <button
          type="button"
          onClick={() => setPhonePreview(true)}
          className="btn btn-outline h-10 px-5 text-sm lg:hidden"
        >
          <Eye className="h-4 w-4" /> Preview
        </button>
        <SubmitButton className="flex-1">Save pop-up</SubmitButton>
      </div>

      {phonePreview && (
        <div
          className="popup-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 pb-6 sm:items-center lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPhonePreview(false);
          }}
        >
          <div className="popup-card flex w-full justify-center">
            <PopupCard content={p} imageUrl={previewImage || undefined} preview onClose={() => setPhonePreview(false)} />
          </div>
        </div>
      )}
    </form>
  );
}
