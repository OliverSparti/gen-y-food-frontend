// block-fnb-product-detail — the gen-y-food PDP. The whole-section render
// (`FnbProductDetail`) stays registered as a safe fallback (the per-product
// builder round-trip depends on it), but the picker preset now inserts the
// PER-ELEMENT decomposition: every element selectable + restyleable in Layers,
// in the correct order. The atoms live in the sibling `pdp-*.tsx` files; they
// share live data via the deduped `useFnbPdpProduct` hook and selection state via
// `fnbPdpStore`. This block lives in the gen-y-food theme ONLY.
import type { SchemaItem } from '@sparti/site-engine/features/cms/types/schema';
import { FnbProductDetail } from '../sections/FnbCommerce';
import { FnbProductDetailSchema } from '../sections/fnbStore.schema';
import { VARIANT_ATOM_COMMERCE_FIELDS } from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { type FnbBlockDescriptor, arr, atom, columns, container, named, section, txt } from './_fnbkit';

// PER-ATOM seed items. Each atom seeds ONLY the p_* commerce keys it owns (empty
// shells) so `overlayLiveProduct` has keys to fill with live product values, plus
// the CMS fallbacks that atom actually reads. Distributing the p_* keys (rather
// than one shared list) is what makes each atom's inspector show its OWN live
// product field instead of a CMS "Fallback title/image". A blank `productId`
// resolves the product from the URL.
//
// The empty p_* shells must match the shape productToCommerceItems emits so the
// overlay can fill them by key: text for scalars, array for gallery/variants/meta.
const idItem = (): SchemaItem => txt('productId', '');

const titleItems = (): SchemaItem[] => [
  txt('title', 'สินค้า'),
  idItem(),
  txt('p_title', ''),
];
const galleryItems = (): SchemaItem[] => [
  txt('image', ''),
  idItem(),
  arr('p_gallery', []),
];
const descriptionItems = (): SchemaItem[] => [
  txt('description', ''),
  idItem(),
  txt('p_description', ''),
];
// The buy-box seeds the REST of the commerce keys (empty) so the overlay fills
// them and the multi-atom save can read them back.
const variantItems = (): SchemaItem[] => [
  txt('add_to_cart_label', 'เพิ่มลงตะกร้า'),
  idItem(),
  ...VARIANT_ATOM_COMMERCE_FIELDS.map((name) =>
    name === 'p_variants' || name === 'p_meta' ? arr(name, []) : txt(name, ''),
  ),
];
// Read-only / CMS-only atoms carry no p_* key — just their CMS props + productId.
const eyebrowItems = (): SchemaItem[] => [idItem()];
const priceItems = (): SchemaItem[] => [idItem()];
const trustItems = (): SchemaItem[] => [idItem()];
const accordionsItems = (): SchemaItem[] => [idItem()];
// Specs seeds only its CMS display props; the `specs` field defs are baked in by
// pagesApi.injectSpecsIntoAtoms from the website's shop_custom_fields on open.
const specsItems = (): SchemaItem[] => [idItem(), txt('show_specs', 'true'), txt('heading', 'รายละเอียดเพิ่มเติม')];

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-product-detail',
  component: FnbProductDetail,
  schema: FnbProductDetailSchema,
  preset: {
    id: 'fnb-preset-product-detail',
    label: 'Product Detail (composition)',
    category: 'FnB Store',
    description:
      'Live Medusa PDP, decomposed per element: gallery, collection label, title, price, description, variant & cart (price/variants/quantity/add-to-cart), trust strip and detail accordions — each selectable + restyleable in Layers.',
    // section → container → Grid(gallery | info stack). stackGap 'none' everywhere:
    // each atom carries its own verbatim margins so the decomposition is
    // pixel-faithful to the legacy monolith.
    build: () =>
      named(
        'Product Detail',
        section({ padY: 'lg', padX: 'sm', bg: 'background', stackGap: 'none' }, [
          container({ maxw: 'lg', padX: 'md', stackGap: 'none' }, [
            named(
              'Grid',
              columns({ layout: '2-equal', gap: 'lg', valign: 'start', stackGap: 'none' }, {
                col1: [named('Gallery', atom('block-fnb-pdp-gallery', galleryItems()))],
                col2: [
                  named('Collection', atom('block-fnb-pdp-eyebrow', eyebrowItems())),
                  named('Title', atom('block-fnb-pdp-title', titleItems())),
                  named('Price', atom('block-fnb-pdp-price', priceItems())),
                  named('Description', atom('block-fnb-pdp-description', descriptionItems())),
                  named('Variant & cart', atom('block-fnb-pdp-variant', variantItems())),
                  named('Trust', atom('block-fnb-pdp-trust', trustItems())),
                  named('Details', atom('block-fnb-pdp-accordions', accordionsItems())),
                  named('Specifications', atom('block-fnb-pdp-specs', specsItems())),
                ],
              }),
            ),
          ]),
        ]),
      ),
  },
};

export default descriptor;
