import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useInfiniteQuery, keepPreviousData } from '@tanstack/react-query';
import { ShoppingBag, Eye, LayoutGrid, ChevronDown, X, ArrowUpDown, Loader2, Search } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext, useCommerceArchiveBase } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useStorefrontCategories, type StorefrontCategory } from '@sparti/site-engine/features/cms/themes/shared/categoryLinks';
import { useShopQuery, callShopDb } from '@sparti/site-engine/features/shop/useShopDb';
import { useBrandCurrency } from '@sparti/site-engine/features/shop/useBrandCommerceSettings';
import { useStorefrontUI } from '@sparti/site-engine/features/cms/themes/shared/useStorefrontUI';
import { useFnbT, isFnbEnglish, type FnbStrKey } from '../lib/i18n';
import { packPriceMajors } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';
import { resolveProductSalePrice, resolveVariantSalePrice } from '@sparti/site-engine/features/cms/themes/shared/salePrice';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

// Sort options map to the `products.list` `sort` param (server-side ORDER BY,
// required for correctness across infinite-scroll pages). 'featured' is the
// default historical order (created_at DESC).
const SORT_OPTIONS: Array<{ value: string; key: FnbStrKey }> = [
  { value: 'featured', key: 'shop.sortFeatured' },
  { value: 'newest', key: 'shop.sortNewest' },
  { value: 'price_asc', key: 'shop.sortPriceAsc' },
  { value: 'price_desc', key: 'shop.sortPriceDesc' },
  { value: 'name_asc', key: 'shop.sortNameAsc' },
];

interface ShopVariant { id: string; title: string | null; price_cents?: number | null; price_amount?: string | null; metadata?: Record<string, unknown> | null; }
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

// The list-level `price` is moneyToCents (×100); the whole-baht value is the
// variant `price_amount` (the same value the PDP renders). Cards read that.
const priceOf = (p: ShopProduct): number | null => {
  const v = p.price ?? p.calculated_price ?? p.min_price;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

// Gen Y products carry a "ประเภทราคา" attribute (ปลีก unit/retail + ยกลัง
// wholesale/case). Cards lead with the UNIT/retail price and show wholesale as a
// secondary line. Amounts come from the whole-baht variant `price_amount`; the
// list `price` is moneyToCents (×100), so it's only a ÷100 fallback.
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

interface Card { title: string; image: string; price: string; compareAt?: string; subPrice?: string; href: string; handle: string; }

interface Cat { id: string; label: string; handle: string | null; count: number; }

// Split a bilingual "ENGLISH / ไทย" category name into the active language's
// half. Categories are authored as "APPETIZERS / เมนูทานเล่น"; the storefront
// shows only the Thai (default) or English side so the rail reads cleanly.
function catLabel(name: string, english: boolean): string {
  const raw = (name ?? '').trim();
  const slash = raw.indexOf('/');
  if (slash < 0) return raw;
  const before = raw.slice(0, slash).trim();
  const after = raw.slice(slash + 1).trim();
  if (!before) return after;
  if (!after) return before;
  return english ? before : after;
}

// Reusable product card — identical look to FnbProductGrid / FnbCollection.
// The quick-view button is a SIBLING of the product <a> (both inside a relative
// wrapper), never nested, so the admin capture-phase link interceptor doesn't
// hijack the click (it navigates on the closest <a>).
function ProductCard({ c, resolve, onQuickView, index }: { c: Card; resolve: (l: string) => string; onQuickView?: (handle: string) => void; index: number }) {
  const href = resolve(c.href);
  const t = useFnbT();
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
      className="fnb-shop-card group relative flex flex-col overflow-hidden rounded-2xl bg-card shadow-sm transition-transform duration-200 hover:-translate-y-1.5 hover:shadow-md motion-reduce:transition-none motion-reduce:animate-none">
      <div className="relative">
        <a href={href} className="relative block aspect-square overflow-hidden bg-muted">
          {c.image
            ? <img src={c.image} alt={c.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
            : null}
        </a>
        {onQuickView && (
          <button type="button" aria-label={`${t('grid.quickViewOf')} ${c.title}`}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onQuickView(c.handle); }}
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

// Single category row — shared by the desktop rail and the mobile sheet. Active
// state is a committed filled pill (brand primary), never a side-stripe border.
function CatRow({ href, label, count, active, onNavigate }: { href: string; label: string; count: number | null; active: boolean; onNavigate?: () => void }) {
  return (
    <a href={href} aria-current={active ? 'true' : undefined} onClick={onNavigate}
       className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150 ${
         active
           ? 'bg-primary font-bold text-primary-foreground shadow-sm'
           : 'font-semibold text-foreground/70 hover:bg-muted hover:text-foreground'
       }`}>
      <span className="min-w-0 truncate">{label}</span>
      {count != null && (
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.68rem] font-bold tabular-nums ${
          active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
        }`}>{count}</span>
      )}
    </a>
  );
}

// Full-catalog shop browser: a sticky category rail (desktop) or a bottom-sheet
// category picker (mobile) drives a live product grid. Categories are DYNAMIC —
// pulled from the brand catalog (categories.list), never hardcoded — and the
// active filter rides in `?categoryId=` so it survives both the live tenant
// render and the admin editor preview.
export function FnbShopBrowser({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const t = useFnbT();
  const { brandId: ctxBrandId, langCode, designVars } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const currency = useBrandCurrency(brandId);
  const ui = useStorefrontUI(brandId);
  const english = isFnbEnglish(langCode);

  const pageSize = Math.max(6, Math.min(48, Number.parseInt(getText(items, 'limit'), 10) || 24));
  const [sort, setSort] = useState('featured');
  // Search — debounced so a query fires 300ms after the last keystroke, not per
  // key. Matches product title / handle / SKU server-side (products.list).
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const id = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(id);
  }, [searchInput]);
  const cols = getText(items, 'columns') === '3' ? 3 : 4;
  const gridCols = cols === 3 ? 'md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4';

  // Live categories → dedup by id, drop empties, localise the label.
  const rawCats = useStorefrontCategories(brandId);
  const seenCat = new Set<string>();
  const categories: Cat[] = rawCats
    .filter((c) => c.id && !seenCat.has(c.id) && seenCat.add(c.id))
    .map((c: StorefrontCategory) => ({
      id: c.id,
      handle: c.handle,
      label: catLabel(c.name, english),
      count: Number(c.product_count ?? 0) || 0,
    }))
    .filter((c) => c.count > 0);

  const archiveBase = useCommerceArchiveBase() ?? '/store';

  // Active category — `?categoryId=pcat_…` wins (our own links), else the last
  // path segment (`/store/<category-handle>` SEO archive URLs).
  const qsCategoryId = typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('categoryId') ?? undefined)
    : undefined;
  const pathParts = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean) : [];
  const pathTail = pathParts.length > 0 ? decodeURIComponent(pathParts[pathParts.length - 1]) : '';
  const pathCat = !qsCategoryId && pathTail ? categories.find((c) => (c.handle ?? '') === pathTail) : undefined;
  const categoryId = qsCategoryId ?? pathCat?.id;
  const activeCat = qsCategoryId ? categories.find((c) => c.id === qsCategoryId) : pathCat;

  const linkFor = (cat: Cat | null) => resolve(cat ? `${archiveBase}?categoryId=${encodeURIComponent(cat.id)}` : archiveBase);

  // Currency formatting — default THB (฿ glyph), matching the sibling sections.
  const isThb = (currency || 'THB').toUpperCase() === 'THB';
  const sym = isThb ? '฿' : `${currency} `;
  const fmt = (n: number) => (isThb ? '฿' + n.toLocaleString('en-US') : `${currency} ${n.toLocaleString()}`);

  // Total catalog count for the "All products" rail row — a tiny cached query so
  // the count stays right even while a category is selected.
  const totalQuery = useShopQuery<{ products: unknown[]; count: number }>({ brandId, action: 'products.list', params: { limit: 1 }, langCode, keySuffix: ['fnb-shop-total'] });
  const totalCount = totalQuery.data?.ok ? (totalQuery.data.data?.count ?? null) : null;

  // Infinite product feed — offset paging over products.list, sorted server-side.
  // A new (category, sort) key restarts from page 0; the sentinel below fetches
  // the next page as it nears the viewport.
  const feed = useInfiniteQuery({
    queryKey: ['shop-db', 'medusa-db', brandId, 'products.list', 'fnb-shop-feed', categoryId ?? 'all', sort, search, langCode ?? 'src', pageSize],
    enabled: !!brandId,
    initialPageParam: 0,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) => callShopDb<{ products: ShopProduct[]; count: number }>({
      brandId: brandId!,
      action: 'products.list',
      params: { limit: pageSize, offset: pageParam as number, sort, with_variants: true, ...(search ? { search } : {}), ...(categoryId ? { category_id: categoryId } : {}) },
      langCode,
    }),
    getNextPageParam: (_last, pages) => {
      const loaded = pages.reduce((n, p) => n + (p.ok ? (p.data?.products?.length ?? 0) : 0), 0);
      const total = pages[0]?.ok ? (pages[0].data?.count ?? 0) : 0;
      return loaded < total ? loaded : undefined;
    },
  });
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = feed;

  const seenProd = new Set<string>();
  const live = (feed.data?.pages ?? [])
    .flatMap((p) => (p.ok ? (p.data?.products ?? []) : []))
    .filter((p) => (p.status === 'active' || p.status === 'published') && !seenProd.has(p.id) && seenProd.add(p.id));

  const cards: Card[] = live.map((p) => {
    const rtVar = (p.variants ?? []).find((v) => (v.title ?? '').includes('ปลีก'));
    const priced = rtVar
      ? resolveVariantSalePrice(rtVar)
      : resolveProductSalePrice({
          first_price_cents: retailOf(p) != null ? Math.round((retailOf(p) as number) * 100) : null,
          first_sale_price: p.first_sale_price,
        });
    const displayBaht = priced.displayCents != null ? priced.displayCents / 100 : retailOf(p);
    const compareBaht = priced.compareAtCents != null ? priced.compareAtCents / 100 : null;
    const ws = wholesaleOf(p);
    const showWholesale = displayBaht != null && ws != null && ws !== displayBaht && ws !== compareBaht;
    return {
      title: p.title,
      image: p.image_url || p.thumbnail_url || '',
      price: displayBaht != null ? fmt(displayBaht) : (ws != null ? fmt(ws) : sym),
      compareAt: compareBaht != null ? fmt(compareBaht) : undefined,
      subPrice: showWholesale ? `${t('price.wholesale')} ${fmt(ws as number)}` : undefined,
      href: `/products/${p.handle ?? p.id}`,
      handle: p.handle ?? p.id,
    };
  });

  const activeName = activeCat ? activeCat.label : t('shop.allProducts');
  // Heading count reflects the CURRENT query (category + search) via the feed's
  // own total; falls back to the category/catalog count only while it loads.
  const feedCount = feed.data?.pages?.[0]?.ok ? (feed.data.pages[0].data?.count ?? null) : null;
  const activeCount = feedCount ?? (activeCat ? activeCat.count : totalCount);
  const loading = feed.isLoading;

  // Infinite-scroll sentinel — fetch the next page when it nears the viewport.
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver(
      (entries) => { if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage(); },
      { rootMargin: '700px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Mobile category sheet.
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!sheetOpen || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheetOpen(false); };
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [sheetOpen]);

  const railList = (onNavigate?: () => void) => (
    <>
      <CatRow href={linkFor(null)} label={t('shop.allProducts')} count={totalCount} active={!categoryId} onNavigate={onNavigate} />
      {categories.map((c) => (
        <CatRow key={c.id} href={linkFor(c)} label={c.label} count={c.count} active={c.id === categoryId} onNavigate={onNavigate} />
      ))}
    </>
  );

  return (
    <section className="mx-auto max-w-[1320px] px-4 py-8 md:px-8 md:py-12">
      <style>{`@keyframes fnbShopIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.fnb-shop-card{animation:fnbShopIn .45s cubic-bezier(.22,1,.36,1) both}
@keyframes fnbSheetIn{from{transform:translateY(100%)}to{transform:translateY(0)}}
.fnb-sheet-panel{animation:fnbSheetIn .34s cubic-bezier(.22,1,.36,1) both}
@keyframes fnbSheetFade{from{opacity:0}to{opacity:1}}
.fnb-sheet-backdrop{animation:fnbSheetFade .28s ease-out both}
@media (prefers-reduced-motion:reduce){.fnb-shop-card,.fnb-sheet-panel,.fnb-sheet-backdrop{animation:none}}`}</style>

      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8 xl:gap-10">
        {/* Desktop category rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <h2 className="px-3 pb-2 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{t('shop.categories')}</h2>
            <nav aria-label={t('shop.categories')} className="max-h-[calc(100vh-9rem)] space-y-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {railList()}
            </nav>
          </div>
        </aside>

        {/* Products */}
        <div className="mt-2 lg:mt-0">
          {/* Mobile category trigger */}
          <button type="button" onClick={() => setSheetOpen(true)}
            className="mb-5 flex w-full items-center gap-3 rounded-2xl bg-card px-4 py-3.5 text-left shadow-sm transition-transform active:scale-[0.99] lg:hidden motion-reduce:transition-none">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-muted text-primary">
              <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.7rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">{t('shop.categories')}</span>
              <span className="block truncate font-bold text-foreground">{activeName}</span>
            </span>
            <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={2.2} />
          </button>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-headline text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">{activeName}</h1>
              {activeCount != null && (
                <span className="text-sm font-semibold text-muted-foreground tabular-nums">{activeCount.toLocaleString()} {t('shop.itemsSuffix')}</span>
              )}
            </div>
            <div className="flex w-full items-center gap-2.5 sm:w-auto">
              {/* Search — debounced, matches title / handle / SKU server-side */}
              <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2.2} />
                <input type="search" inputMode="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t('shop.searchPlaceholder')} aria-label={t('shop.searchLabel')}
                  className="w-full rounded-full bg-card py-2.5 pl-10 pr-9 text-sm font-medium text-foreground shadow-sm outline-none transition-shadow placeholder:font-normal placeholder:text-muted-foreground/70 focus-visible:shadow-[0_0_0_2px] focus-visible:shadow-primary [&::-webkit-search-cancel-button]:appearance-none" />
                {searchInput && (
                  <button type="button" onClick={() => setSearchInput('')} aria-label={t('shop.clearSearch')}
                    className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90 motion-reduce:transition-none">
                    <X className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </button>
                )}
              </div>
              {/* Sort — native select drives the server-side products.list order */}
              <div className="relative shrink-0">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2.2} />
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('shop.sortLabel')}
                  className="cursor-pointer appearance-none rounded-full bg-card py-2.5 pl-9 pr-9 text-sm font-semibold text-foreground shadow-sm outline-none transition-shadow focus-visible:shadow-[0_0_0_2px] focus-visible:shadow-primary">
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.key)}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2.2} />
              </div>
            </div>
          </div>

          {loading ? (
            <div className={`grid grid-cols-2 gap-4 md:gap-5 ${gridCols}`}>
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl bg-card shadow-sm">
                  <div className="aspect-square animate-pulse bg-muted motion-reduce:animate-none" />
                  <div className="space-y-2 p-4"><div className="h-4 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" /><div className="h-5 w-1/3 animate-pulse rounded bg-muted motion-reduce:animate-none" /></div>
                </div>
              ))}
            </div>
          ) : cards.length > 0 ? (
            <>
              <div className={`grid grid-cols-2 gap-4 md:gap-5 ${gridCols}`}>
                {cards.map((c, i) => <ProductCard key={c.handle} c={c} resolve={resolve} onQuickView={ui.openQuickView} index={i} />)}
              </div>
              {/* Infinite-scroll sentinel — nudged 700px early so pages preload */}
              <div ref={sentinelRef} aria-hidden className="h-px w-full" />
              {isFetchingNextPage && (
                <div className="mt-8 flex items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" strokeWidth={2.4} />
                  {t('shop.loadingMore')}
                </div>
              )}
              {!hasNextPage && cards.length > pageSize && (
                <p className="mt-8 text-center text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">{t('shop.endOfList')}</p>
              )}
            </>
          ) : (
            <div className="rounded-3xl bg-card p-12 text-center shadow-sm">
              <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-muted text-muted-foreground">
                {search ? <Search className="h-7 w-7" strokeWidth={1.6} /> : <ShoppingBag className="h-7 w-7" strokeWidth={1.6} />}
              </span>
              <p className="font-headline text-lg font-bold text-foreground">{search ? t('shop.noResults') : t('shop.emptyTitle')}</p>
              <p className="mx-auto mt-1.5 max-w-[38ch] text-sm text-muted-foreground">{search ? t('shop.noResultsBody') : t('shop.emptyBody')}</p>
              {search ? (
                <button type="button" onClick={() => setSearchInput('')} className="mt-5 inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  {t('shop.clearSearch')}
                </button>
              ) : categoryId ? (
                <a href={linkFor(null)} className="mt-5 inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  {t('shop.allProducts')}
                </a>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Mobile category sheet — portaled to <body> with brand tokens so the
          sticky header's backdrop-filter doesn't capture the fixed positioning. */}
      {sheetOpen && typeof document !== 'undefined' && createPortal(
        <div style={designVars} className="fixed inset-0 z-[200] lg:hidden" role="dialog" aria-modal="true" aria-label={t('shop.chooseCategory')}>
          <button type="button" aria-label={t('shop.closeCategories')} onClick={() => setSheetOpen(false)}
            className="fnb-sheet-backdrop absolute inset-0 bg-foreground/45 backdrop-blur-sm" />
          <div className="fnb-sheet-panel absolute inset-x-0 bottom-0 flex max-h-[82vh] flex-col rounded-t-3xl bg-background shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <h2 className="font-headline text-lg font-extrabold text-foreground">{t('shop.chooseCategory')}</h2>
              <button ref={closeRef} type="button" onClick={() => setSheetOpen(false)} aria-label={t('shop.closeCategories')}
                className="grid h-9 w-9 place-items-center rounded-full bg-muted text-foreground transition-colors hover:bg-primary hover:text-primary-foreground">
                <X className="h-5 w-5" strokeWidth={2.2} />
              </button>
            </div>
            <nav aria-label={t('shop.categories')} className="space-y-1 overflow-y-auto p-3">
              {railList(() => setSheetOpen(false))}
            </nav>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
