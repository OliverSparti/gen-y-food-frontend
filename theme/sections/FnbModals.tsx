/**
 * FnB Store — storefront modals (quick-view, search overlay, newsletter/LINE).
 *
 * Mounted ONCE by FnbHeader, next to the cart drawer. Each modal is portaled to
 * <body> with `style={designVars}` + body-scroll-lock — the same containing-block
 * dodge the cart drawer uses (a sticky header with backdrop-filter would otherwise
 * capture the fixed positioning). Triggers live in separate React trees (header
 * search button, grid quick-view button, footer subscribe) and reach this mount
 * through `useStorefrontUI(brandId)`'s cross-instance DOM event.
 *
 * Clean / bright commerce register — distinct from gen-y (Seoul editorial) and
 * fnb-yatai (dark izakaya): crisp white surfaces, high contrast, generous spacing,
 * design-system tokens only (no brand hex), `font-headline` display class.
 *
 * Internal links use the bare `/products/<handle>` + `/store` prefix this theme owns.
 */
import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, ShoppingBag, Minus, Plus, ArrowRight, Check } from 'lucide-react';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { useResolveLink, usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useShopQuery } from '@sparti/site-engine/features/shop/useShopDb';
import { useBrandCurrency } from '@sparti/site-engine/features/shop/useBrandCommerceSettings';
import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { resolveProductSalePrice, resolveVariantSalePrice } from '@sparti/site-engine/features/cms/themes/shared/salePrice';
import { useStorefrontUI } from '@sparti/site-engine/features/cms/themes/shared/useStorefrontUI';
import { variantLabelWithPackQty } from '@sparti/site-engine/features/shop/pdp/packQty';
import { expandQuantityOffers } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';
import { clampOfferQty, offerIsSellable, offerMaxPurchasable, remainingForVariant, variantOnHand } from '@sparti/site-engine/features/shop/pdp/offerStock';
import { useFnbT } from '../lib/i18n';

const baht = (n: number) => '฿' + n.toLocaleString('en-US');

const ctaCls =
  'inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0';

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
  price?: number | null;
  calculated_price?: number | null;
  min_price?: number | null;
  first_price_cents?: number | null;
  first_sale_price?: unknown;
  variants?: ShopVariant[];
}
const priceOf = (p: ShopProduct): number | null => {
  const v = p.price ?? p.calculated_price ?? p.min_price;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

interface PdpProduct {
  id: string; title: string; handle: string | null; description: string | null;
  thumbnail: string | null; image_url: string | null; thumbnail_url: string | null;
  collection_title?: string | null; product_type?: string | null;
}
interface PdpVariant {
  id: string; title: string | null; price_amount?: number | null; price_cents?: number | null;
  metadata?: Record<string, unknown> | null; manage_inventory?: boolean | null;
  inventory_qty?: number | null; inventory_quantity?: number | null;
}

// Shared modal backdrop + entry transition. Mirrors the cart drawer's portal
// scoping (designVars carries brand tokens outside the page's .cms-ds-* scope).
function useBodyScrollLock(open: boolean) {
  useEffect(() => {
    if (typeof document === 'undefined' || !open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);
}

type ModalProps = { brandId: string | null; designVars: React.CSSProperties | undefined };

// ── Quick view — opens from a grid card, no page nav ─────────────────────────
function QuickViewModal({ brandId, designVars }: ModalProps) {
  const resolve = useResolveLink();
  const { langCode, salesChannelId } = usePageContext();
  const t = useFnbT();
  const ui = useStorefrontUI(brandId);
  const cart = useCart(brandId);
  const currency = useBrandCurrency(brandId);
  const money = (n: number) => ((currency || 'THB').toUpperCase() === 'THB' ? baht(n) : `${currency} ${n.toLocaleString()}`);

  const handle = ui.quickViewHandle;
  const open = !!handle;
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') ui.closeQuickView(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, ui]);

  const query = useShopQuery<{ product: PdpProduct; variants: PdpVariant[]; images: { url: string }[] }>({
    brandId, action: 'products.get', params: { id: handle ?? '' }, enabled: !!handle,
    salesChannelId, langCode, keySuffix: ['fnb-qv', handle ?? ''],
  });
  const data = query.data?.ok ? query.data.data : undefined;
  const product = data?.product;

  const [variantIx, setVariantIx] = useState(0);
  const [qty, setQty] = useState(1);
  useEffect(() => { setVariantIx(0); setQty(1); }, [handle]);

  if (typeof document === 'undefined') return null;

  const liveImgs = (data?.images ?? []).map((i) => i.url).filter(Boolean);
  if (product && !liveImgs.length) { const t = product.thumbnail || product.image_url || product.thumbnail_url; if (t) liveImgs.push(t); }

  const variants = data?.variants ?? [];
  const offers = expandQuantityOffers(variants, {
    unitLabel: (v) => variantLabelWithPackQty(v.title || '', v.metadata as Record<string, unknown> | null),
  });
  const defaultIx = Math.max(0, offers.findIndex((o) => !o.bundleId && o.title.includes('ปลีก')));
  const offer = offers[variantIx] ?? offers[defaultIx] ?? offers[0];
  const variant = variants.find((v) => v.id === offer?.variantId) ?? variants[0];
  const packImgs = offer?.imageUrls ?? [];
  const heroImg = packImgs[0] || liveImgs[0] || '';
  const priced = offer?.bundleId
    ? { displayCents: Math.round(offer.priceMajor * 100), compareAtCents: null as number | null }
    : resolveVariantSalePrice(variant);
  const priceAmt = priced.displayCents != null ? priced.displayCents / 100 : null;
  const compareAtAmt = priced.compareAtCents != null ? priced.compareAtCents / 100 : null;

  const eyebrow = product?.collection_title || product?.product_type || t('pdp.freshPick');
  const loading = open && query.isLoading;

  const onHand = variantOnHand(variant);
  const remaining = remainingForVariant(onHand, cart.items, variant?.id ?? '');
  const packQty = offer?.qty ?? 1;
  const maxPacks = offerMaxPurchasable(remaining, packQty);
  const canSell = !!product && !!variant && offerIsSellable(remaining, packQty);
  const onAdd = () => {
    if (!product || !variant || !canSell) return;
    const nextQty = clampOfferQty(qty, remaining, packQty);
    if (nextQty < 1) return;
    cart.addItem({
      variantId: variant.id,
      productId: product.id,
      productHandle: product.handle,
      title: product.title,
      variantTitle: offer?.title ?? variantLabelWithPackQty(variant.title || '', variant.metadata),
      image: heroImg || product.thumbnail || product.image_url || null,
      priceCents: offer ? Math.round(offer.priceMajor * 100) : (priced.displayCents ?? 0),
      currencyCode: currency || 'THB',
      quantity: nextQty,
      bundleId: offer?.bundleId,
      packQty: offer?.qty,
    });
    ui.closeQuickView();
  };

  return createPortal(
    <div style={designVars} className={`fixed inset-0 z-[210] ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <button type="button" aria-label={t('cart.close')} onClick={() => ui.closeQuickView()}
        className={`absolute inset-0 bg-scrim/45 transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div className="absolute inset-0 grid place-items-center p-4">
        <div role="dialog" aria-modal="true" aria-label={t('quickview.title')}
          className={`relative flex w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-background text-foreground shadow-2xl transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none md:flex-row ${open ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-[0.96] opacity-0'}`}>
          <button type="button" onClick={() => ui.closeQuickView()} aria-label={t('cart.close')}
            className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-background/80 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:text-foreground active:scale-90 motion-reduce:transition-none"><X className="h-5 w-5" /></button>

          {loading ? (
            <div className="flex w-full animate-pulse flex-col gap-4 p-6 md:flex-row">
              <div className="aspect-square w-full shrink-0 rounded-2xl bg-muted md:w-1/2" />
              <div className="flex w-full flex-col gap-3 md:w-1/2">
                <div className="h-3 w-24 rounded-full bg-muted" />
                <div className="h-7 w-3/4 rounded-lg bg-muted" />
                <div className="h-6 w-28 rounded-lg bg-muted" />
                <div className="mt-auto h-12 w-full rounded-full bg-muted" />
              </div>
            </div>
          ) : (
            <>
              <div className="aspect-square w-full shrink-0 bg-muted md:aspect-auto md:w-1/2">
                {heroImg
                  ? <img src={heroImg} alt={product?.title || ''} className="h-full w-full object-cover" />
                  : null}
              </div>
              <div className="flex w-full flex-col p-6 md:w-1/2 md:p-7">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{eyebrow}</span>
                <h2 className="mt-2 font-headline text-2xl font-extrabold leading-tight tracking-tight text-foreground">{product?.title || t('pdp.product')}</h2>
                <div className="mt-3 flex items-baseline gap-2 text-2xl font-extrabold text-foreground">
                  {priceAmt != null ? money(priceAmt) : currency}
                  {compareAtAmt != null ? (
                    <span className="text-base font-medium text-muted-foreground line-through">{money(compareAtAmt)}</span>
                  ) : null}
                </div>

                {offers.length > 1 && (
                  <div className="mt-5">
                    <div className="mb-2 text-sm font-bold text-foreground">{t('pdp.options')}</div>
                    <div className="flex flex-wrap gap-2">
                      {offers.map((o, i) => {
                        const avail = offerIsSellable(
                          remainingForVariant(variantOnHand(variants.find((v) => v.id === o.variantId)), cart.items, o.variantId),
                          o.qty,
                        );
                        return (
                        <button key={o.key} type="button" disabled={!avail} onClick={() => setVariantIx(i)}
                          className={`rounded-full px-4 py-2 text-sm font-semibold transition-shadow active:scale-95 motion-reduce:transition-none ${variantIx === i ? 'bg-muted text-primary shadow-[inset_0_0_0_2px] shadow-primary' : 'bg-card text-foreground shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'} ${avail ? '' : 'cursor-not-allowed opacity-40'}`}>{o.title || `${t('pdp.variantN')} ${i + 1}`}</button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-6">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-full ring-1 ring-border">
                      <button type="button" aria-label={t('cart.decrease')} onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-11 w-11 place-items-center text-muted-foreground active:scale-90 motion-reduce:transition-none"><Minus className="h-4 w-4" /></button>
                      <span className="min-w-[40px] text-center text-base font-extrabold text-foreground">{qty}</span>
                      <button type="button" aria-label={t('cart.increase')} onClick={() => setQty((q) => {
                        const next = q + 1;
                        return maxPacks == null ? next : Math.min(next, Math.max(1, maxPacks));
                      })} className="grid h-11 w-11 place-items-center text-muted-foreground active:scale-90 motion-reduce:transition-none"><Plus className="h-4 w-4" /></button>
                    </div>
                    <button type="button" onClick={onAdd} disabled={!canSell} className={`${ctaCls} flex-1 ${!canSell ? 'pointer-events-none opacity-50' : ''}`}>
                      <ShoppingBag className="h-5 w-5" strokeWidth={2} /> {canSell ? t('pdp.addToCart') : t('pdp.soldOut')}
                    </button>
                  </div>
                  {handle && (
                    <a href={resolve(`/products/${handle}`)} onClick={() => ui.closeQuickView()}
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary transition-transform hover:translate-x-0.5 motion-reduce:transition-none">
                      {t('pdp.fullDetails')} <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
                    </a>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ── Search overlay — full-screen live catalog filter ─────────────────────────
function SearchOverlay({ brandId, designVars }: ModalProps) {
  const resolve = useResolveLink();
  const { langCode } = usePageContext();
  const t = useFnbT();
  const ui = useStorefrontUI(brandId);
  const currency = useBrandCurrency(brandId);
  const open = ui.searchOpen;
  const [term, setTerm] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) { setTerm(''); return; }
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') ui.setSearchOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [open, ui]);

  const query = useShopQuery<{ products: ShopProduct[] }>({ brandId, action: 'products.list', params: { limit: 50, with_variants: true }, langCode, enabled: open });
  const products = query.data?.ok
    ? (query.data.data?.products ?? []).filter((p) => p.status === 'active' || p.status === 'published')
    : [];
  const fmt = (n: number) => ((currency || 'THB').toUpperCase() === 'THB' ? '฿' + n.toLocaleString('en-US') : `${currency} ${n.toLocaleString()}`);
  const q = term.trim().toLowerCase();
  const results = useMemo(
    () => (q ? products.filter((p) => p.title?.toLowerCase().includes(q)) : []),
    [products, q],
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div style={designVars} className={`fixed inset-0 z-[210] ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <button type="button" aria-label={t('search.close')} onClick={() => ui.setSearchOpen(false)}
        className={`absolute inset-0 bg-scrim/45 transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div role="dialog" aria-modal="true" aria-label={t('search.title')}
        className={`absolute inset-x-0 top-0 max-h-full overflow-y-auto bg-background text-foreground shadow-2xl transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${open ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}>
        <div className="mx-auto max-w-[860px] px-4 py-5 md:px-8 md:py-7">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 items-center gap-3 rounded-full bg-card px-5 py-3.5 shadow-[inset_0_0_0_1.5px] shadow-border focus-within:shadow-[inset_0_0_0_2px] focus-within:shadow-primary">
              <Search className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={2} />
              <input ref={inputRef} type="search" value={term} onChange={(e) => setTerm(e.target.value)}
                placeholder={t('search.placeholder')} aria-label={t('search.title')}
                className="w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground" />
            </div>
            <button type="button" onClick={() => ui.setSearchOpen(false)} aria-label={t('cart.close')}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90 motion-reduce:transition-none"><X className="h-6 w-6" /></button>
          </div>

          <div className="mt-6 pb-8">
            {!q ? (
              <p className="py-10 text-center text-sm text-muted-foreground">{t('search.hint')}</p>
            ) : results.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-headline text-lg font-bold text-foreground">{t('search.noResultPrefix')} “{term.trim()}”</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{t('search.tryAgain')}</p>
                <a href={resolve('/store')} onClick={() => ui.setSearchOpen(false)} className="mt-5 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground active:scale-[0.97] motion-reduce:transition-none">{t('pdp.viewAll')}</a>
              </div>
            ) : (
              <>
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{results.length} {t('search.results')}</p>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {results.map((p) => {
                    const href = resolve(`/products/${p.handle ?? p.id}`);
                    const rt = (p.variants ?? []).find((v) => (v.title ?? '').includes('ปลีก'));
                    const priced = rt
                      ? resolveVariantSalePrice(rt)
                      : resolveProductSalePrice({
                          first_price_cents: p.first_price_cents ?? priceOf(p),
                          first_sale_price: p.first_sale_price,
                        });
                    const displayBaht = priced.displayCents != null ? priced.displayCents / 100 : null;
                    const compareBaht = priced.compareAtCents != null ? priced.compareAtCents / 100 : null;
                    const img = p.image_url || p.thumbnail_url || '';
                    return (
                      <a key={p.id} href={href} onClick={() => ui.setSearchOpen(false)}
                        className="group flex flex-col overflow-hidden rounded-2xl bg-card shadow-sm transition-transform duration-200 hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none">
                        <span className="block aspect-square overflow-hidden bg-muted">
                          {img
                            ? <img src={img} alt={p.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
                            : null}
                        </span>
                        <div className="flex flex-1 flex-col p-3.5">
                          <span className="text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary">{p.title}</span>
                          <span className="mt-auto flex flex-col pt-2 leading-tight">
                            <span className="text-base font-extrabold text-foreground">{displayBaht != null ? fmt(displayBaht) : currency}</span>
                            {compareBaht != null ? <span className="text-xs font-medium text-muted-foreground line-through">{fmt(compareBaht)}</span> : null}
                          </span>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ── Newsletter / LINE signup — opens from the footer ─────────────────────────
function NewsletterModal({ brandId, designVars }: ModalProps) {
  const t = useFnbT();
  const ui = useStorefrontUI(brandId);
  const open = ui.newsletterOpen;
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) { setEmail(''); setSent(false); return; }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') ui.setNewsletterOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, ui]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div style={designVars} className={`fixed inset-0 z-[210] ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <button type="button" aria-label={t('cart.close')} onClick={() => ui.setNewsletterOpen(false)}
        className={`absolute inset-0 bg-scrim/45 transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div className="absolute inset-0 grid place-items-center p-4">
        <div role="dialog" aria-modal="true" aria-label={t('newsletter.aria')}
          className={`relative w-full max-w-md overflow-hidden rounded-3xl bg-background text-foreground shadow-2xl transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${open ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-[0.96] opacity-0'}`}>
          <button type="button" onClick={() => ui.setNewsletterOpen(false)} aria-label={t('cart.close')}
            className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90 motion-reduce:transition-none"><X className="h-5 w-5" /></button>

          {sent ? (
            <div className="px-7 py-12 text-center">
              <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-primary/12 text-primary"><Check className="h-8 w-8" strokeWidth={2.5} /></span>
              <h2 className="font-headline text-2xl font-extrabold tracking-tight text-foreground">{t('newsletter.doneTitle')}</h2>
              <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">{t('newsletter.doneBody')}</p>
              <button type="button" onClick={() => ui.setNewsletterOpen(false)} className={`${ctaCls} mt-6`}>{t('cart.shopNow')}</button>
            </div>
          ) : (
            <div className="px-7 pb-7 pt-9">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{t('newsletter.eyebrow')}</span>
              <h2 className="mt-2 font-headline text-2xl font-extrabold leading-tight tracking-tight text-foreground">{t('newsletter.title')}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t('newsletter.body')}</p>

              <form onSubmit={(e) => { e.preventDefault(); if (email.trim()) setSent(true); }} className="mt-6 space-y-3">
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('newsletter.emailPlaceholder')} aria-label={t('newsletter.email')}
                  className="w-full rounded-full bg-card px-5 py-3.5 text-base text-foreground shadow-[inset_0_0_0_1.5px] shadow-border outline-none transition-shadow focus:shadow-[inset_0_0_0_2px] focus:shadow-primary placeholder:text-muted-foreground" />
                <button type="submit" className={ctaCls}>{t('newsletter.cta')}</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ── Mount point — render all three modals once (from the header) ─────────────
export function FnbStorefrontModals({ brand }: { brand?: BrandDesignRow | null }) {
  const { brandId: ctxBrandId, designVars } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  return (
    <>
      <QuickViewModal brandId={brandId} designVars={designVars} />
      <SearchOverlay brandId={brandId} designVars={designVars} />
      <NewsletterModal brandId={brandId} designVars={designVars} />
    </>
  );
}
