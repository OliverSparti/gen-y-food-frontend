import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import { CHECKOUT_COMMERCE_FIELDS } from '@sparti/site-engine/features/cms/themes/shared/commerceCheckoutFields';

// LINE checkout always collected a phone number. Keep that UX when the key is
// missing; editors can still turn require_phone off in Puck.
const fields = CHECKOUT_COMMERCE_FIELDS.map((f) =>
  f.name === 'require_phone' ? { ...f, default: true } : f,
);

export const FnbCheckoutSchema: SectionSchema = {
  id: 'fnb-checkout',
  name: 'Checkout',
  category: 'Commerce',
  description: 'Live checkout — contact, shipping address, KBank / LINE payment.',
  tags: ['checkout', 'commerce', 'gen-y-food'],
  theme: 'gen-y-food',
  fields,
};
