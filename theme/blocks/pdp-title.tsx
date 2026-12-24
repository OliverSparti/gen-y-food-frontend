// block-fnb-pdp-title — the PDP product title (h1). Decomposed per-element atom;
// live Medusa data (falls back to the CMS `title` when no product resolves).
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { pickCommerceFields } from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { ProductSeoTags } from '@sparti/site-engine/features/cms/themes/shared/ProductSeoTags';
import { useFnbPdpProduct } from '../sections/useFnbPdpData';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpTitle({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const { title, desc, product, images, variants, currency, isLoading } = useFnbPdpProduct(component, brand);
  return (
    <>
      <ProductSeoTags
        title={title}
        description={desc}
        images={images}
        brandName={brand?.name}
        sku={product?.id}
        offers={variants.map((v) => ({
          priceCents: v.price_cents ?? (v.price_amount != null ? Math.round(v.price_amount * 100) : null),
          currencyCode: currency,
        }))}
        isLoading={isLoading}
      />
      <h1 data-edit-field="title" className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
        {title}
      </h1>
    </>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-title',
  name: 'Title',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'PDP product title. Shows the live Medusa product name; the field below is the no-product fallback.',
  tags: ['pdp', 'title', 'gen-y-food'],
  fields: [
    { name: 'title', kind: 'text', label: 'Fallback title', translatable: true, default: 'สินค้า' },
    // Live product data this atom edits (source:'product'): title.
    ...pickCommerceFields('p_title'),
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-title', component: BlockFnbPdpTitle, schema };
export default descriptor;
