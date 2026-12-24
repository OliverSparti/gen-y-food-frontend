// block-fnb-checkout-contact — checkout Step 1 (contact). Email for the receipt.
// Recipient phone lives on the shipping-address atom — couriers require it.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { Field, Step } from '../sections/fnbCheckoutShared';
import { useFnbCheckoutStore } from '../sections/fnbCheckoutStore';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbCheckoutContact({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const { brandId: ctxBrandId } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const [state, actions] = useFnbCheckoutStore(brandId);
  const items = itemsOf(component);
  const t = useFnbT();

  const title = getText(items, 'title') || t('checkout.contact');
  const emailLabel = getText(items, 'email_label') || t('checkout.email');
  const emailHint = getText(items, 'email_hint') || t('checkout.emailHint');
  const emailPlaceholder = getText(items, 'email_placeholder') || 'you@email.com';

  return (
    <Step n={1} title={title}>
      <Field label={emailLabel} hint={emailHint} type="email" placeholder={emailPlaceholder} value={state.form.email} onChange={(e) => actions.setField('email', e.target.value)} />
    </Step>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-checkout-contact',
  name: 'Contact',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'Checkout step 1: email for the receipt. Recipient phone is on the shipping address step.',
  tags: ['checkout', 'contact', 'gen-y-food'],
  fields: [
    { name: 'title', kind: 'text', label: 'Step title', translatable: true, default: 'ข้อมูลติดต่อ' },
    { name: 'email_label', kind: 'text', label: 'Email label', translatable: true, default: 'อีเมล' },
    { name: 'email_hint', kind: 'text', label: 'Email hint', translatable: true, default: '(สำหรับใบเสร็จ)' },
    { name: 'email_placeholder', kind: 'text', label: 'Email placeholder', translatable: true, default: 'you@email.com' },
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-checkout-contact', component: BlockFnbCheckoutContact, schema };
export default descriptor;
