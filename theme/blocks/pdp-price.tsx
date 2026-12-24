// block-fnb-pdp-price — the PDP price block. Decomposed per-element atom; reads
// the selected variant from the shared store and derives its price (read-only).
// When no live variant resolves it shows the monolith's demo price/strike/save
// row verbatim.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { useFnbPdpProduct, useFnbPdpSelection } from '../sections/useFnbPdpData';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpPrice({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const core = useFnbPdpProduct(component, brand);
  const { priceAmt, compareAtAmt } = useFnbPdpSelection(core);
  const { money, identifier, isLoading } = core;
  const t = useFnbT();
  return (
    <div className="mt-4 flex items-baseline gap-3">
      {priceAmt != null ? (
        <>
          <span className="text-3xl font-extrabold text-foreground">{money(priceAmt)}</span>
          {compareAtAmt != null ? (
            <span className="text-lg text-muted-foreground line-through">{money(compareAtAmt)}</span>
          ) : null}
        </>
      ) : isLoading ? (
        // Live product still loading — skeleton, NEVER the ฿390 demo price (it
        // would flash before the real variant price resolves).
        <span className="h-9 w-28 animate-pulse rounded-lg bg-muted" aria-hidden />
      ) : !identifier ? (
        // Editor preview only (no live product): the demo price row.
        <><span className="text-3xl font-extrabold text-foreground">฿390</span><span className="text-lg text-muted-foreground line-through">฿450</span><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-primary">{t('pdp.save')} ฿60</span></>
      ) : null}
    </div>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-price',
  name: 'Price',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'PDP price block. Reflects the selected variant price; live Medusa data.',
  tags: ['pdp', 'price', 'gen-y-food'],
  ai: { exclude: true },
  fields: [],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-price', component: BlockFnbPdpPrice, schema };
export default descriptor;
