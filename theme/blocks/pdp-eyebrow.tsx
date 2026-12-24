// block-fnb-pdp-eyebrow — the PDP collection / type label above the title.
// Decomposed per-element atom; read-only (live Medusa collection/type). Returns
// null when empty so it collapses cleanly.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { useFnbPdpProduct } from '../sections/useFnbPdpData';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpEyebrow({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const { eyebrow } = useFnbPdpProduct(component, brand);
  if (!eyebrow) return null;
  return <span className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{eyebrow}</span>;
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-eyebrow',
  name: 'Collection',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'PDP collection / product-type label above the title. Live Medusa data.',
  tags: ['pdp', 'eyebrow', 'collection', 'gen-y-food'],
  ai: { exclude: true },
  fields: [],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-eyebrow', component: BlockFnbPdpEyebrow, schema };
export default descriptor;
