// Shared data hooks for the DECOMPOSED gen-y-food PDP.
//
// The monolithic `FnbProductDetail` owned the product fetch + all derived values
// and kept them in local component state. The decomposed atoms each call these
// hooks instead. `products.get` is fetched once and de-duped by React Query (same
// keySuffix `['fnb-pdp', identifier]` across every atom), so calling
// `useFnbPdpProduct` from N atoms is one network request. Selection state
// (variant / image / accordion) is shared via `fnbPdpStore`; only the variant
// atom writes the selected variant, the gallery writes the active image and the
// accordions atom writes the open index — everything else is read-only.
import { useMemo } from 'react';

import { useShopQuery } from '@sparti/site-engine/features/shop/useShopDb';
import { useBrandCurrency } from '@sparti/site-engine/features/shop/useBrandCommerceSettings';

import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import { getText, getImageUrl, getArray, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { usePageContext, useResolveLink } from '@sparti/site-engine/features/cms/themes/master/PageContext';

import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { resolveVariantSalePrice } from '@sparti/site-engine/features/cms/themes/shared/salePrice';
import type { GalleryImage } from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { expandQuantityOffers, type SellableOffer } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';
import { packSelectorTitle } from '@sparti/site-engine/features/shop/pdp/pdpBundleChoices';
import { useFnbPdpStore, type FnbPdpSelectionActions, type FnbPdpSelectionState } from './fnbPdpStore';

// ── Money + demo fallbacks (verbatim from the monolith) ──────────────────────
const baht = (n: number) => '฿' + n.toLocaleString('en-US');

const PDP_ACC = [
  { t: 'รายละเอียดสินค้า', b: 'แซลมอนนอร์เวย์เกรดซาชิมิ คัดสดทุกวัน หั่นพร้อมเสิร์ฟ บรรจุสุญญากาศ คงความสดและรสชาติ' },
  { t: 'วิธีเก็บรักษา', b: 'เก็บช่องแช่แข็ง −18°C ได้ 30 วัน · ละลายในช่องเย็น 6–8 ชม. ก่อนรับประทาน' },
  { t: 'การจัดส่ง', b: 'จัดส่งแบบควบคุมความเย็นตามรอบประจำสัปดาห์ ส่งฟรีเมื่อสั่งครบ ฿1,000' },
];

// Neutral fallback for a LIVE product that has no description yet — never show
// the salmon demo copy on an unrelated product (e.g. a cap). The salmon demo
// text is only used in preview when there is no live product at all.
const GENERIC_DESC = 'สินค้าคุณภาพคัดสรรจาก Gen Y Food · สอบถามรายละเอียดหรือสั่งซื้อผ่าน LINE ได้เลย';

export interface PdpProduct {
  id: string; title: string; handle: string | null; description: string | null;
  thumbnail: string | null; image_url: string | null; thumbnail_url: string | null;
  collection_title?: string | null; product_type?: string | null;
}
export interface PdpVariant {
  id: string;
  title: string | null;
  price_amount?: number | null;
  price_cents?: number | null;
  metadata?: Record<string, unknown> | null;
  manage_inventory?: boolean | null;
  inventory_qty?: number | null;
  inventory_quantity?: number | null;
}

/** Resolve the product handle: a fixed CMS field wins, else the `/products/<handle>` URL segment. */
export function readPdpIdentifier(items: ComponentSchema['items']): string | null {
  const fixed = getText(items, 'productId') || getText(items, 'handle') || getText(items, 'product');
  if (fixed) return fixed;
  if (typeof window === 'undefined') return null;
  const parts = window.location.pathname.split('/').filter(Boolean);
  for (const key of ['products', 'product']) {
    const idx = parts.indexOf(key);
    if (idx >= 0 && parts[idx + 1] && parts[idx + 1] !== ':slug') return decodeURIComponent(parts[idx + 1]);
  }
  return null;
}

export interface FnbPdpAccordion { t: string; b: string }

export interface FnbPdpCore {
  items: ComponentSchema['items'];
  identifier: string | null;
  brandId: string | null;
  currency: string;
  money: (n: number) => string;
  cart: ReturnType<typeof useCart>;
  resolve: (path: string) => string;
  // Live product payload.
  product: PdpProduct | undefined;
  variants: PdpVariant[];
  images: string[];
  isLoading: boolean;
  // Product-derived display values.
  title: string;
  eyebrow: string;
  desc: string;
  accordions: FnbPdpAccordion[];
}

/** Read-only product data + product-derived display values. No selection state,
 *  so atoms that only show product copy never re-render on a variant tap. */
export function useFnbPdpProduct(component: ComponentSchema, brand?: BrandDesignRow | null): FnbPdpCore {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const { brandId: ctxBrandId, langCode, salesChannelId } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const currency = useBrandCurrency(brandId);
  const money = (n: number) => ((currency || 'THB').toUpperCase() === 'THB' ? baht(n) : `${currency} ${n.toLocaleString()}`);
  const cart = useCart(brandId);

  const identifier = readPdpIdentifier(items);
  const query = useShopQuery<{ product: PdpProduct; variants: PdpVariant[]; images: { url: string }[] }>({
    brandId, action: 'products.get', params: { id: identifier ?? '' }, enabled: !!identifier,
    salesChannelId, langCode, keySuffix: ['fnb-pdp', identifier ?? ''],
  });
  const data = query.data?.ok ? query.data.data : undefined;
  const product = data?.product;

  // Commerce overrides: when this PDP is edited in the visual builder, the
  // section's items carry the live product's fields (p_title, p_gallery, …) so
  // edits preview instantly. On the live storefront those items are absent (the
  // overlay is stripped on save), so we fall back to live catalog data.
  const overrideActive = items.some((it) => it?.key === 'p_title' || it?.key === 'p_gallery');
  const ov = (key: string) => (overrideActive ? getText(items, key) : '');
  const overrideGallery = overrideActive ? (getArray(items, 'p_gallery') as GalleryImage[]) : [];

  // Gallery: editor override → live images → live thumbnail → CMS demo image.
  const images = useMemo(() => {
    const liveImgs = (data?.images ?? []).map((i) => i.url).filter(Boolean);
    if (product && !liveImgs.length) { const t = product.thumbnail || product.image_url || product.thumbnail_url; if (t) liveImgs.push(t); }
    const demoImg = getImageUrl(items, 'image');
    const overrideImgs = overrideGallery.map((g) => g?.url).filter((u): u is string => !!u);
    return overrideImgs.length ? overrideImgs : liveImgs.length ? liveImgs : (demoImg ? [demoImg] : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.images, product, items]);

  const variants = data?.variants ?? [];

  // Never flash CMS salmon demo copy on a live `/products/<handle>` wait.
  const title = ov('p_title') || product?.title || (identifier ? '' : 'แซลมอนซาชิมิ พรีเมียม');
  const eyebrow = ov('p_type') || product?.collection_title || product?.product_type || (identifier ? '' : 'ของสดคัดพิเศษ');
  const desc = ov('p_description') || product?.description || (identifier ? GENERIC_DESC : 'แซลมอนนอร์เวย์เกรดซาชิมิ คัดสดทุกวัน เนื้อแน่น มันกำลังดี เหมาะกับซาชิมิ ซูชิ และดงบุริ');
  const accordions: FnbPdpAccordion[] = [{ t: PDP_ACC[0].t, b: ov('p_description') || product?.description || (product ? GENERIC_DESC : PDP_ACC[0].b) }, PDP_ACC[1], PDP_ACC[2]];

  return {
    items,
    identifier,
    brandId,
    currency: currency || 'THB',
    money,
    cart,
    resolve,
    product,
    variants,
    images,
    isLoading: !!identifier && query.isLoading,
    title,
    eyebrow,
    desc,
    accordions,
  };
}

export interface FnbPdpSelection {
  state: FnbPdpSelectionState;
  actions: FnbPdpSelectionActions;
  /** Effective selected index: the user's tap when they've made one, else the
   *  derived ปลีก (retail) default. Atoms highlight the pill with THIS, not the
   *  raw store index (which is -1 until the first tap). */
  selectedVariantIx: number;
  selectedVariant: PdpVariant | undefined;
  selectedOffer: SellableOffer | undefined;
  offers: SellableOffer[];
  priceAmt: number | null;
  compareAtAmt: number | null;
  displayCents: number | null;
  heroImg: string;
  galleryImgs: string[];
}

/** Store-bound selection derivations shared by the gallery + price + variant
 *  atoms. Pure (no effects) — only the gallery atom runs the active-image effect.
 *  The default variant is DERIVED here (not written by an effect) so the price
 *  opens on the retail unit price with no flash of `variants[0]` first. */
export function useFnbPdpSelection(core: FnbPdpCore): FnbPdpSelection {
  const { identifier, variants, images } = core;
  const [state, actions] = useFnbPdpStore(identifier);

  // Default to the ปลีก (unit/retail) variant so the PDP opens on the unit price;
  // the customer taps the ยกลัง pill for the wholesale/case price. Derived purely
  // (no effect) — an effect would run AFTER the first paint and briefly show
  // `variants[0]` (often the ยกลัง case price) before switching to retail.
  const variantIdsKey = variants.map((v) => v.id).join('|');
  const offers = useMemo(
    () =>
      expandQuantityOffers(variants, {
        unitLabel: (v) => packSelectorTitle(1),
      }),
    [variantIdsKey, variants],
  );

  const defaultVariantIx = useMemo(() => {
    const retailIx = offers.findIndex((o) => !o.bundleId && o.title.includes('ปลีก'));
    return retailIx >= 0 ? retailIx : 0;
  }, [offers]);

  const selectedVariantIx = state.selectedVariantIx >= 0 ? state.selectedVariantIx : defaultVariantIx;
  const selectedOffer = offers[selectedVariantIx] ?? offers[0];
  const selectedVariant = variants.find((v) => v.id === selectedOffer?.variantId) ?? variants[0];

  const priced = useMemo(() => {
    if (selectedOffer?.bundleId) {
      const cents = Math.round(selectedOffer.priceMajor * 100);
      return { displayCents: cents, compareAtCents: null };
    }
    return resolveVariantSalePrice(selectedVariant);
  }, [selectedOffer, selectedVariant]);
  const priceAmt = priced.displayCents != null ? priced.displayCents / 100 : null;
  const compareAtAmt = priced.compareAtCents != null ? priced.compareAtCents / 100 : null;
  const displayCents = priced.displayCents;

  const packGallery = selectedOffer?.imageUrls ?? [];
  const galleryImgs = packGallery.length ? packGallery : images;
  const heroImg = galleryImgs[Math.min(state.activeImg, Math.max(0, galleryImgs.length - 1))] || '';

  return { state, actions, selectedVariantIx, selectedVariant, selectedOffer, offers, priceAmt, compareAtAmt, displayCents, heroImg, galleryImgs };
}
