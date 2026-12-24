// block-fnb-checkout — the gen-y-food checkout. The whole-section render
// (`FnbCheckout`) stays registered as a safe fallback (existing pages that use
// the flat `fnb-checkout` component keep rendering), but the picker preset now
// inserts the PER-ELEMENT decomposition: contact, address, payment
// (the coupled transactional atom) and the order summary — each selectable +
// restyleable in Layers, in the correct order. The delivery-slot atom is dropped
// from the preset for now — orders are placed via LINE, so there is no shipping
// slot to choose; `block-fnb-checkout-delivery` stays registered for re-adding.
//
// The atoms live in the sibling `checkout-*.tsx` files; they share the checkout
// FORM + pay + shippingOptionId + submit state via `fnbCheckoutStore`. Payment
// renders live shipping methods (same source as Shop → Shipping Methods) so
// existing checkout pages that omitted the delivery atom still show options.
import type { SchemaItem } from '@sparti/site-engine/features/cms/types/schema';
import { FnbCheckout } from '../sections/FnbCommerce';
import { type FnbBlockDescriptor, atom, columns, container, named, section } from './_fnbkit';

// Each checkout atom carries its own editable copy defaults from its schema, so
// the preset seeds bare atoms (empty items[]) and lets the schema defaults fill.
const empty = (): SchemaItem[] => [];

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-checkout',
  component: FnbCheckout,
  // No schema for the monolith fallback — the flat section is schema-less by
  // design; the editable surface is the decomposed atoms. (Its schema entry is
  // absent from FNB_STORE_BLOCK_SCHEMAS, so the flat block stays non-editable /
  // fallback, exactly as before.)
  schema: {
    id: 'block-fnb-checkout',
    name: 'Checkout',
    category: 'Commerce',
    theme: 'gen-y-food',
    description: 'Full checkout (fallback monolith). Prefer the composition preset — it decomposes into editable per-element atoms.',
    tags: ['checkout', 'commerce', 'gen-y-food'],
    ai: { exclude: true },
    fields: [],
  },
  preset: {
    id: 'fnb-preset-checkout',
    label: 'Checkout (composition)',
    category: 'FnB Store',
    description:
      'Live checkout, decomposed per element: contact, shipping address, payment & place-order (the coupled transaction — KBank card / PromptPay / LINE) and the order summary — each selectable + restyleable in Layers.',
    // section → container → Grid(form stack | summary). stackGap 'none' everywhere:
    // each atom carries its own verbatim margins/steps so the decomposition is
    // pixel-faithful to the legacy monolith. 2-hero = left column wider
    // (lg:grid-cols-[1.15fr_0.85fr]), mirroring the monolith's [1.25fr_.85fr].
    build: () =>
      named(
        'Checkout',
        section({ padY: 'lg', padX: 'sm', bg: 'background', stackGap: 'none' }, [
          container({ maxw: 'lg', padX: 'md', stackGap: 'none' }, [
            named(
              'Grid',
              columns({ layout: '2-hero', gap: 'lg', valign: 'start', stackGap: 'none' }, {
                col1: [
                  named('Contact', atom('block-fnb-checkout-contact', empty())),
                  named('Shipping address', atom('block-fnb-checkout-address', empty())),
                  named('Payment & place order', atom('block-fnb-checkout-payment', empty())),
                ],
                col2: [named('Order summary', atom('block-fnb-checkout-summary', empty()))],
              }),
            ),
          ]),
        ]),
      ),
  },
};

export default descriptor;
