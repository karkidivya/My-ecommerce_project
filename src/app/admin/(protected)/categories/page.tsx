import { asc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { categories } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';
import { Card, Flash, PageTitle, inputCls } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

async function save(id: string | null, formData: FormData) {
  'use server';
  await requireAdmin();
  const name = String(formData.get('name') || '').trim();
  if (name.length < 2) redirect('/admin/categories?err=Name%20is%20too%20short');
  const values = {
    name,
    nameNe: String(formData.get('nameNe') || '').trim() || null,
    slug: slugify(String(formData.get('slug') || '') || name),
    sortOrder: Number(formData.get('sortOrder') || 0),
    isActive: formData.get('isActive') === 'on',
  };
  try {
    if (id) await db.update(categories).set(values).where(eq(categories.id, id));
    else await db.insert(categories).values(values);
  } catch {
    redirect('/admin/categories?err=A%20category%20with%20that%20link%20already%20exists');
  }
  revalidatePath('/', 'layout');
  redirect('/admin/categories?ok=Saved');
}

async function remove(id: string) {
  'use server';
  await requireAdmin();
  await db.delete(categories).where(eq(categories.id, id));
  revalidatePath('/', 'layout');
  redirect('/admin/categories?ok=Deleted');
}

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { ok, err } = await searchParams;
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name));

  return (
    <div className="space-y-4">
      <PageTitle>Categories</PageTitle>
      <Flash ok={ok} err={err} />
      {rows.map((c) => (
        <Card key={c.id}>
          <form action={save.bind(null, c.id)} className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_2fr_1fr_80px_auto]">
            <input name="name" defaultValue={c.name} required className={inputCls} aria-label="Name" />
            <input name="nameNe" lang="ne" defaultValue={c.nameNe ?? ''} placeholder="नेपाली नाम" className={inputCls} aria-label="Nepali name" />
            <input name="slug" defaultValue={c.slug} className={inputCls} aria-label="Link" />
            <input name="sortOrder" type="number" defaultValue={c.sortOrder} className={inputCls} aria-label="Sort order" />
            <label className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="isActive" defaultChecked={c.isActive} className="accent-foreground" /> Shown
            </label>
            <div className="col-span-2 flex gap-2 sm:col-span-5">
              <SubmitButton variant="outline" className="h-9">Save</SubmitButton>
              <SubmitButton
                variant="ghost"
                className="h-9"
                formAction={remove.bind(null, c.id)}
                confirm={`Delete “${c.name}”? Its products stay, just without a category.`}
              >
                Delete
              </SubmitButton>
            </div>
          </form>
        </Card>
      ))}
      <Card title="Add category">
        <form action={save.bind(null, null)} className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_2fr_80px_auto]">
          <input name="name" required placeholder="e.g. Kurta Sets" className={inputCls} />
          <input name="nameNe" lang="ne" placeholder="कुर्ता सेट" className={inputCls} />
          <input name="sortOrder" type="number" defaultValue={rows.length} className={inputCls} aria-label="Sort order" />
          <input type="hidden" name="isActive" value="on" />
          <SubmitButton className="h-10">Add</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
