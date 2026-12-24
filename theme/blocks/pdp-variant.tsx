// block-fnb-pdp-variant — the PDP coupled purchase cluster: variant pills, the
// quantity stepper and the add-to-cart button. Kept as ONE atom because these
// elements share live selection state (pick a variant → price + cart update).
//
// It OWNS the selected-variant writes (writing the shared `fnbPdpStore` so the
// price atom follows) and the LOCAL quantity. Its schema also carries the
// PRODUCT_DETAIL_SETTINGS_FIELDS + PRODUCT_COMMERCE_FIELDS so the product-mode
// save / overlay / strip round-trip keeps working. Markup verbatim from the
// monolith's variant + quantity + add-to-cart rows.
import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import {
  PRODUCT_DETAIL_SETTINGS_FIELDS,
  VARIANT_ATOM_COMMERCE_FIELDS,
  pickCommerceFields,
} from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { isGenericUnitTitle } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';
import { isQuantityVariantTitle, packSelectorTitle } from '@sparti/site-engine/features/shop/pdp/pdpBundleChoices';
import { PdpBundlePills } from '@sparti/site-engine/features/shop/pdp/PdpBundlePills';
import { offerIsSellable, remainingForVariant, variantOnHand } from '@sparti/site-engine/features/shop/pdp/offerStock';
import { useFnbPdpProduct, useFnbPdpSelection } from '../sections/useFnbPdpData';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

const ctaCls =
  'inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0';

function BlockFnbPdpVariant({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const core = useFnbPdpProduct(component, brand);
  const sel = useFnbPdpSelection(core);
  const { product, cart, resolve, currency, identifier, isLoading } = core;
  const { selectedVariant, selectedOffer, offers, heroImg, actions } = sel;

  const variantRow = offers
    .filter((o) => !o.bundleId)
    .map((o) => {
      const v = core.variants.find((x) => x.id === o.variantId);
      const raw = (v?.title || o.title || '').trim();
      const hide = isGenericUnitTitle(raw) || isQuantityVariantTitle(raw);
      return { variantId: o.variantId, ix: offers.indexOf(o), title: hide ? packSelectorTitle(1) : raw, hide };
    });
  const visibleVariants = variantRow.filter((r) => !r.hide);
  const showVariantRow = visibleVariants.length > 1;
  const packChoices = offers
    .filter((o) => o.variantId === selectedOffer?.variantId)
    .map((o) => ({ bundleId: o.bundleId, qty: o.qty, title: packSelectorTitle(o.qty), ix: offers.indexOf(o) }));
  const showPackRow = packChoices.length > 1;

  const items = itemsOf(component);
  const t = useFnbT();
  const addToCartLabel = getText(items, 'add_to_cart_label') || t('pdp.addToCart');

  // The selected variant defaults to ปลีก (retail) via a PURE derivation in
  // useFnbPdpSelection — no init effect here, so the price/pill never flash
  // `variants[0]` before switching. A pill tap sets the explicit index.

  // ── Demo size + add to cart ─────────────────────────────────────────────────
  // No quantity stepper: the variant (ปลีก unit vs ยกลัง pack) IS the quantity
  // choice, so each tap of Add to cart adds one of the selected variant. Buying
  // two units = tap twice (the cart merges same-variant lines).
  const [size, setSize] = useState('250 ก.');

  const onHand = variantOnHand(selectedVariant);
  const remaining = remainingForVariant(onHand, cart.items, selectedVariant?.id ?? '');
  const packQty = selectedOffer?.qty ?? 1;
  const canAdd = !!product && !!selectedVariant && !!selectedOffer && offerIsSellable(remaining, packQty);
  const onAdd = () => {
    if (!product || !selectedVariant || !selectedOffer || !offerIsSellable(remaining, packQty)) return;
    cart.addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productHandle: product.handle,
      title: product.title,
      variantTitle: selectedOffer.title,
      image: heroImg || product.thumbnail || product.image_url || null,
      priceCents: Math.round(selectedOffer.priceMajor * 100),
      currencyCode: currency || 'THB',
      quantity: 1,
      bundleId: selectedOffer.bundleId,
      packQty: selectedOffer.qty,
    });
  };

  return (
    <>
      {showVariantRow || showPackRow ? (
        <div className="mt-6 space-y-5">
          {showVariantRow ? (
            <div>
              <div className="mb-2 text-sm font-bold text-foreground">{t('pdp.options')}</div>
              <div className="flex flex-wrap gap-2">
                {visibleVariants.map((r) => (
                  <button
                    key={r.variantId}
                    type="button"
                    onClick={() => actions.setSelectedVariantIx(r.ix)}
                    className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-shadow active:scale-95 motion-reduce:transition-none ${selectedOffer?.variantId === r.variantId ? 'bg-muted text-primary shadow-[inset_0_0_0_2px] shadow-primary' : 'bg-card text-foreground shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'}`}
                  >
                    {r.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {showPackRow ? (
            <PdpBundlePills
              choices={packChoices}
              selectedBundleId={selectedOffer?.bundleId ?? null}
              isAvailable={(c) => offerIsSellable(remaining, c.qty)}
              onSelect={(id) => {
                const hit = packChoices.find((c) => c.bundleId === id);
                if (hit) actions.setSelectedVariantIx(hit.ix);
              }}
            />
          ) : null}
        </div>
      ) : isLoading ? (
        // Live product still loading — skeleton pills, NEVER the demo sizes (they
        // would flash before the real ปลีก/ยกลัง pills arrive).
        <div className="mt-6" aria-hidden><div className="mb-2 h-5 w-16 animate-pulse rounded bg-muted" /><div className="flex flex-wrap gap-2">{[0, 1].map((i) => (
          <div key={i} className="h-[42px] w-24 animate-pulse rounded-full bg-muted" />
        ))}</div></div>
      ) : !identifier ? (
        // Editor preview only (no live product to load): the demo size pills.
        <div className="mt-6"><div className="mb-2 text-sm font-bold text-foreground">{t('pdp.size')}</div><div className="flex flex-wrap gap-2">{['250 ก.', '500 ก.', '1 กก.'].map((s) => (
          <button key={s} type="button" onClick={() => setSize(s)} className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-shadow active:scale-95 motion-reduce:transition-none ${size === s ? 'bg-muted text-primary shadow-[inset_0_0_0_2px] shadow-primary' : 'bg-card text-foreground shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'}`}>{s}</button>
        ))}</div></div>
      ) : null}

      <div className="mt-6 flex gap-3">
        {canAdd
          ? <button type="button" onClick={onAdd} className={ctaCls}><ShoppingBag className="h-5 w-5" strokeWidth={2} /> {addToCartLabel}</button>
          : product && selectedVariant && selectedOffer
            ? <button type="button" disabled className={`${ctaCls} cursor-not-allowed opacity-45`}><ShoppingBag className="h-5 w-5" strokeWidth={2} /> {t('pdp.soldOut')}</button>
          : isLoading
            ? <div className="h-[52px] w-full animate-pulse rounded-full bg-muted" aria-hidden />
            : <a href={resolve('/store')} className={ctaCls}><ShoppingBag className="h-5 w-5" strokeWidth={2} /> {t('pdp.viewAll')}</a>}
      </div>
    </>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-variant',
  name: 'Variant & cart',
  category: 'Commerce',
  theme: 'gen-y-food',
  description:
    'PDP purchase cluster: variant pills, quantity stepper and add-to-cart. Bound to live Medusa variants; carries the product-mode commerce fields.',
  tags: ['pdp', 'variant', 'cart', 'commerce', 'gen-y-food'],
  fields: [
    { name: 'add_to_cart_label', kind: 'text', label: 'Add-to-cart label', translatable: true, default: 'เพิ่มลงตะกร้า' },
    ...PRODUCT_DETAIL_SETTINGS_FIELDS,
    // The buy-box owns the REST of the commerce fields (title/gallery/
    // description are distributed to their own atoms): variants+prices, status,
    // handle, type, tags, dimensions, meta, etc.
    ...pickCommerceFields(...VARIANT_ATOM_COMMERCE_FIELDS),
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-variant', component: BlockFnbPdpVariant, schema };
export default descriptor;
