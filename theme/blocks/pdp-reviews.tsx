// block-fnb-pdp-reviews — RETIRED for gen-y-food.
// The rating/review-count row showed a static fake demo rating (4.9 · 312) on
// every product, so it's removed brand-wide. The descriptor stays registered
// (renders nothing) so any PDP layout_json still referencing this atom resolves
// cleanly instead of tripping "BUILDER NOT READY". Do not re-add without a real
// per-product review source — no hardcoded numbers.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpReviews(_props: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  return null;
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-reviews',
  name: 'Reviews',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'Retired — reviews are not shown on gen-y-food PDPs.',
  tags: ['pdp', 'reviews', 'gen-y-food'],
  ai: { exclude: true },
  fields: [],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-reviews', component: BlockFnbPdpReviews, schema };
export default descriptor;
