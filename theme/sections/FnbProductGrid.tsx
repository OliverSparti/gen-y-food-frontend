import { useMemo } from 'react';
import { ShoppingBag, ArrowRight, Eye } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getButton, getArray, getEntryField, getEntryImageSrc, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext, useCommerceArchiveBase } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useStorefrontCategories } from '@sparti/site-engine/features/cms/themes/shared/categoryLinks';
import { useShopQuery } from '@sparti/site-engine/features/shop/useShopDb';
import { useBrandCurrency } from '@sparti/site-engine/features/shop/useBrandCommerceSettings';
import { useStorefrontUI } from '@sparti/site-engine/features/cms/themes/shared/useStorefrontUI';
import {
  buildProductListParams,
  defaultProductDisplay,
  orderByPicked,
  parseProductDisplay,
  type ProductDisplayValue,
} from '@sparti/site-engine/features/cms/themes/shared/productDisplay';
import { useFnbT } from '../lib/i18n';
import { packPriceMajors } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';
import { resolveProductSalePrice, resolveVariantSalePrice } from '@sparti/site-engine/features/cms/themes/shared/salePrice';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

interface ShopVariant {
  id: string;
  title: string | null;
  price_cents?: number | null;
  price_amount?: string | null;
  metadata?: Record<string, unknown> | null;
  manage_inventory?: boolean | null;
  inventory_qty?: number | null;
  inventory_quantity?: number | null;
}
interface ShopProduct {
  id: string;
  title: string;
  handle: string | null;
  status: string;
  image_url: string | null;
  thumbnail_url: string | null;
  price?: number | null;
  calculated_price?: number | null;
  min_price?: number | null;
  first_sale_price?: unknown;
  variants?: ShopVariant[];
}

const priceOf = (p: ShopProduct): number | null => {
  const v = p.price ?? p.calculated_price ?? p.min_price;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

// Gen Y products carry a "ประเภทราคา" attribute with a ปลีก (unit/retail) variant
// and a ยกลัง (wholesale/case) variant. Cards lead with the UNIT/retail price and
// show the wholesale price as a secondary line. Prices come from the variant
// `price_amount` (already whole baht — the same value the PDP renders). The
// list-level `price` field is moneyToCents (×100), so it's only a ÷100 fallback.
const amtOf = (v: ShopVariant): number | null => {
  const n = Number(v.price_amount);
  return Number.isFinite(n) ? n : null;
};
const variantAmts = (p: ShopProduct): number[] =>
  (p.variants ?? []).map(amtOf).filter((n): n is number => n != null);
const baseBaht = (p: ShopProduct): number | null => {
  const v = priceOf(p);
  return v != null ? v / 100 : null;
};
const retailOf = (p: ShopProduct): number | null => {
  const packs = packPriceMajors(p.variants ?? []);
  if (packs.retail != null) return packs.retail;
  const rt = (p.variants ?? []).find((v) => (v.title ?? '').includes('ปลีก'));
  const val = rt ? amtOf(rt) : null;
  if (val != null) return val;
  const amts = variantAmts(p);
  return amts.length ? Math.min(...amts) : baseBaht(p);
};
const wholesaleOf = (p: ShopProduct): number | null => {
  const packs = packPriceMajors(p.variants ?? []);
  if (packs.wholesale != null) return packs.wholesale;
  const ws = (p.variants ?? []).find((v) => /ยกลัง|ขายส่ง/.test(v.title ?? ''));
  const val = ws ? amtOf(ws) : null;
  if (val != null) return val;
  const amts = variantAmts(p);
  return amts.length ? Math.max(...amts) : baseBaht(p);
};

interface Card { title: string; image: string; price: string; compareAt?: string; subPrice?: string; badge?: string; href: string; handle?: string; }

// Reusable product card — same look for live catalog + curated featured items.
function ProductCard({ c, resolve, onQuickView }: { c: Card; resolve: (l: string) => string; onQuickView?: (handle: string) => void }) {
  const href = resolve(c.href);
  const t = useFnbT();
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-card shadow-sm transition-transform duration-200 hover:-translate-y-1.5 hover:shadow-md motion-reduce:transition-none">
      <div className="relative">
        <a href={href} className="relative block aspect-square overflow-hidden bg-muted">
          {c.badge && (
            <span className="absolute left-3 top-3 z-10 rounded-full bg-primary px-2.5 py-1 text-[0.7rem] font-bold text-primary-foreground shadow-sm">{c.badge}</span>
          )}
          {c.image
            ? <img src={c.image} alt={c.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
            : null}
        </a>
        {/* Quick-view trigger sits OUTSIDE the <a> so the admin link-interceptor
            (capture-phase, navigates on closest('a')) doesn't hijack the click. */}
        {c.handle && onQuickView && (
          <button type="button" aria-label={`${t('grid.quickViewOf')} ${c.title}`}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onQuickView(c.handle!); }}
            className="absolute inset-x-3 bottom-3 z-10 inline-flex translate-y-2 items-center justify-center gap-1.5 rounded-full bg-background/95 px-4 py-2.5 text-sm font-bold text-foreground opacity-0 shadow-md backdrop-blur transition-[opacity,transform] duration-200 ease-out hover:bg-primary hover:text-primary-foreground active:scale-[0.97] group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none">
            <Eye className="h-4 w-4" strokeWidth={2.2} /> {t('grid.quickView')}
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <a href={href} className="text-base font-bold leading-snug text-foreground transition-colors hover:text-primary">{c.title}</a>
        <div className="mt-auto flex items-end justify-between pt-3">
          <div className="flex flex-col leading-tight">
            <span className="text-lg font-extrabold text-foreground">{c.price}</span>
            {c.compareAt && <span className="mt-0.5 text-xs font-medium text-muted-foreground line-through">{c.compareAt}</span>}
            {c.subPrice && <span className="mt-0.5 text-xs font-medium text-muted-foreground">{c.subPrice}</span>}
          </div>
          <a href={href} aria-label={`${t('grid.viewItem')} ${c.title}`}
             className="grid h-11 w-11 place-items-center rounded-full bg-muted text-primary transition-transform hover:bg-primary hover:text-primary-foreground active:scale-90 motion-reduce:transition-none">
            <ShoppingBag className="h-5 w-5" strokeWidth={2} />
          </a>
        </div>
      </div>
    </article>
  );
}

// Live product grid. Prefers the brand catalog; falls back to curated featured
// items (editable in Puck) so the homepage is never empty; placeholders last.
export function FnbProductGrid({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const t = useFnbT();
  const { brandId: ctxBrandId, langCode } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const currency = useBrandCurrency(brandId);
  const ui = useStorefrontUI(brandId);

  const title = getText(items, 'title');
  const subtitle = getText(items, 'subtitle');
  const viewAll = getButton(items, ['view_all']);
  // Display rule (product_display field). Legacy pages without a `display` item
  // fall back to a deterministic auto/newest rule capped by the old `limit`
  // number field. Manual mode with zero picks also behaves as auto.
  const legacyLimit = Math.max(1, Math.min(24, Number.parseInt(getText(items, 'limit'), 10) || 8));
  const rule = useMemo<ProductDisplayValue>(() => {
    const stored = parseProductDisplay(getText(items, 'display'));
    const base = stored ?? { ...defaultProductDisplay(), limit: legacyLimit };
    return base.mode === 'manual' && base.picked.length === 0 ? { ...base, mode: 'auto' } : base;
  }, [items, legacyLimit]);
  const limit = rule.mode === 'manual'
    ? Math.max(1, Math.min(24, rule.picked.length))
    : Math.max(1, Math.min(24, rule.limit));
  const cols = getText(items, 'columns') === '3' ? 3 : 4;
  const gridCols = cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4';

  // Category filter — two URL shapes, both resolved against the live catalog
  // (categories.list is public-read) so labels are never hardcoded:
  //   • legacy `?categoryId=pcat_…` query param
  //   • `/<shop-slug>/<category-handle>` path tail — the shop page marked
  //     page_type='archive' + page_category='category' serves these URLs
  //     (resolve-tenant-page SHOP ARCHIVE branch); works in previews too since
  //     only the LAST path segment is matched.
  const categories = useStorefrontCategories(brandId);
  const archiveBase = useCommerceArchiveBase();

  const qsCategoryId = typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('categoryId') ?? undefined)
    : undefined;
  const pathParts = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean) : [];
  const pathTail = pathParts.length > 0 ? decodeURIComponent(pathParts[pathParts.length - 1]) : '';
  const pathCategory = !qsCategoryId && pathTail ? categories.find((c) => (c.handle ?? '') === pathTail) : undefined;
  const categoryId = qsCategoryId ?? pathCategory?.id;
  const category = qsCategoryId ? categories.find((c) => c.id === qsCategoryId) : pathCategory;
  // "View all" clears the filter — the archive's CURRENT slug when marked
  // (survives shop-page renames; resolve() keeps admin previews in-shell),
  // else parent path / own path as before.
  const clearHref = archiveBase
    ? resolve(archiveBase)
    : typeof window !== 'undefined'
      ? (qsCategoryId ? window.location.pathname : `/${pathParts.slice(0, -1).join('/')}` || '/')
      : '/';

  // Only PUBLISHED products may fill grid slots — a fresh catalog often has
  // recently-added drafts (placeholders, half-finished imports) that would
  // otherwise crowd out the row. The display rule decides WHICH products:
  //   • auto   — buildProductListParams (source filter + sort + sold-window),
  //              the exact query the editor modal previews.
  //   • manual — an `ids` fetch, reordered to the picked order below.
  // A URL category (archive page) overrides the rule's source filter but keeps
  // an auto rule's sort, so "best sellers" stays true inside a category.
  const params = useMemo<Record<string, unknown>>(() => {
    if (!categoryId) return buildProductListParams(rule);
    const base = rule.mode === 'auto' ? buildProductListParams(rule) : { with_variants: true, status: 'published' };
    return { ...base, ids: undefined, limit, category_id: categoryId };
  }, [categoryId, rule, limit]);
  const query = useShopQuery<{ products: ShopProduct[] }>({ brandId, action: 'products.list', params, langCode });
  const live = useMemo<ShopProduct[]>(() => {
    const rows = query.data?.ok
      ? (query.data.data?.products ?? []).filter((p) => p.status === 'active' || p.status === 'published')
      : [];
    if (rule.mode === 'manual' && !categoryId) return orderByPicked(rows, rule.picked).slice(0, limit);
    return rows.slice(0, limit);
  }, [query.data, categoryId, limit, rule]);
  // Default to THB (this is a Thai F&B theme) and render the ฿ symbol rather
  // than the raw code, matching FnbCollection / FnbCommerce.
  const isThb = (currency || 'THB').toUpperCase() === 'THB';
  const sym = isThb ? '฿' : `${currency} `;
  const fmt = (n: number) => isThb ? '฿' + n.toLocaleString('en-US') : `${currency} ${n.toLocaleString()}`;

  const featured: Card[] = getArray(items, 'featured').map((e) => ({
    title: getEntryField(e, 'title'),
    image: getEntryImageSrc(e, ['image', 'src']),
    price: getEntryField(e, 'price'),
    badge: getEntryField(e, 'badge'),
    href: getEntryField(e, 'href') || '/store',
  })).filter((c) => c.title);

  const cards: Card[] = live.length > 0
    ? live.map((p) => {
        const rt = (p.variants ?? []).find((v) => (v.title ?? '').includes('ปลีก'));
        const priced = rt
          ? resolveVariantSalePrice(rt)
          : resolveProductSalePrice({
              first_price_cents: retailOf(p) != null ? Math.round((retailOf(p) as number) * 100) : null,
              first_sale_price: p.first_sale_price,
            });
        const displayBaht = priced.displayCents != null ? priced.displayCents / 100 : retailOf(p);
        const compareBaht = priced.compareAtCents != null ? priced.compareAtCents / 100 : null;
        const ws = wholesaleOf(p);
        const showWholesale = displayBaht != null && ws != null && ws !== displayBaht && ws !== compareBaht;
        const tracked = (p.variants ?? []).filter((v) => v.manage_inventory === true);
        const soldOut = tracked.length > 0 && tracked.every((v) => (v.inventory_qty ?? v.inventory_quantity ?? 0) <= 0);
        return {
          title: p.title,
          image: p.image_url || p.thumbnail_url || '',
          price: displayBaht != null ? fmt(displayBaht) : (ws != null ? fmt(ws) : sym),
          compareAt: compareBaht != null ? fmt(compareBaht) : undefined,
          subPrice: showWholesale ? `${t('price.wholesale')} ${fmt(ws as number)}` : undefined,
          badge: soldOut ? t('pdp.soldOut') : undefined,
          href: `/products/${p.handle ?? p.id}`,
          handle: p.handle ?? p.id,
        };
      })
    : featured;

  const showPlaceholders = cards.length === 0;
  const placeholders = Array.from({ length: Math.min(limit, cols) });

  return (
    <section className="mx-auto max-w-[1240px] px-4 py-14 md:px-8 md:py-20">
      {(title || viewAll?.content || categoryId) && (
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            {title && <h2 className="font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{title}</h2>}
            {subtitle && !categoryId && <p className="mt-1.5 text-muted-foreground">{subtitle}</p>}
            {categoryId && (
              <p className="mt-1.5 flex items-center gap-2 text-sm text-muted-foreground">
                <span>{category?.name ?? t('grid.category')}</span>
                <a href={clearHref} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground">
                  × {t('grid.viewAll')}
                </a>
              </p>
            )}
          </div>
          {viewAll?.content && (
            <a href={resolve(viewAll.link)} className="group inline-flex items-center gap-1.5 font-bold text-primary">
              {viewAll.content}
              <ArrowRight className="h-[18px] w-[18px] transition-transform group-hover:translate-x-1" />
            </a>
          )}
        </div>
      )}

      <div className={`grid grid-cols-2 gap-4 md:gap-5 ${gridCols}`}>
        {showPlaceholders
          ? placeholders.map((_, i) => (
              <a key={i} href={resolve('/store')} className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-sm">
                <div className="flex aspect-square items-center justify-center bg-muted text-xs text-muted-foreground">Product {i + 1}</div>
                <div className="p-4"><div className="text-base font-bold text-foreground">Sample product {i + 1}</div><div className="mt-2 text-lg font-extrabold text-foreground">{sym}—</div></div>
              </a>
            ))
          : cards.map((c, i) => <ProductCard key={i} c={c} resolve={resolve} onQuickView={ui.openQuickView} />)}
      </div>

      {showPlaceholders && (
        <p className="mt-6 rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
          {t('grid.empty')}
        </p>
      )}
    </section>
  );
}
