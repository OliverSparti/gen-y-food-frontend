import { ShoppingBag, Eye, LayoutGrid } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getArray, getEntryField, getEntryImageSrc, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useShopQuery } from '@sparti/site-engine/features/shop/useShopDb';
import { useBrandCurrency } from '@sparti/site-engine/features/shop/useBrandCommerceSettings';
import { useStorefrontUI } from '@sparti/site-engine/features/cms/themes/shared/useStorefrontUI';
import { useFnbT } from '../lib/i18n';
import { resolveProductSalePrice, resolveVariantSalePrice } from '@sparti/site-engine/features/cms/themes/shared/salePrice';
import { packPriceMajors } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';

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
}
interface ShopProduct {
  id: string;
  title: string;
  handle: string | null;
  status: string;
  image_url: string | null;
  thumbnail_url: string | null;
  collection: string | null;
  first_price_cents: number | null;
  first_sale_price?: unknown;
  variants?: ShopVariant[];
}

interface ShopCollection {
  id: string;
  handle: string | null;
  title: string;
  product_count: string;
}

interface CollectionDef {
  handle: string;
  title: string;
  subtitle: string;
  image: string;
  products: string[];
}

// Curated fallbacks — real Gen Y Food categories from the product catalog.
// Editable in Puck via `collections` array.
const DEFAULT_COLLECTIONS: CollectionDef[] = [
  {
    handle: 'salmon',
    title: 'ปลาแซลม่อน',
    subtitle: 'ปลาแซลม่อนคัดพิเศษ เกรดซาชิมิ สดตรงจากแหล่ง 15 รายการ',
    image: '',
    products: ['salmon-sashimi-premium'],
  },
  {
    handle: 'seasoned-seafoods',
    title: 'อาหารทะเลปรุงรส',
    subtitle: 'อาหารทะเลปรุงรสสำเร็จรูปญี่ปุ่น พร้อมใช้งานทันที 29 รายการ',
    image: '',
    products: ['sashimi-platter-premium'],
  },
  {
    handle: 'nori',
    title: 'สาหร่ายญี่ปุ่น',
    subtitle: 'นอริและสาหร่ายทะเลคุณภาพสูง สำหรับทำซูชิและมากิโรล 15 รายการ',
    image: '',
    products: [],
  },
  {
    handle: 'appetizers',
    title: 'เมนูทานเล่น',
    subtitle: 'เมนูทานเล่นญี่ปุ่นสำเร็จรูป ครบทุกรสชาติ 39 รายการ',
    image: '',
    products: [],
  },
];

// Collection slug from `/collections/<slug>` (CMS-fixed field wins).
function readCollectionSlug(items: ComponentSchema['items']): string | null {
  const fixed = getText(items, 'collection');
  if (fixed) return fixed;
  if (typeof window === 'undefined') return null;
  const parts = window.location.pathname.split('/').filter(Boolean);
  const idx = parts.indexOf('collections');
  if (idx >= 0 && parts[idx + 1] && parts[idx + 1] !== ':slug') return decodeURIComponent(parts[idx + 1]);
  return null;
}

interface Card { title: string; image: string; price: string; compareAt?: string; subPrice?: string; href: string; handle?: string; }

// Same card structure as FnbProductGrid: quick-view button is a SIBLING of the
// product <a> (both inside a relative wrapper), never nested — the capture-phase
// admin link-interceptor navigates on closest('a').
function ProductCard({ c, resolve, onQuickView, index }: { c: Card; resolve: (l: string) => string; onQuickView?: (handle: string) => void; index: number }) {
  const href = resolve(c.href);
  const t = useFnbT();
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      className="fnb-coll-card group relative flex flex-col overflow-hidden rounded-2xl bg-card shadow-sm transition-transform duration-200 hover:-translate-y-1.5 hover:shadow-md motion-reduce:transition-none motion-reduce:animate-none">
      <div className="relative">
        <a href={href} className="relative block aspect-square overflow-hidden bg-muted">
          {c.image
            ? <img src={c.image} alt={c.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
            : null}
        </a>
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
            {c.subPrice && <span className="mt-0.5 text-xs font-medium text-muted-foreground">{c.subPrice}</span>}
            {c.compareAt && <span className="mt-0.5 text-xs font-medium text-muted-foreground line-through">{c.compareAt}</span>}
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

// Clean / bright classic e-commerce CATEGORY page: banner + filter pills + grid.
// Dual-source data — curated handle list TODAY, real catalog collections later.
export function FnbCollection({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const t = useFnbT();
  const { brandId: ctxBrandId, langCode } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const currency = useBrandCurrency(brandId);
  const ui = useStorefrontUI(brandId);

  const baht = (n: number) => ((currency || 'THB').toUpperCase() === 'THB' ? '฿' + n.toLocaleString('en-US') : `${currency} ${n.toLocaleString()}`);

  // Curated defs (CMS-editable) → in-code defaults.
  const cmsDefs: CollectionDef[] = getArray(items, 'collections').map((e) => ({
    handle: getEntryField(e, 'handle'),
    title: getEntryField(e, 'title'),
    subtitle: getEntryField(e, 'subtitle'),
    image: getEntryImageSrc(e, ['image']),
    products: (getEntryField(e, 'products') || '').split(',').map((s) => s.trim()).filter(Boolean),
  })).filter((d) => d.handle);
  const defs: CollectionDef[] = cmsDefs.length ? cmsDefs : DEFAULT_COLLECTIONS;

  const slug = readCollectionSlug(items);
  const def = defs.find((d) => d.handle === slug) ?? defs[0];

  // Real catalog collection (auto-upgrade path).
  const colQuery = useShopQuery<{ collections: ShopCollection[] }>({ brandId, action: 'collections.list', langCode, keySuffix: ['fnb-coll-list'] });
  const realCols = colQuery.data?.ok ? (colQuery.data.data?.collections ?? []) : [];
  const realCol = realCols.find((cl) => cl.handle === (slug || def.handle));

  // Products. products.list rows carry `collection` (TITLE) + `first_price_cents`.
  const prodQuery = useShopQuery<{ products: ShopProduct[] }>({ brandId, action: 'products.list', params: { limit: 50, with_variants: true }, langCode, keySuffix: ['fnb-coll'] });
  const all = (prodQuery.data?.ok ? (prodQuery.data.data?.products ?? []) : [])
    .filter((p) => p.status === 'active' || p.status === 'published');

  const curatedHandles = new Set(def.products);
  const realList = realCol ? all.filter((p) => p.collection === realCol.title) : [];
  const curatedList = all.filter((p) => p.handle != null && curatedHandles.has(p.handle));
  const products = realList.length ? realList : curatedList;

  const cards: Card[] = products.map((p) => {
    const packs = packPriceMajors(p.variants ?? []);
    const rt = (p.variants ?? []).find((v) => (v.title ?? '').includes('ปลีก'));
    const priced = rt
      ? resolveVariantSalePrice(rt)
      : resolveProductSalePrice({
          first_price_cents: packs.retail != null ? Math.round(packs.retail * 100) : p.first_price_cents,
          first_sale_price: p.first_sale_price,
        });
    const displayBaht = priced.displayCents != null ? priced.displayCents / 100 : (packs.retail ?? (p.first_price_cents ?? 0) / 100);
    const compareBaht = priced.compareAtCents != null ? priced.compareAtCents / 100 : null;
    const ws = packs.wholesale;
    const showWholesale = ws != null && ws !== displayBaht && ws !== compareBaht;
    return {
      title: p.title,
      image: p.image_url || p.thumbnail_url || '',
      price: baht(displayBaht),
      compareAt: compareBaht != null ? baht(compareBaht) : undefined,
      subPrice: showWholesale ? `${t('price.wholesale')} ${baht(ws as number)}` : undefined,
      href: `/products/${p.handle ?? p.id}`,
      handle: p.handle ?? p.id,
    };
  });

  const count = realCol ? Number.parseInt(realCol.product_count, 10) || cards.length : cards.length;
  const bannerImg = def.image || products.find((p) => p.image_url || p.thumbnail_url)?.image_url || '';
  const loading = prodQuery.isLoading || colQuery.isLoading;

  return (
    <section className="bg-background">
      <style>{`@keyframes fnbCollIn{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
.fnb-coll-card{animation:fnbCollIn .5s cubic-bezier(.22,1,.36,1) both}
.fnb-coll-banner{animation:fnbCollIn .55s cubic-bezier(.22,1,.36,1) both}
@media (prefers-reduced-motion:reduce){.fnb-coll-card,.fnb-coll-banner{animation:none}}`}</style>

      {/* Category banner */}
      <div className="mx-auto max-w-[1240px] px-4 pt-10 md:px-8 md:pt-14">
        <div className="fnb-coll-banner relative overflow-hidden rounded-3xl bg-muted">
          {bannerImg && (
            <>
              <img src={bannerImg} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-30" />
              <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-background/30 to-transparent" />
            </>
          )}
          <div className="relative px-6 py-12 md:px-12 md:py-16">
            <nav aria-label="breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <a href={resolve('/')} className="transition-colors hover:text-foreground">{t('collection.home')}</a>
              <span aria-hidden>/</span>
              <a href={resolve('/store')} className="transition-colors hover:text-foreground">{t('collection.store')}</a>
              <span aria-hidden>/</span>
              <span className="text-foreground">{def.title}</span>
            </nav>
            <h1 className="font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-5xl">{def.title}</h1>
            {def.subtitle && <p className="mt-2.5 max-w-[56ch] text-muted-foreground md:text-lg">{def.subtitle}</p>}
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm">
              <LayoutGrid className="h-3.5 w-3.5 text-primary" strokeWidth={2.4} />
              {count} {t('collection.items')}
            </span>
          </div>
        </div>
      </div>

      {/* Shop by collection — filter pills */}
      <div className="mx-auto max-w-[1240px] px-4 pt-8 md:px-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{t('collection.byCategory')}</p>
        <div className="flex flex-wrap gap-2.5">
          {defs.map((d) => {
            const active = d.handle === def.handle;
            return (
              <a key={d.handle} href={resolve(`/collections/${d.handle}`)} aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center rounded-full px-5 py-2.5 text-sm font-bold transition-all duration-200 ease-out active:scale-[0.97] motion-reduce:transition-none ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-card text-foreground shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-[inset_0_0_0_1.5px] hover:shadow-primary'
                }`}>
                {d.title}
              </a>
            );
          })}
        </div>
      </div>

      {/* Product grid */}
      <div className="mx-auto max-w-[1240px] px-4 py-10 md:px-8 md:py-14">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl bg-card shadow-sm">
                <div className="aspect-square animate-pulse bg-muted motion-reduce:animate-none" />
                <div className="space-y-2 p-4"><div className="h-4 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" /><div className="h-5 w-1/3 animate-pulse rounded bg-muted motion-reduce:animate-none" /></div>
              </div>
            ))}
          </div>
        ) : cards.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">
            {cards.map((c, i) => <ProductCard key={c.handle ?? i} c={c} resolve={resolve} onQuickView={ui.openQuickView} index={i} />)}
          </div>
        ) : (
          <div className="rounded-3xl bg-card p-12 text-center shadow-sm">
            <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-muted text-muted-foreground">
              <ShoppingBag className="h-7 w-7" strokeWidth={1.6} />
            </span>
            <p className="font-headline text-lg font-bold text-foreground">{t('collection.emptyTitle')}</p>
            <p className="mt-1.5 text-sm text-muted-foreground">{t('collection.emptyBody')}</p>
            <a href={resolve('/store')} className="mt-5 inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              {t('pdp.viewAll')}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
