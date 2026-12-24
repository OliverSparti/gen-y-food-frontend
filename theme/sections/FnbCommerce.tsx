import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Minus, Plus, Trash2, ShoppingBag, Truck, ShieldCheck, MessageCircle, ChevronDown, Lock, Check, X, Loader2,
} from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getBoolean, getText, getImageUrl, getArray, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useShopQuery } from '@sparti/site-engine/features/shop/useShopDb';
import { useBrandCurrency } from '@sparti/site-engine/features/shop/useBrandCommerceSettings';
import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { resolveVariantSalePrice } from '@sparti/site-engine/features/cms/themes/shared/salePrice';
import { PdpBundlePills } from '@sparti/site-engine/features/shop/pdp/PdpBundlePills';
import { isQuantityVariantTitle, packSelectorTitle } from '@sparti/site-engine/features/shop/pdp/pdpBundleChoices';
import { clampOfferQty, offerIsSellable, offerMaxPurchasable, remainingForVariant, variantOnHand } from '@sparti/site-engine/features/shop/pdp/offerStock';
import { cartLineKey, expandQuantityOffers, isGenericUnitTitle } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';
import type { GalleryImage } from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { supabase } from '@sparti/site-engine/integrations/supabase/client';
import { readBrandLineOaId, lineChatUrl, FNB_LINE_OA_DEFAULT } from '../lib/line';
import { useFnbT, useFnbProvinces } from '../lib/i18n';
import { ProvinceSearchSelect } from '../lib/provinceSearchSelect';
import { Field, FnbShippingMethodStep, fnbShippingDisplayName, isCheckoutPhoneFilled, Step, fnbFieldRowClass, useFnbShippingSelection } from './fnbCheckoutShared';
import { useStorefrontShipping } from '@sparti/site-engine/features/cms/themes/shared/useStorefrontShipping';
import { ProductDescription } from './ProductDescription';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

const FREE_SHIP = 1000;
const baht = (n: number) => '฿' + n.toLocaleString('en-US');
const ctaCls =
  'inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0';

// ── Cart drawer — slide-over portaled to <body> so it anchors to the viewport
// (a sticky header with backdrop-filter would otherwise become the containing
// block). Reads the same useCart(brandId) every commerce section uses, so any
// add-to-cart click anywhere flips it open via the hook's cross-instance event.
// Mounted once by FnbHeader → present on every page. `designVars` carries the
// brand tokens inline so the portal still renders in brand colours outside the
// page's `.cms-ds-*` scope.
export function FnbCartDrawer({ brand }: { brand?: BrandDesignRow | null }) {
  const { brandId: ctxBrandId, designVars } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const cart = useCart(brandId);
  const resolve = useResolveLink();
  const t = useFnbT();
  const { freeShippingThresholdCents } = useStorefrontShipping(brandId);

  useEffect(() => {
    if (typeof document === 'undefined' || !cart.open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [cart.open]);

  if (typeof document === 'undefined') return null;

  const subtotal = cart.subtotalCents / 100;
  const freeShip = (freeShippingThresholdCents != null && freeShippingThresholdCents > 0)
    ? freeShippingThresholdCents / 100
    : FREE_SHIP;
  const remain = Math.max(0, freeShip - subtotal);
  const pct = Math.min(100, Math.round((subtotal / freeShip) * 100));

  return createPortal(
    <div style={designVars} className={`fixed inset-0 z-[200] ${cart.open ? '' : 'pointer-events-none'}`} aria-hidden={!cart.open}>
      <button type="button" aria-label={t('cart.closeCart')} onClick={() => cart.setOpen(false)}
        className={`absolute inset-0 bg-scrim/45 transition-opacity duration-300 motion-reduce:transition-none ${cart.open ? 'opacity-100' : 'opacity-0'}`} />
      <aside role="dialog" aria-modal="true" aria-label={t('cart.yourCart')}
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-background text-foreground shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${cart.open ? 'translate-x-0' : 'translate-x-full'}`}>
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="flex items-center gap-2 font-headline text-lg font-extrabold text-foreground">
            <ShoppingBag className="h-5 w-5 text-primary" strokeWidth={2} /> {t('cart.yourCart')}{cart.count > 0 && <span className="text-muted-foreground">({cart.count})</span>}
          </h2>
          <button type="button" onClick={() => cart.setOpen(false)} aria-label={t('cart.close')}
            className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90 motion-reduce:transition-none"><X className="h-5 w-5" /></button>
        </header>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="h-12 w-12 text-muted-foreground opacity-40" strokeWidth={1.5} />
            <p className="text-sm text-muted-foreground">{t('cart.empty')}</p>
            <button type="button" onClick={() => cart.setOpen(false)}
              className="inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground active:scale-[0.97] motion-reduce:transition-none">{t('cart.shopNow')}</button>
          </div>
        ) : (
          <>
            <div className="border-b border-border px-5 py-3">
              {remain > 0
                ? <p className="text-xs text-muted-foreground">{t('cart.buyMore')} <b className="text-foreground">{baht(remain)}</b> <b className="text-primary">{t('cart.getFreeShip')}</b></p>
                : <p className="text-xs font-bold text-primary">{t('cart.freeShipUnlocked')}</p>}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${pct}%` }} /></div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {cart.items.map((item) => (
                <div key={cartLineKey(item.variantId, item.bundleId)} className="flex gap-3 border-b border-border pb-4 last:border-0">
                  <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-muted">{item.image && <img src={item.image} alt={item.title} className="h-full w-full object-cover" />}</div>
                  <div className="flex flex-1 flex-col">
                    <p className="text-sm font-bold leading-tight text-foreground">{item.title}</p>
                    {item.variantTitle && item.variantTitle !== 'Default' && item.variantTitle !== 'มาตรฐาน' && <p className="mt-0.5 text-xs text-muted-foreground">{item.variantTitle}</p>}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="inline-flex items-center rounded-full ring-1 ring-border">
                        <button type="button" onClick={() => cart.updateQty(item.variantId, item.quantity - 1, item.bundleId)} aria-label={t('cart.decrease')} className="grid h-8 w-8 place-items-center text-muted-foreground active:scale-90 motion-reduce:transition-none"><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-8 text-center text-sm font-bold text-foreground">{item.quantity}</span>
                        <button type="button" onClick={() => cart.updateQty(item.variantId, item.quantity + 1, item.bundleId)} aria-label={t('cart.increase')} className="grid h-8 w-8 place-items-center text-muted-foreground active:scale-90 motion-reduce:transition-none"><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <span className="text-sm font-extrabold text-foreground">{baht((item.priceCents * item.quantity) / 100)}</span>
                    </div>
                    <button type="button" onClick={() => cart.removeItem(item.variantId, item.bundleId)} className="mt-1.5 inline-flex items-center gap-1 self-start text-xs text-muted-foreground transition-colors hover:text-foreground"><Trash2 className="h-3.5 w-3.5" /> {t('cart.remove')}</button>
                  </div>
                </div>
              ))}
            </div>

            <footer className="space-y-3 border-t border-border px-5 py-4">
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t('cart.subtotal')}</span><span className="font-extrabold text-foreground">{baht(subtotal)}</span></div>
              <a href={resolve('/checkout')} onClick={() => cart.setOpen(false)} className={ctaCls}><Lock className="h-4 w-4" strokeWidth={2.5} /> {t('cart.checkout')}</a>
              <a href={resolve('/cart')} onClick={() => cart.setOpen(false)} className="block w-full rounded-full py-2.5 text-center text-sm font-bold text-foreground ring-1 ring-border transition-colors hover:bg-muted">{t('cart.viewCart')}</a>
            </footer>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}

// ── Cart page ────────────────────────────────────────────────────────────────
export function FnbCart({ brand }: Props) {
  const resolve = useResolveLink();
  const { brandId: ctxBrandId } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const cart = useCart(brandId);
  const t = useFnbT();
  const { freeShippingThresholdCents } = useStorefrontShipping(brandId);
  const subtotal = cart.subtotalCents / 100;
  const freeShip = (freeShippingThresholdCents != null && freeShippingThresholdCents > 0)
    ? freeShippingThresholdCents / 100
    : FREE_SHIP;
  const remain = Math.max(0, freeShip - subtotal);

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 md:px-8 md:py-16">
      <h1 className="mb-8 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{t('cart.yourCart')}{cart.count > 0 && <span className="text-muted-foreground"> ({cart.count})</span>}</h1>
      {cart.items.length === 0 ? (
        <div className="rounded-2xl bg-card p-12 text-center shadow-sm">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
          <p className="font-bold text-foreground">{t('cart.emptyShort')}</p>
          <a href={resolve('/store')} className="mt-4 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground active:scale-[0.97] motion-reduce:transition-none">{t('cart.shopNow')}</a>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            {cart.items.map((l) => (
              <div key={cartLineKey(l.variantId, l.bundleId)} className="flex gap-4 rounded-2xl bg-card p-4 shadow-sm">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {l.image && <img src={l.image} alt={l.title} className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-foreground">{l.title}</p>
                  {l.variantTitle && l.variantTitle !== 'Default' && l.variantTitle !== 'มาตรฐาน' && <p className="mt-0.5 text-sm text-muted-foreground">{l.variantTitle}</p>}
                  <div className="mt-3 flex items-center gap-3">
                    <div className="inline-flex items-center rounded-full ring-1 ring-border">
                      <button type="button" aria-label={t('cart.decrease')} onClick={() => cart.updateQty(l.variantId, l.quantity - 1, l.bundleId)} className="grid h-8 w-8 place-items-center text-muted-foreground transition-transform active:scale-90 motion-reduce:transition-none"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="min-w-[28px] text-center text-sm font-bold">{l.quantity}</span>
                      <button type="button" aria-label={t('cart.increase')} onClick={() => cart.updateQty(l.variantId, l.quantity + 1, l.bundleId)} className="grid h-8 w-8 place-items-center text-muted-foreground transition-transform active:scale-90 motion-reduce:transition-none"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                    <button type="button" onClick={() => cart.removeItem(l.variantId, l.bundleId)} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"><Trash2 className="h-3.5 w-3.5" /> {t('cart.remove')}</button>
                  </div>
                </div>
                <div className="self-center text-right font-extrabold text-foreground">{baht((l.priceCents * l.quantity) / 100)}</div>
              </div>
            ))}
          </div>
          <aside className="h-fit rounded-2xl bg-card p-5 shadow-sm lg:sticky lg:top-24">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{t('cart.orderSummary')}</p>
            <div className="mb-1 text-sm text-muted-foreground">{remain > 0 ? <>{t('cart.buyMore')} <b className="text-foreground">{baht(remain)}</b> {t('cart.getFreeShip')}</> : <span className="font-semibold text-primary">{t('cart.freeShipUnlockedShort')}</span>}</div>
            <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.min(100, (subtotal / freeShip) * 100)}%` }} /></div>
            <div className="mt-4 flex justify-between text-sm text-muted-foreground"><span>{t('cart.itemsSubtotal')}</span><span className="font-semibold text-foreground">{baht(subtotal)}</span></div>
            <div className="flex justify-between text-sm text-muted-foreground"><span>{t('cart.shipping')}</span><span>{remain > 0 ? t('cart.calculatedNext') : <span className="font-bold text-primary">{t('cart.free')}</span>}</span></div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-lg font-extrabold text-foreground"><span>{t('cart.subtotal')}</span><span>{baht(subtotal)}</span></div>
            <a href={resolve('/checkout')} className={`${ctaCls} mt-5`}>{t('cart.proceedCheckout')}</a>
          </aside>
        </div>
      )}
    </section>
  );
}

// ── Checkout ─────────────────────────────────────────────────────────────────
interface CheckoutForm {
  email: string; phone: string; first_name: string; last_name: string;
  address: string; province: string; postal: string;
}
export function FnbCheckout({ component, brand }: Props) {
  const items = itemsOf(component);
  const collectShipping = getBoolean(items, 'collect_shipping_address', true);
  const resolve = useResolveLink();
  const { brandId: ctxBrandId, linkBase } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const cart = useCart(brandId);
  const currency = useBrandCurrency(brandId) || 'THB';
  const lineOaId = readBrandLineOaId(brand) ?? FNB_LINE_OA_DEFAULT;
  const t = useFnbT();
  const provinces = useFnbProvinces();
  const ship = useFnbShippingSelection(brandId);

  const [form, setForm] = useState<CheckoutForm>({
    email: '', phone: '', first_name: '', last_name: '', address: '', province: provinces[0], postal: '',
  });
  const set = (k: keyof CheckoutForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((s) => ({ ...s, [k]: e.target.value }));

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lines = cart.items;
  const subtotal = cart.subtotalCents / 100;
  const shipping = ship.shippingCents / 100;
  const totalDue = subtotal + shipping;

  // Persist the order (paymentProvider 'manual'), copy order summary to
  // clipboard, open LINE chat in a new tab, then navigate to order-confirmed.
  const handleOrderViaLine = async () => {
    setError(null);
    if (!brandId) { setError(t('checkout.errStoreNotFound')); return; }
    if (!lines.length) return;
    if (collectShipping && !isCheckoutPhoneFilled(form.phone)) {
      setError(t('checkout.errPhoneRequired')); return;
    }
    if (collectShipping && (!form.first_name.trim() || !form.address.trim() || !form.postal.trim())) {
      setError(t('checkout.errFillLineFields')); return;
    }
    if (ship.options.length > 0 && !ship.shippingOptionId) {
      setError(t('checkout.errPickShipping')); return;
    }
    setSubmitting(true);
    // Open LINE window NOW — synchronously inside the user-gesture call stack.
    // After any `await`, browsers treat window.open() as a popup and block it.
    const lineUrl = lineChatUrl(lineOaId);
    const lineWin = lineUrl ? window.open('', '_blank', 'noopener,noreferrer') : null;
    try {
      const digits = form.phone.replace(/\D/g, '');
      const email = form.email.trim() || `${digits || 'guest'}@line.genyfood.com`;
      const { data, error: fnErr } = await supabase.functions.invoke<{ ok: boolean; orderId?: string; error?: string }>(
        'storefront-checkout',
        {
          body: {
            brandId,
            items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, bundleId: l.bundleId ?? undefined })),
            customer: {
              email, firstName: form.first_name.trim(),
              lastName: form.last_name.trim(), phone: form.phone.trim(),
            },
            shippingAddress: {
              address_1: form.address.trim(), city: form.province, country_code: 'th',
              postal_code: form.postal.trim(), province: form.province,
            },
            shippingOptionId: ship.shippingOptionId,
            paymentProvider: 'manual',
            currencyCode: currency,
          },
        },
      );
      if (fnErr || !data?.ok) {
        setError(data?.error ?? fnErr?.message ?? t('checkout.errSaveOrder'));
        setSubmitting(false); return;
      }
      const orderId = data.orderId ?? '';
      const itemLines = lines
        .map((l) => `• ${l.title}${l.variantTitle && l.variantTitle !== 'มาตรฐาน' ? ` (${l.variantTitle})` : ''} x${l.quantity} — ${baht((l.priceCents * l.quantity) / 100)}`)
        .join('\n');
      const msg = [
        'สั่งซื้อจาก genyfood.com 🍣',
        orderId ? `เลขที่ออเดอร์: ${orderId}` : '',
        `ชื่อ: ${`${form.first_name.trim()} ${form.last_name.trim()}`.trim()}`,
        `โทร: ${form.phone.trim()}`,
        `ที่อยู่: ${form.address.trim()} ${form.province} ${form.postal.trim()}`,
        '——',
        itemLines,
        '——',
        ship.selected ? `จัดส่ง: ${fnbShippingDisplayName(ship.selected.name, t)} — ${shipping > 0 ? baht(shipping) : 'ฟรี'}` : '',
        `ยอดรวม: ${baht(totalDue)}`,
      ].filter(Boolean).join('\n');
      cart.clear();
      try { await navigator.clipboard.writeText(msg); } catch { /* ignore — clipboard permission may be blocked */ }
      // Navigate the pre-opened window to LINE (safe after await — window already exists).
      if (lineWin && lineUrl) lineWin.location.href = lineUrl;
      // Use linkBase when in the theme preview so the redirect stays inside
      // /theme/gen-y-food/order-confirmed instead of jumping to a bare /order-confirmed.
      const confirmedBase = linkBase ? `${linkBase}/order-confirmed` : resolve('/order-confirmed');
      window.location.href = `${confirmedBase}?order_id=${encodeURIComponent(orderId)}`;
    } catch (e) {
      lineWin?.close();
      setError(e instanceof Error ? e.message : t('checkout.errGeneric'));
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
      <h1 className="mb-8 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{t('checkout.title')}</h1>
      <div className="grid items-start gap-10 lg:grid-cols-[1.25fr_.85fr] lg:gap-12">
        <form onSubmit={(e) => e.preventDefault()}>
          <Step n={1} title={t('checkout.contact')}>
            <Field label={t('checkout.email')} hint={t('checkout.emailHint')} type="email" placeholder="you@email.com" value={form.email} onChange={set('email')} />
          </Step>
          {collectShipping ? (
          <Step n={2} title={t('checkout.shippingAddress')}>
            <div className={fnbFieldRowClass}><Field label={t('checkout.firstName')} placeholder={t('checkout.firstNamePlaceholder')} value={form.first_name} onChange={set('first_name')} /><Field label={t('checkout.lastName')} placeholder={t('checkout.lastName')} value={form.last_name} onChange={set('last_name')} /></div>
            <Field label={t('checkout.shippingPhone')} hint={t('checkout.phoneHint')} type="tel" inputMode="tel" autoComplete="tel" placeholder="08X-XXX-XXXX" value={form.phone} onChange={set('phone')} required />
            <Field label={t('checkout.address')} placeholder={t('checkout.addressPlaceholder')} value={form.address} onChange={set('address')} />
            <div className={fnbFieldRowClass}>
              <label className="block min-w-0"><span className="mb-2 block text-sm font-semibold leading-snug text-foreground">{t('checkout.province')}</span>
                <ProvinceSearchSelect
                  value={form.province}
                  options={provinces}
                  onChange={(next) => setForm((s) => ({ ...s, province: next }))}
                  searchPlaceholder={t('checkout.searchProvince')}
                  emptyLabel={t('checkout.noProvinceMatch')}
                  listLabel={t('checkout.province')}
                  clearLabel={t('checkout.clearProvinceSearch')}
                /></label>
              <Field label={t('checkout.postal')} placeholder="10xxx" value={form.postal} onChange={set('postal')} />
            </div>
          </Step>
          ) : null}
          {collectShipping ? <FnbShippingMethodStep brandId={brandId} n={3} /> : null}
          <Step n={collectShipping ? 4 : 2} title={t('checkout.orderViaLine')}>
            <div className="rounded-2xl bg-muted p-5">
              <p className="text-sm leading-relaxed text-foreground/80">{t('checkout.lineExplainer')}</p>
            </div>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          </Step>
        </form>

        <aside className="h-fit w-full self-start overflow-hidden rounded-2xl bg-card shadow-md lg:sticky lg:top-28">
          <div className="flex min-h-8 items-center px-6 pt-6"><h2 className="font-headline text-lg font-bold leading-none text-foreground">{t('cart.orderSummary')}</h2></div>
          <div className="mt-4">
            {lines.length === 0
              ? <p className="px-6 py-8 text-center text-sm text-muted-foreground">{t('cart.emptyDash')} <a href={resolve('/store')} className="font-bold text-primary">{t('cart.shopNow')}</a></p>
              : lines.map((l) => (
                <div key={l.variantId} className="flex items-center gap-4 border-b border-border px-6 py-4 last:border-0">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">{l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}<span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-foreground text-[0.7rem] font-bold text-background">{l.quantity}</span></div>
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-foreground">{l.title}</div>{l.variantTitle && l.variantTitle !== 'มาตรฐาน' && <div className="mt-0.5 text-xs text-muted-foreground">{l.variantTitle}</div>}</div>
                  <div className="shrink-0 pl-2 text-sm font-bold text-foreground">{baht((l.priceCents * l.quantity) / 100)}</div>
                </div>
              ))}
          </div>
          <div className="bg-muted px-6 py-5">
            <div className="flex justify-between py-1.5 text-sm text-muted-foreground"><span>{t('cart.itemsSubtotal')}</span><span>{baht(subtotal)}</span></div>
            <div className="flex justify-between py-1.5 text-sm text-muted-foreground"><span>{t('cart.shipping')}</span><span className="font-bold text-primary">{ship.loading ? t('checkout.loadingShipping') : ship.options.length === 0 ? t('cart.calculatedNext') : (shipping > 0 ? baht(shipping) : t('cart.free'))}</span></div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-4 text-xl font-extrabold text-foreground"><span>{t('checkout.totalDue')}</span><span>{baht(totalDue)}</span></div>
            <button type="button" onClick={() => void handleOrderViaLine()} disabled={!lines.length || submitting || ship.loading} className={`${ctaCls} mt-6 ${(!lines.length || submitting || ship.loading) ? 'pointer-events-none opacity-50' : ''}`}>
              {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> {t('checkout.submitting')}</> : t('checkout.orderViaLine')}
            </button>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 shrink-0" /> {t('checkout.badgeSsl')}</span><span>PCI-DSS</span><span>{t('checkout.badgeRefund')}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

// ── Product detail — live catalog product by handle (demo fallback) ──────────
const PDP_ACC_DEMO_BODY = 'แซลมอนนอร์เวย์เกรดซาชิมิ คัดสดทุกวัน หั่นพร้อมเสิร์ฟ บรรจุสุญญากาศ คงความสดและรสชาติ';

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

/** Resolve the product handle: a fixed CMS field wins, else the `/products/<handle>` URL segment. */
function readPdpIdentifier(items: ComponentSchema['items']): string | null {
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

export function FnbProductDetail({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const { langCode, salesChannelId } = usePageContext();
  const t = useFnbT();
  const brandId = brand?.id ?? null;
  const currency = useBrandCurrency(brandId);
  const money = (n: number) => ((currency || 'THB').toUpperCase() === 'THB' ? baht(n) : `${currency} ${n.toLocaleString()}`);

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

  const [variantIx, setVariantIx] = useState(0);
  const [size, setSize] = useState('250 ก.');
  const [qty, setQty] = useState(1);
  const [open, setOpen] = useState(0);
  const [imgIx, setImgIx] = useState(0);

  // Gallery: editor override → live images → live thumbnail → CMS demo image.
  const liveImgs = (data?.images ?? []).map((i) => i.url).filter(Boolean);
  if (product && !liveImgs.length) { const t = product.thumbnail || product.image_url || product.thumbnail_url; if (t) liveImgs.push(t); }
  const demoImg = getImageUrl(items, 'image');
  const overrideImgs = overrideGallery.map((g) => g?.url).filter((u): u is string => !!u);
  const productImgs = overrideImgs.length ? overrideImgs : liveImgs.length ? liveImgs : (demoImg ? [demoImg] : []);

  const variants = data?.variants ?? [];
  const offers = expandQuantityOffers(variants, {
    unitLabel: () => packSelectorTitle(1),
  });
  const defaultIx = Math.max(0, offers.findIndex((o) => !o.bundleId && o.title.includes('ปลีก')));
  const offer = offers[variantIx] ?? offers[defaultIx] ?? offers[0];
  const variant = variants.find((v) => v.id === offer?.variantId) ?? variants[0];
  const packImgs = offer?.imageUrls ?? [];
  const images = packImgs.length ? packImgs : productImgs;
  const heroImg = images[Math.min(imgIx, Math.max(0, images.length - 1))] || '';
  const priced = offer?.bundleId
    ? { displayCents: Math.round(offer.priceMajor * 100), compareAtCents: null as number | null }
    : resolveVariantSalePrice(variant);
  const priceAmt = priced.displayCents != null ? priced.displayCents / 100 : null;
  const compareAtAmt = priced.compareAtCents != null ? priced.compareAtCents / 100 : null;

  const title = ov('p_title') || product?.title || (identifier ? '' : 'แซลมอนซาชิมิ พรีเมียม');
  const eyebrow = ov('p_type') || product?.collection_title || product?.product_type || (identifier ? '' : t('pdp.freshPick'));
  const desc = ov('p_description') || product?.description || (identifier ? '' : 'แซลมอนนอร์เวย์เกรดซาชิมิ คัดสดทุกวัน เนื้อแน่น มันกำลังดี เหมาะกับซาชิมิ ซูชิ และดงบุริ');
  const accordions = [
    { t: t('pdp.accDetailsTitle'), b: ov('p_description') || product?.description || PDP_ACC_DEMO_BODY },
    { t: t('pdp.accStorageTitle'), b: t('pdp.accStorageBody') },
    { t: t('pdp.accShippingTitle'), b: t('pdp.accShippingBody') },
  ];

  const cart = useCart(brandId);
  const onHand = variantOnHand(variant);
  const remaining = remainingForVariant(onHand, cart.items, variant?.id ?? '');
  const packQty = offer?.qty ?? 1;
  const maxPacks = offerMaxPurchasable(remaining, packQty);
  const canSell = !!product && !!variant && offerIsSellable(remaining, packQty);
  const canAdd = canSell;
  const onAdd = () => {
    if (!product || !variant || !canSell) return;
    const nextQty = clampOfferQty(qty, remaining, packQty);
    if (nextQty < 1) return;
    cart.addItem({
      variantId: variant.id,
      productId: product.id,
      productHandle: product.handle,
      title: product.title,
      variantTitle: offer ? packSelectorTitle(offer.qty) : variant.title,
      image: heroImg || product.thumbnail || product.image_url || null,
      priceCents: offer
        ? Math.round(offer.priceMajor * 100)
        : (priced.displayCents ?? (typeof variant.price_cents === 'number' ? variant.price_cents : Math.round((priceAmt ?? 0) * 100))),
      currencyCode: currency || 'THB',
      quantity: nextQty,
      bundleId: offer?.bundleId,
      packQty: offer?.qty,
    });
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="md:sticky md:top-24 md:self-start">
          <div className="aspect-square overflow-hidden rounded-3xl bg-muted shadow-md">{heroImg && <img src={heroImg} alt={title} className="h-full w-full object-cover" />}</div>
          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2.5">
              {images.slice(0, 5).map((src, i) => (
                <button key={i} type="button" onClick={() => setImgIx(i)} aria-label={`${t('pdp.imageN')} ${i + 1}`}
                  className={`h-16 w-16 overflow-hidden rounded-xl bg-muted transition-shadow active:scale-95 motion-reduce:transition-none ${imgIx === i ? 'shadow-[inset_0_0_0_2px] shadow-primary' : 'shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{eyebrow}</span>
          <h1 className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{title}</h1>
          <div className="mt-4 flex items-baseline gap-3">
            {priceAmt != null
              ? (
                <>
                  <span className="text-3xl font-extrabold text-foreground">{money(priceAmt)}</span>
                  {compareAtAmt != null ? (
                    <span className="text-lg text-muted-foreground line-through">{money(compareAtAmt)}</span>
                  ) : null}
                </>
              )
              : <><span className="text-3xl font-extrabold text-foreground">฿390</span><span className="text-lg text-muted-foreground line-through">฿450</span><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-primary">{t('pdp.save')} ฿60</span></>}
          </div>
          <ProductDescription value={desc} className="mt-4 max-w-[52ch] text-muted-foreground" />

          {(() => {
            const variantRow = offers.filter((o) => !o.bundleId).map((o) => {
              const v = variants.find((x) => x.id === o.variantId);
              const raw = (v?.title || o.title || '').trim();
              const hide = isGenericUnitTitle(raw) || isQuantityVariantTitle(raw);
              return { variantId: o.variantId, ix: offers.indexOf(o), title: hide ? packSelectorTitle(1) : raw, hide };
            });
            const visibleVariants = variantRow.filter((r) => !r.hide);
            const packChoices = offers
              .filter((o) => o.variantId === offer?.variantId)
              .map((o) => ({ bundleId: o.bundleId, qty: o.qty, title: packSelectorTitle(o.qty), ix: offers.indexOf(o) }));
            if (visibleVariants.length > 1 || packChoices.length > 1) {
              return (
                <div className="mt-6 space-y-5">
                  {visibleVariants.length > 1 ? (
                    <div>
                      <div className="mb-2 text-sm font-bold text-foreground">{t('pdp.options')}</div>
                      <div className="flex flex-wrap gap-2">
                        {visibleVariants.map((r) => (
                          <button
                            key={r.variantId}
                            type="button"
                            onClick={() => { setVariantIx(r.ix); setImgIx(0); }}
                            className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-shadow active:scale-95 motion-reduce:transition-none ${offer?.variantId === r.variantId ? 'bg-muted text-primary shadow-[inset_0_0_0_2px] shadow-primary' : 'bg-card text-foreground shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'}`}
                          >
                            {r.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <PdpBundlePills
                    choices={packChoices}
                    selectedBundleId={offer?.bundleId ?? null}
                    isAvailable={(c) => offerIsSellable(remaining, c.qty)}
                    onSelect={(id) => {
                      const hit = packChoices.find((c) => c.bundleId === id);
                      if (hit) { setVariantIx(hit.ix); setImgIx(0); }
                    }}
                  />
                </div>
              );
            }
            return null;
          })()}
          {!product && !identifier && offers.length < 2 ? (
            <div className="mt-6"><div className="mb-2 text-sm font-bold text-foreground">{t('pdp.size')}</div><div className="flex flex-wrap gap-2">{['250 ก.','500 ก.','1 กก.'].map((s)=>(
              <button key={s} type="button" onClick={()=>setSize(s)} className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-shadow active:scale-95 motion-reduce:transition-none ${size===s?'bg-muted text-primary shadow-[inset_0_0_0_2px] shadow-primary':'bg-card text-foreground shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'}`}>{s}</button>
            ))}</div></div>
          ) : null}

          <div className="mt-6 flex gap-3">
            <div className="inline-flex items-center rounded-full ring-1 ring-border">
              <button type="button" aria-label={t('cart.decrease')} onClick={()=>setQty(q=>Math.max(1,q-1))} className="grid h-[52px] w-12 place-items-center text-muted-foreground text-lg active:scale-90 motion-reduce:transition-none">−</button>
              <span className="min-w-[44px] text-center text-base font-extrabold">{qty}</span>
              <button type="button" aria-label={t('cart.increase')} onClick={()=>setQty(q=>{
                const next = q + 1;
                return maxPacks == null ? next : Math.min(next, Math.max(1, maxPacks));
              })} className="grid h-[52px] w-12 place-items-center text-muted-foreground text-lg active:scale-90 motion-reduce:transition-none">+</button>
            </div>
            {canAdd
              ? <button type="button" onClick={onAdd} className={ctaCls}><ShoppingBag className="h-5 w-5" strokeWidth={2} /> {t('pdp.addToCart')}</button>
              : product && variant
                ? <button type="button" disabled className={`${ctaCls} cursor-not-allowed opacity-45`}><ShoppingBag className="h-5 w-5" strokeWidth={2} /> {t('pdp.soldOut')}</button>
              : <a href={resolve('/store')} className={ctaCls}><ShoppingBag className="h-5 w-5" strokeWidth={2} /> {t('pdp.viewAll')}</a>}
          </div>

          <div className="mt-6 grid gap-2.5 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2.5"><Truck className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} /> {t('pdp.trustShipping')}</div>
            <div className="flex items-center gap-2.5"><ShieldCheck className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} /> {t('pdp.trustCold')}</div>
            <div className="flex items-center gap-2.5"><MessageCircle className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} /> {t('pdp.trustLine')}</div>
          </div>

          <div className="mt-6">{accordions.map((a,i)=>(
            <div key={i} className="border-b border-border">
              <button type="button" onClick={()=>setOpen(open===i?-1:i)} className="flex w-full items-center justify-between py-4 text-left font-bold text-foreground">{a.t}<ChevronDown className={`h-5 w-5 text-primary transition-transform ${open===i?'rotate-180':''} motion-reduce:transition-none`} /></button>
              <div className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open===i?'grid-rows-[1fr]':'grid-rows-[0fr]'}`}><div className="overflow-hidden"><ProductDescription value={a.b} className="pb-4 text-sm text-muted-foreground" /></div></div>
            </div>
          ))}</div>
          <a href={resolve('/store')} className="mt-6 inline-block text-sm font-bold text-primary">{t('pdp.backToStore')}</a>
        </div>
      </div>
    </section>
  );
}

// ── Order confirmed ──────────────────────────────────────────────────────────
export function FnbOrderConfirmed({ component }: Props) {
  const resolve = useResolveLink();
  const t = useFnbT();
  void component;
  const [orderNo, setOrderNo] = useState<string | null>(null);
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const id = (qs.get('order_id') || qs.get('order') || qs.get('orderId') || '').trim();
    setOrderNo(id || null);
  }, []);
  return (
    <section className="mx-auto max-w-xl px-4 py-20 text-center md:py-28">
      <span className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-primary/12 text-primary"><Check className="h-10 w-10" strokeWidth={2.5} /></span>
      <h1 className="font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{t('confirmed.thanks')}</h1>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">{t('confirmed.body')}</p>
      <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full bg-muted px-5 py-2.5 text-sm font-bold text-foreground">
        {orderNo ? `${t('confirmed.orderNo')} · #${orderNo}` : t('confirmed.orderNo')}
      </div>
      <div className="mt-8"><a href={resolve('/store')} className="inline-flex items-center justify-center rounded-full bg-primary px-8 py-4 text-base font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0">{t('confirmed.continue')}</a></div>
    </section>
  );
}
/* US-G2-KEEP-TIP
              <button key={o.key} type="button" onClick={()=>{ setVariantIx(i); setImgIx(0); }} className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-shadow active:scale-95 motion-reduce:transition-none ${variantIx===i?'bg-muted text-primary shadow-[inset_0_0_0_2px] shadow-primary':'bg-card text-foreground shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'}`}>{o.title || `${t('pdp.variantN')} ${i+1}`}</button>
*/
