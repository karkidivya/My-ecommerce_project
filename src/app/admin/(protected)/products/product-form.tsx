import type { Category, Product, Variant } from '@/lib/db/schema';
import { fromPaisa } from '@/lib/utils';
import { F, Card, inputCls } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';
import { ImageUploader } from './image-uploader';
import { VariantEditor } from './variant-editor';
import { saveProduct } from './actions';

const CHART_PLACEHOLDER = `Size, Chest, Length, Shoulder
S, 92, 68, 42
M, 97, 70, 44
L, 102, 72, 46`;

export function ProductForm({
  product,
  variants = [],
  categories,
}: {
  product?: Product;
  variants?: Variant[];
  categories: Category[];
}) {
  const chartText = product?.sizeChart
    ? [product.sizeChart.headers, ...product.sizeChart.rows].map((r) => r.join(', ')).join('\n')
    : '';

  return (
    <form action={saveProduct.bind(null, product?.id ?? null)} className="space-y-4">
      <Card title="Photos">
        <ImageUploader name="images" initial={product?.images ?? []} />
      </Card>

      <Card title="Details">
        <div className="grid gap-3 sm:grid-cols-2">
          <F label="Name" className="sm:col-span-2">
            <input name="name" required defaultValue={product?.name} placeholder="e.g. Linen Kurta Set" className={inputCls} />
          </F>
          <F label="Nepali name (optional)">
            <input name="nameNe" lang="ne" defaultValue={product?.nameNe ?? ''} placeholder="लिनेन कुर्ता सेट" className={inputCls} />
          </F>
          <F label="Category">
            <select name="categoryId" defaultValue={product?.categoryId ?? ''} className={inputCls}>
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </F>
          <F label="Price (Rs)">
            <input name="price" type="number" inputMode="numeric" min={1} required defaultValue={product ? fromPaisa(product.price) : ''} className={inputCls} />
          </F>
          <F label="Was price (Rs, optional)" hint="Shows as crossed out — for sales.">
            <input name="compareAtPrice" type="number" inputMode="numeric" min={0} defaultValue={product?.compareAtPrice ? fromPaisa(product.compareAtPrice) : ''} className={inputCls} />
          </F>
          <F label="Description" className="sm:col-span-2">
            <textarea name="description" rows={4} defaultValue={product?.description ?? ''} placeholder="Fit, styling tips, what it pairs with…" className={`${inputCls} h-auto py-2`} />
          </F>
          <F label="Fabric & care (optional)" className="sm:col-span-2">
            <input name="fabric" defaultValue={product?.fabric ?? ''} placeholder="100% cotton · hand wash cold" className={inputCls} />
          </F>
        </div>
      </Card>

      <Card title="Sizes, colours & stock">
        <VariantEditor
          name="variants"
          initial={variants.map((v) => ({ id: v.id, size: v.size, color: v.color, colorHex: v.colorHex, stock: v.stock }))}
        />
      </Card>

      <Card title="Size chart (cm)">
        <textarea
          name="sizeChart"
          rows={5}
          defaultValue={chartText}
          placeholder={CHART_PLACEHOLDER}
          className={`${inputCls} h-auto py-2 font-mono text-sm`}
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          First line = column names, then one line per size. Separate with commas. Leave empty if not needed.
        </p>
      </Card>

      <Card title="Visibility">
        <div className="space-y-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isActive" defaultChecked={product?.isActive ?? true} className="accent-foreground" />
            Show in shop
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="pinNew" defaultChecked={product?.pinNew ?? false} className="accent-foreground" />
            Keep in New Arrivals (otherwise shown there automatically for the first few weeks)
          </label>
          <F label="Sort order" hint="Lower numbers show first in Shop All.">
            <input name="sortOrder" type="number" defaultValue={product?.sortOrder ?? 0} className={`${inputCls} w-28`} />
          </F>
          {product && (
            <F label="Link (slug)">
              <input name="slug" defaultValue={product.slug} className={inputCls} />
            </F>
          )}
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-3 flex justify-end border-t bg-background/95 px-3 py-3 backdrop-blur sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
        <SubmitButton className="w-full sm:w-auto sm:px-8">Save product</SubmitButton>
      </div>
    </form>
  );
}
