// block-fnb-pdp-description — the PDP short description paragraph. Decomposed
// per-element atom; read-only (live Medusa description, demo fallback).
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { pickCommerceFields } from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { useFnbPdpProduct } from '../sections/useFnbPdpData';
import { ProductDescription } from '../sections/ProductDescription';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpDescription({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const { desc } = useFnbPdpProduct(component, brand);
  if (!desc) return null;
  return <ProductDescription value={desc} data-edit-field="description" className="mt-4 max-w-[52ch] text-muted-foreground" />;
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-description',
  name: 'Description',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'PDP short description paragraph. Live Medusa description.',
  tags: ['pdp', 'description', 'gen-y-food'],
  fields: [
    { name: 'description', kind: 'text', label: 'Fallback description', translatable: true, default: '' },
    // Live product data this atom edits (source:'product'): the description.
    ...pickCommerceFields('p_description'),
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-description', component: BlockFnbPdpDescription, schema };
export default descriptor;
