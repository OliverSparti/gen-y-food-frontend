// block-fnb-pdp-trust — the PDP delivery / freshness / LINE trust strip (three
// icon rows). Decomposed per-element atom; static reassurance copy, verbatim
// from the monolith.
import { Truck, ShieldCheck, MessageCircle } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpTrust(_props: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const t = useFnbT();
  return (
    <div className="mt-6 grid gap-2.5 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
      <div className="flex items-center gap-2.5"><Truck className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} /> {t('pdp.trustShipping')}</div>
      <div className="flex items-center gap-2.5"><ShieldCheck className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} /> {t('pdp.trustCold')}</div>
      <div className="flex items-center gap-2.5"><MessageCircle className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} /> {t('pdp.trustLine')}</div>
    </div>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-trust',
  name: 'Trust',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'PDP trust strip: free-shipping, cold-chain and LINE-updates reassurance rows.',
  tags: ['pdp', 'trust', 'gen-y-food'],
  ai: { exclude: true },
  fields: [],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-trust', component: BlockFnbPdpTrust, schema };
export default descriptor;
