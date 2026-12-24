// block-fnb-pdp-specs — a per-website "Specifications / Details" table on the PDP.
// Display-only: renders the website's custom product fields as a labeled details
// list. The field DEFS (label/key/type) are baked into this atom's `specs` item
// at edit time (from shop_custom_fields — see pagesApi.injectSpecsIntoAtoms), and
// the VALUES are read live from the product's metadata. So the public storefront
// renders it WITHOUT reading the RLS-scoped shop_custom_fields table. Editing the
// values happens through the typed metadata editor on the buy-box atom.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import type { ProductSpecRow } from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { getArray, getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useFnbPdpProduct } from '../sections/useFnbPdpData';
import type { FnbBlockDescriptor } from './_fnbkit';

/** Format one metadata value for display by its declared field type. */
function formatSpecValue(value: unknown, fieldType: string): string {
  if (value == null) return '';
  const s = typeof value === 'string' ? value : String(value);
  if (fieldType === 'boolean') {
    const t = s.trim().toLowerCase();
    if (t === 'true' || t === '1' || t === 'yes') return 'ใช่';
    if (t === 'false' || t === '0' || t === 'no') return 'ไม่';
  }
  return s;
}

function BlockFnbPdpSpecs({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const core = useFnbPdpProduct(component, brand);
  const items = itemsOf(component);
  const metadata = ((core.product as { metadata?: Record<string, unknown> } | undefined)?.metadata ?? {}) as Record<string, unknown>;
  const specs = (getArray(items, 'specs') as ProductSpecRow[]) ?? [];
  const heading = getText(items, 'heading') || 'รายละเอียดเพิ่มเติม';
  const show = getText(items, 'show_specs') !== 'false';

  const rows = specs
    .filter((s) => s && s.metaKey)
    .map((s) => ({
      label: s.label || s.metaKey,
      value: formatSpecValue(metadata[s.metaKey], s.fieldType),
      type: s.fieldType,
    }))
    .filter((r) => r.value.trim() !== '');

  if (!show || rows.length === 0) return null;

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
      <h3 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">{heading}</h3>
      <dl className="divide-y divide-border">
        {rows.map((r, i) => (
          <div key={i} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-baseline sm:gap-4">
            <dt className="text-xs font-medium text-muted-foreground sm:w-44 sm:shrink-0">{r.label}</dt>
            {r.type === 'longtext' ? (
              <dd
                className="prose prose-sm max-w-none text-sm text-foreground [&_p]:my-0"
                dangerouslySetInnerHTML={{ __html: r.value }}
              />
            ) : r.type === 'color' ? (
              <dd className="flex items-center gap-2 text-sm text-foreground">
                <span className="inline-block h-4 w-4 rounded-full ring-1 ring-border" style={{ background: r.value }} />
                {r.value}
              </dd>
            ) : r.type === 'url' ? (
              <dd className="min-w-0 break-words text-sm">
                <a href={r.value} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                  {r.value}
                </a>
              </dd>
            ) : (
              <dd className="text-sm text-foreground">{r.value}</dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-specs',
  name: 'Specifications',
  category: 'Commerce',
  theme: 'gen-y-food',
  description:
    "PDP specifications table — the website's custom product fields, auto-populated per website. Values come from the live product.",
  tags: ['pdp', 'specs', 'details', 'gen-y-food'],
  fields: [
    { name: 'show_specs', kind: 'boolean', label: 'Show specifications', default: true },
    { name: 'heading', kind: 'text', label: 'Heading', translatable: true, default: 'รายละเอียดเพิ่มเติม' },
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-specs', component: BlockFnbPdpSpecs, schema };
export default descriptor;
