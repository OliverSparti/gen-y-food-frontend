// block-fnb-checkout-delivery — checkout shipping methods. Live options from
// Shop → Shipping Methods via `useStorefrontShipping` (same source as totals
// and storefront-checkout). The payment atom also renders this step so live
// pages that omitted the delivery atom still show options.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { pickCheckoutFields } from '@sparti/site-engine/features/cms/themes/shared/commerceCheckoutFields';
import { usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { FnbShippingMethodStep } from '../sections/fnbCheckoutShared';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbCheckoutDelivery({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const { brandId: ctxBrandId } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const items = itemsOf(component);
  const t = useFnbT();
  const rawTitle = getText(items, 'title');
  const title = !rawTitle || rawTitle === 'วิธีจัดส่ง' || rawTitle === 'Shipping method'
    ? t('checkout.shippingMethod')
    : rawTitle;
  return <FnbShippingMethodStep brandId={brandId} n={3} title={title} />;
}

const schema: SectionSchema = {
  id: 'block-fnb-checkout-delivery',
  name: 'Shipping method',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'Checkout step 3: live shipping methods (flat fee / free-over).',
  tags: ['checkout', 'delivery', 'gen-y-food'],
  fields: [
    { name: 'title', kind: 'text', label: 'Step title', translatable: true, default: 'ค่าจัดส่ง' },
    ...pickCheckoutFields('show_shipping_method', 'shipping_setup'),
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-checkout-delivery', component: BlockFnbCheckoutDelivery, schema };
export default descriptor;
