// block-fnb-pdp-accordions — the PDP detail accordions (product details / storage
// / delivery) plus the "back to store" link. Decomposed per-element atom. Reads
// and OWNS the open-accordion index in the shared selection store. The first
// panel's body is the live Medusa description; the rest are static copy. Markup
// verbatim from the monolith.
import { ChevronDown } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { useFnbPdpProduct, useFnbPdpSelection } from '../sections/useFnbPdpData';
import { ProductDescription } from '../sections/ProductDescription';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpAccordions({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const core = useFnbPdpProduct(component, brand);
  const { state, actions } = useFnbPdpSelection(core);
  const { accordions, resolve } = core;
  const open = state.openAccordion;

  return (
    <>
      <div className="mt-6">{accordions.map((a, i) => (
        <div key={i} className="border-b border-border">
          <button type="button" onClick={() => actions.setOpenAccordion(open === i ? -1 : i)} className="flex w-full items-center justify-between py-4 text-left font-bold text-foreground">{a.t}<ChevronDown className={`h-5 w-5 text-primary transition-transform ${open === i ? 'rotate-180' : ''} motion-reduce:transition-none`} /></button>
          <div className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><div className="overflow-hidden"><ProductDescription value={a.b} className="pb-4 text-sm text-muted-foreground" /></div></div>
        </div>
      ))}</div>
      <a href={resolve('/store')} className="mt-6 inline-block text-sm font-bold text-primary">← กลับไปที่ร้านค้า</a>
    </>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-accordions',
  name: 'Details',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'PDP detail accordions (details / storage / delivery) + back-to-store link. First panel shows the live description.',
  tags: ['pdp', 'accordions', 'details', 'gen-y-food'],
  ai: { exclude: true },
  fields: [],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-accordions', component: BlockFnbPdpAccordions, schema };
export default descriptor;
