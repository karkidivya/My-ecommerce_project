import { asc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { deliveryZones, zoneStatusEnum } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { fromPaisa, toPaisa } from '@/lib/utils';
import { Card, F, Flash, PageTitle, inputCls } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

const STATUS_LABEL = { active: 'Taking orders', coming_soon: 'Coming soon', hidden: 'Hidden' } as const;

async function save(id: string | null, formData: FormData) {
  'use server';
  await requireAdmin();
  const name = String(formData.get('name') || '').trim();
  if (name.length < 2) redirect('/admin/zones?err=Area%20name%20is%20too%20short');
  const status = String(formData.get('status'));
  const values = {
    name,
    nameNe: String(formData.get('nameNe') || '').trim() || null,
    fee: toPaisa(Math.max(0, Number(formData.get('fee') || 0))),
    eta: String(formData.get('eta') || '').trim() || 'Same day',
    status: ((zoneStatusEnum.enumValues as readonly string[]).includes(status) ? status : 'active') as (typeof zoneStatusEnum.enumValues)[number],
    sortOrder: Number(formData.get('sortOrder') || 0),
  };
  if (id) await db.update(deliveryZones).set(values).where(eq(deliveryZones.id, id));
  else await db.insert(deliveryZones).values(values);
  revalidatePath('/', 'layout');
  redirect('/admin/zones?ok=Saved');
}

async function remove(id: string) {
  'use server';
  await requireAdmin();
  await db.delete(deliveryZones).where(eq(deliveryZones.id, id));
  revalidatePath('/', 'layout');
  redirect('/admin/zones?ok=Deleted');
}

function ZoneFields({ z }: { z?: typeof deliveryZones.$inferSelect }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      <F label="Area name"><input name="name" required defaultValue={z?.name} placeholder="e.g. Katari" className={inputCls} /></F>
      <F label="Nepali name"><input name="nameNe" lang="ne" defaultValue={z?.nameNe ?? ''} placeholder="कटारी" className={inputCls} /></F>
      <F label="Delivery fee (Rs)"><input name="fee" type="number" min={0} inputMode="numeric" defaultValue={z ? fromPaisa(z.fee) : 0} className={inputCls} /></F>
      <F label="Delivery time"><input name="eta" defaultValue={z?.eta ?? 'Same day'} className={inputCls} /></F>
      <F label="Status">
        <select name="status" defaultValue={z?.status ?? 'active'} className={inputCls}>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </F>
      <F label="Order"><input name="sortOrder" type="number" defaultValue={z?.sortOrder ?? 0} className={inputCls} /></F>
    </div>
  );
}

export default async function ZonesPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { ok, err } = await searchParams;
  const zones = await db.select().from(deliveryZones).orderBy(asc(deliveryZones.sortOrder), asc(deliveryZones.name));

  return (
    <div className="space-y-4">
      <PageTitle>Delivery areas</PageTitle>
      <p className="-mt-3 text-sm text-muted-foreground">
        Customers can only order to areas marked “Taking orders”. “Coming soon” areas are listed at checkout so people know you’re expanding.
      </p>
      <Flash ok={ok} err={err} />
      {zones.map((z) => (
        <Card key={z.id}>
          <form action={save.bind(null, z.id)} className="space-y-3">
            <ZoneFields z={z} />
            <div className="flex gap-2">
              <SubmitButton variant="outline" className="h-9">Save</SubmitButton>
              <SubmitButton
                variant="ghost"
                className="h-9"
                formAction={remove.bind(null, z.id)}
                confirm={`Delete “${z.name}”? Old orders keep the area name. Tip: set it to Hidden instead.`}
              >
                Delete
              </SubmitButton>
            </div>
          </form>
        </Card>
      ))}
      <Card title="Add delivery area">
        <form action={save.bind(null, null)} className="space-y-3">
          <ZoneFields />
          <SubmitButton>Add area</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
