/**
 * FnB Store — theme registry.
 *
 * A reusable, bilingual (TH/EN) food & beverage commerce theme. All sections —
 * marketing, hero, and commerce surfaces (PDP / cart / checkout / order-confirmed)
 * — are bespoke FnB components: token-driven, Emil-polished, translatable copy.
 */
import type { ComponentType } from 'react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';

import { FnbHeader, FnbFooter } from './sections/FnbChrome';
import { FnbHero } from './sections/FnbHero';
import { FnbUsp, FnbSteps, FnbCategories, FnbFeature, FnbStory, FnbDelivery, FnbCta } from './sections/FnbSections';
import { FnbBlogList, FnbBlogPost } from './sections/FnbBlog';
import { FnbProductGrid } from './sections/FnbProductGrid';
import { FnbShopBrowser } from './sections/FnbShopBrowser';
import { FnbCollection } from './sections/FnbCollection';
import { FnbCart, FnbCheckout, FnbProductDetail, FnbOrderConfirmed } from './sections/FnbCommerce';
import { FNB_STORE_SECTION_SCHEMAS as FNB_STORE_FLAT_SCHEMAS } from './sections/fnbStore.schema';
import { FnbCheckoutSchema } from './sections/FnbCheckout.schema';
// Composition layer: the converted bare `block-fnb-*` blocks + their Section/
// Container presets (the Puck composition model). Globbed from `./blocks/*.tsx`.
// These are gen-y-food-scoped — they are NOT added to the sparti-builder drawer.
import { FNB_STORE_BLOCK_PRESETS, FNB_STORE_BLOCK_REGISTRY, FNB_STORE_BLOCK_SCHEMAS } from './blocks';

type FnbSectionComponent = ComponentType<{ component: ComponentSchema; brand?: BrandDesignRow | null }>;

export const FNB_STORE_COMPONENT_REGISTRY: Record<string, FnbSectionComponent> = {
  'fnb-header': FnbHeader,
  'fnb-footer': FnbFooter,
  'fnb-hero': FnbHero,
  'fnb-usp': FnbUsp,
  'fnb-steps': FnbSteps,
  'fnb-categories': FnbCategories,
  'fnb-product-grid': FnbProductGrid,
  'fnb-shop-browser': FnbShopBrowser,
  'fnb-collection': FnbCollection,
  'fnb-feature': FnbFeature,
  'fnb-story': FnbStory,
  'fnb-delivery': FnbDelivery,
  'fnb-cta': FnbCta,
  // commerce surfaces — bespoke FnB (token-driven, Thai, Emil motion)
  'fnb-product-detail': FnbProductDetail,
  'fnb-cart': FnbCart,
  'fnb-checkout': FnbCheckout,
  'fnb-order-confirmed': FnbOrderConfirmed,
  // Blog sections — archive grid + post template
  'fnb-blog-list': FnbBlogList,
  'fnb-blog-post': FnbBlogPost,
  // Converted composition blocks (block-fnb-*) — render inside Section/Container.
  ...FNB_STORE_BLOCK_REGISTRY,
};

export const FNB_STORE_SECTION_CATALOG: Array<{ id: string; name: string; category?: string; description?: string }> = [
  { id: 'fnb-header', name: 'Header', category: 'Navigation' },
  { id: 'fnb-footer', name: 'Footer', category: 'Navigation' },
  { id: 'fnb-hero', name: 'Hero', category: 'Hero' },
  { id: 'fnb-usp', name: 'USP Strip', category: 'Content' },
  { id: 'fnb-steps', name: 'How It Works', category: 'Content' },
  { id: 'fnb-categories', name: 'Category Grid', category: 'Commerce' },
  { id: 'fnb-product-grid', name: 'Product Grid', category: 'Commerce' },
  { id: 'fnb-shop-browser', name: 'Shop Browser', category: 'Commerce', description: 'Full store — dynamic category sidebar (mobile sheet) + live product grid.' },
  { id: 'fnb-collection', name: 'Collection / Category', category: 'Commerce', description: 'Clean category landing — filter pills + product grid.' },
  { id: 'fnb-feature', name: 'Feature Banner', category: 'Content' },
  { id: 'fnb-story', name: 'Brand Story', category: 'Content' },
  { id: 'fnb-delivery', name: 'Delivery Teaser', category: 'Content' },
  { id: 'fnb-cta', name: 'CTA Band', category: 'Content' },
  { id: 'fnb-product-detail', name: 'Product Detail', category: 'Commerce' },
  { id: 'fnb-cart', name: 'Cart', category: 'Commerce' },
  { id: 'fnb-checkout', name: 'Checkout', category: 'Commerce' },
  { id: 'fnb-order-confirmed', name: 'Order Confirmed', category: 'Commerce' },
  { id: 'fnb-blog-list', name: 'Blog Archive', category: 'Content', description: 'Article grid — fetches published posts for the brand.' },
  { id: 'fnb-blog-post', name: 'Blog Post', category: 'Content', description: 'Full-width hero + body for a single editorial post.' },
];

// Runtime commerce views — collection/cart/order-confirmed render live Sparti
// Store state, so they have no editable fields BY DESIGN. Checkout now spreads
// CHECKOUT_COMMERCE_FIELDS (payment processors + contact/shipping/coupon toggles).
const runtimeView = (id: string, name: string, description: string): SectionSchema => ({
  id,
  name,
  category: 'Commerce',
  description,
  theme: 'gen-y-food',
  ai: { exclude: true },
  fields: [],
});

export const FNB_STORE_SECTION_SCHEMAS: Record<string, SectionSchema> = {
  ...FNB_STORE_FLAT_SCHEMAS,
  // Converted composition block schemas (block-fnb-*).
  ...FNB_STORE_BLOCK_SCHEMAS,
  'fnb-collection': runtimeView('fnb-collection', 'Collection / Category', 'Live category landing — filter pills + product grid from the catalog.'),
  'fnb-cart': runtimeView('fnb-cart', 'Cart', "Live cart view — renders the shopper's current cart."),
  'fnb-checkout': FnbCheckoutSchema,
  'fnb-order-confirmed': runtimeView('fnb-order-confirmed', 'Order Confirmed', 'Live order-confirmation view for the completed purchase.'),
};

// Section presets (Section → Container [→ block] trees) for the converted blocks.
// Picked up by the central theme registry as THEMES['gen-y-food'].presets and
// surfaced in the "+" Sections picker — gen-y-food only.
export const FNB_STORE_SECTION_PRESETS = FNB_STORE_BLOCK_PRESETS;
