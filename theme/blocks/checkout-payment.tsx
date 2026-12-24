// block-fnb-checkout-payment — THE COUPLED transactional checkout atom.
//
// This atom OWNS the entire submit path: payment-method selection, the KBank
// card form + PromptPay QR panel, the public LINE explainer (fallback),
// `handlePlaceOrder` (KBank card tokenize / PromptPay QR) + `handleOrderViaLine`
// (paymentProvider 'manual' → persist → redirect to LINE), the `cardRef`, and
// the `storefront-checkout` invoke. The place-order BUTTON lives here too (moved
// out of the summary aside) so the transactional unit stays whole and its
// label / disabled-state / handler are never split across atoms.
//
// Form + pay + submitting + error come from the shared `fnbCheckoutStore` (the
// contact / address atoms are its writers); cart comes from `useCart`.
//
// Gateway visibility: once a KBank public key is configured, the storefront
// shows methods from Connect `active_methods` (null/undefined → PromptPay +
// Card defaults). Card is public when enabled there — not admin-gated via
// `?showpay=1`. LINE remains the fallback only when no KBank public key is set.
import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useBrandCurrency } from '@sparti/site-engine/features/shop/useBrandCommerceSettings';
import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { useStorefrontPaymentOptions } from '@sparti/site-engine/features/cms/themes/sparti/useStorefrontPayments';
import { resolveActiveKBankMethods } from '@sparti/site-engine/features/connectors/model/kbankMethods';
import { KBankCardForm, type KBankCardFormHandle } from '@sparti/site-engine/features/cms/themes/sparti/payment-widgets/KBankCardForm';
import { KBankQrPanel } from '@sparti/site-engine/features/cms/themes/sparti/payment-widgets/KBankQrPanel';
import { supabase } from '@sparti/site-engine/integrations/supabase/client';
import { readBrandLineOaId, lineOrderMessageUrl } from '../lib/line';
import { baht, ctaCls, FnbShippingMethodStep, fnbShippingDisplayName, isCheckoutPhoneFilled, OptionCard, Step, useFnbShippingSelection } from '../sections/fnbCheckoutShared';
import { useFnbCheckoutStore } from '../sections/fnbCheckoutStore';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

const PAYMENTS = [
  { id: 'promptpay', label: 'PromptPay QR', desc: 'สแกนจ่ายผ่านแอปธนาคารไทย' },
  { id: 'card', label: 'บัตรเครดิต / เดบิต', desc: 'Visa · Mastercard · JCB (PCI-DSS)' },
];

function BlockFnbCheckoutPayment({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const resolve = useResolveLink();
  const { brandId: ctxBrandId } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const cart = useCart(brandId);
  const raw = useBrandCurrency(brandId);
  const currency = (raw && raw.toLowerCase() !== 'usd' ? raw : 'THB').toUpperCase();
  const items = itemsOf(component);

  const [state, actions] = useFnbCheckoutStore(brandId);
  const { form, pay, submitting, error } = state;
  const t = useFnbT();

  const lineOaId = readBrandLineOaId(brand);
  const paymentOptions = useStorefrontPaymentOptions(brandId);
  const kbankPublicKey = paymentOptions.data?.kbankPublicKey ?? null;
  const kbankMid = paymentOptions.data?.kbankMid ?? null;
  const kbankIsLive = paymentOptions.data?.kbankIsLive ?? true;
  const cardRef = useRef<KBankCardFormHandle | null>(null);

  // PromptPay/QR verified end-to-end 2026-07-08: widget renders (create()+show()
  // fix, see KBankQrView), a real sandbox QR payment was simulated via KBank's
  // Merchant Portal, and storefront-checkout's kbank_status poll finalized the
  // order with the correct captured amount. kbank-webhook is still NOT
  // confirmed firing (registering it is a static Merchant Portal setting KBank
  // controls, not something this codebase can push) — so finalization does not
  // depend on it: the poll itself now finalizes on paid (idempotent, safe if
  // the webhook ever also fires). Public since the poll path is self-sufficient.
  // Gateway configured when public key is present; method list comes from
  // Connect active_methods (defaults: PromptPay + Card when null).
  const showGateway = !!kbankPublicKey;
  const kbankActiveMethods = paymentOptions.data?.kbankActiveMethods ?? null;
  const activeKBank = resolveActiveKBankMethods(kbankActiveMethods);
  const visiblePayments = PAYMENTS.filter((p) =>
    activeKBank.some((m) => m.code === p.id),
  );

  useEffect(() => {
    if (!visiblePayments.length) return;
    if (visiblePayments.some((p) => p.id === pay)) return;
    const next = visiblePayments.find((p) => p.id === 'promptpay') ?? visiblePayments[0];
    if (next) actions.setPay(next.id as typeof pay);
  }, [visiblePayments, pay, actions]);

  // The QR panel state is transient to this transactional atom (created only
  // after a successful PromptPay order create), so it stays local here.
  const [qr, setQr] = useState<{ kbankOrderId: string; orderId: string; qrPayload?: string | null; qrImage?: string | null } | null>(null);

  const lines = cart.items;
  const ship = useFnbShippingSelection(brandId);
  const subtotal = cart.subtotalCents / 100;
  const shipping = ship.shippingCents / 100;
  const totalDue = subtotal + shipping;

  // Editable copy.
  const stepTitleAdmin = getText(items, 'step_title_admin') || t('checkout.title');
  const stepTitleLine = getText(items, 'step_title_line') || t('checkout.orderViaLine');
  const lineExplainer = getText(items, 'line_explainer') || t('checkout.lineExplainer');
  const placeOrderLabelAdmin = getText(items, 'place_order_label_admin') || t('checkout.placeOrder');
  const placeOrderLabelLine = getText(items, 'place_order_label_line') || t('checkout.orderViaLine');
  // Distinct label for the QR path — "confirm order" doesn't tell the shopper a
  // QR is about to appear; naming the action sets the right expectation.
  const placeOrderLabelQr = getText(items, 'place_order_label_qr') || 'สร้าง QR ชำระเงิน';
  const submittingLabel = getText(items, 'submitting_label') || t('checkout.submitting');

  const setError = actions.setError;
  const setSubmitting = actions.setSubmitting;

  const handlePlaceOrder = async () => {
    setError(null);
    if (!brandId) { setError(t('checkout.errStoreNotFound')); return; }
    if (!lines.length) return;
    if (!isCheckoutPhoneFilled(form.phone)) {
      setError(t('checkout.errPhoneRequired')); return;
    }
    if (!form.email.trim() || !form.first_name.trim() || !form.address.trim() || !form.postal.trim()) {
      setError(t('checkout.errFillPayFields')); return;
    }
    if (ship.options.length > 0 && !ship.shippingOptionId) {
      setError(t('checkout.errPickShipping')); return;
    }
    let token: string | null = null;
    if (pay === 'card') {
      if (!kbankPublicKey || !cardRef.current) { setError('แบบฟอร์มบัตรยังไม่พร้อม กรุณารอสักครู่'); return; }
      setSubmitting(true);
      try { token = await cardRef.current.tokenize(); }
      catch (e) {
        setError(e instanceof Error ? e.message : 'ตรวจสอบข้อมูลบัตรไม่สำเร็จ');
        setSubmitting(false);
        return;
      }
    } else {
      setSubmitting(true);
    }
    try {
      const orderConfirmedAbs = window.location.origin + resolve('/order-confirmed');
      const { data, error: fnErr } = await supabase.functions.invoke<{
        ok: boolean; orderId?: string; paid?: boolean;
        authorizeUri?: string; kbankOrderId?: string;
        qrPayload?: string | null; qrImage?: string | null; error?: string;
      }>('storefront-checkout', {
        body: {
          brandId,
          items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, bundleId: l.bundleId ?? undefined })),
          customer: {
            email: form.email.trim(), firstName: form.first_name.trim(),
            lastName: form.last_name.trim(), phone: form.phone.trim(),
          },
          shippingAddress: {
            address_1: form.address.trim(), city: form.province, country_code: 'th',
            postal_code: form.postal.trim(), province: form.province,
          },
            shippingOptionId: ship.shippingOptionId,
            paymentProvider: 'kbank',
          paymentMethod: pay,
          paymentToken: token,
          returnUrl: orderConfirmedAbs,
          currencyCode: currency,
        },
      });
      if (fnErr || !data?.ok) {
        setError(data?.error ?? fnErr?.message ?? t('checkout.errPayment'));
        setSubmitting(false); return;
      }
      // Card settled inline → straight to confirmation.
      if (data.paid) {
        cart.clear();
        window.location.href = `${resolve('/order-confirmed')}?order_id=${encodeURIComponent(data.orderId ?? '')}`;
        return;
      }
      // Card 3-D Secure → redirect to the bank authorize page.
      if (data.authorizeUri) { window.location.href = data.authorizeUri; return; }
      // PromptPay → render the QR client-side from KBank's order id; the webhook
      // settles when the shopper scans.
      if (data.kbankOrderId && data.orderId) {
        setQr({ kbankOrderId: data.kbankOrderId, orderId: data.orderId, qrPayload: data.qrPayload, qrImage: data.qrImage });
        setSubmitting(false); return;
      }
      setError(t('checkout.errPaymentStart'));
      setSubmitting(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('checkout.errGeneric'));
      setSubmitting(false);
    }
  };

  // Public flow: persist the order (paymentProvider 'manual' — no online
  // payment), then hand off to LINE with the order details prefilled so the shop
  // confirms payment + delivery there. The order is in the DB either way.
  const handleOrderViaLine = async () => {
    setError(null);
    if (!brandId) { setError(t('checkout.errStoreNotFound')); return; }
    if (!lines.length) return;
    if (!isCheckoutPhoneFilled(form.phone)) {
      setError(t('checkout.errPhoneRequired')); return;
    }
    if (!form.first_name.trim() || !form.address.trim() || !form.postal.trim()) {
      setError(t('checkout.errFillLineFields')); return;
    }
    if (ship.options.length > 0 && !ship.shippingOptionId) {
      setError(t('checkout.errPickShipping')); return;
    }
    setSubmitting(true);
    try {
      const digits = form.phone.replace(/\D/g, '');
      // Email is optional for a LINE order; synthesise a stable one per phone so
      // the order row (and its customer) is still valid.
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
      const lineUrl = lineOrderMessageUrl(lineOaId, msg);
      window.location.href = lineUrl ?? `${resolve('/order-confirmed')}?order_id=${encodeURIComponent(orderId)}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : t('checkout.errGeneric'));
      setSubmitting(false);
    }
  };

  return (
    <>
    <FnbShippingMethodStep brandId={brandId} n={3} />
    <Step n={4} title={showGateway ? stepTitleAdmin : stepTitleLine}>
      {showGateway && (<>
      {visiblePayments.map((p) => (
        <OptionCard key={p.id} active={pay === p.id} onClick={() => { actions.setPay(p.id as typeof pay); setQr(null); }} title={p.label} desc={p.desc}
          right={<span className="inline-flex min-w-[5.75rem] items-center justify-center whitespace-nowrap rounded-md bg-muted px-2.5 py-1 text-[0.68rem] font-bold text-muted-foreground">{p.id === 'promptpay' ? 'PromptPay' : 'บัตรเครดิต'}</span>} />
      ))}
      {pay === 'card' && (
        kbankPublicKey
          ? <div className="rounded-2xl bg-muted p-5"><KBankCardForm ref={cardRef} publicKey={kbankPublicKey} merchantId={kbankMid ?? ''} amountCents={cart.subtotalCents + ship.shippingCents} currency={currency} isLive={kbankIsLive} onError={setError} /></div>
          : <p className="rounded-2xl bg-muted p-4 text-sm text-destructive">KBank ยังไม่ได้ตั้งค่า public key — ตรวจสอบที่ตั้งค่าการชำระเงิน</p>
      )}
      {pay === 'promptpay' && (
        <div className="rounded-2xl bg-muted px-5 py-6 text-center">
          {qr ? (
            <KBankQrPanel
              brandId={brandId ?? ''}
              kbankOrderId={qr.kbankOrderId}
              qrPayload={qr.qrPayload}
              qrImage={qr.qrImage}
              publicKey={kbankPublicKey}
              merchantId={kbankMid}
              amountCents={cart.subtotalCents + ship.shippingCents}
              currency={currency}
              isLive={kbankIsLive}
              returnUri={`${window.location.origin}${resolve('/order-confirmed')}?order_id=${encodeURIComponent(qr.orderId)}`}
              onPaid={() => { cart.clear(); window.location.href = `${resolve('/order-confirmed')}?order_id=${encodeURIComponent(qr.orderId)}`; }}
              onError={setError}
              onExpired={() => setQr(null)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">{t('checkout.promptPayHint')}</p>
          )}
        </div>
      )}
      </>)}
      {!showGateway && (
        <div className="rounded-2xl bg-muted p-5">
          <p className="text-sm leading-relaxed text-foreground/80">{lineExplainer}</p>
        </div>
      )}
      {error && <p className="text-sm font-medium text-destructive">{error}</p>}

      {/* Once a QR order exists, KBankQrPanel owns the "waiting for payment" /
          "I've paid" affordances — a second submit here would create a
          duplicate KBank order for the same cart, so it's hidden, not just
          disabled. setQr(null) on method-switch (OptionCard onClick above)
          already restores it if the shopper picks a different payment method. */}
      {!(pay === 'promptpay' && qr) && (
        <div className="pt-4">
          <button type="button" onClick={() => void (showGateway ? handlePlaceOrder() : handleOrderViaLine())} disabled={!lines.length || submitting || ship.loading} className={`${ctaCls} ${(!lines.length || submitting || ship.loading) ? 'pointer-events-none opacity-50' : ''}`}>
            {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> {submittingLabel}</> : (showGateway ? (pay === 'promptpay' ? placeOrderLabelQr : placeOrderLabelAdmin) : placeOrderLabelLine)}
          </button>
        </div>
      )}
    </Step>
    </>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-checkout-payment',
  name: 'Payment & place order',
  category: 'Commerce',
  theme: 'gen-y-food',
  description:
    'Checkout step 3 + place-order button. Owns the whole transaction: payment-method selection, KBank PromptPay QR / card (public when enabled in Connect active_methods), the LINE order fallback, and the storefront-checkout submit.',
  tags: ['checkout', 'payment', 'commerce', 'gen-y-food'],
  fields: [
    { name: 'step_title_admin', kind: 'text', label: 'Step title (gateway)', translatable: true, default: 'ชำระเงิน' },
    { name: 'step_title_line', kind: 'text', label: 'Step title (LINE)', translatable: true, default: 'สั่งซื้อผ่าน LINE' },
    { name: 'line_explainer', kind: 'longtext', label: 'LINE explainer copy', translatable: true, default: 'ยืนยันคำสั่งซื้อแล้ว ระบบจะพาไปแชทกับเราใน LINE พร้อมรายละเอียดสินค้าทั้งหมด เพื่อยืนยันการชำระเงินและรอบจัดส่ง' },
    { name: 'place_order_label_admin', kind: 'text', label: 'Place-order label (gateway)', translatable: true, default: 'ยืนยันการสั่งซื้อ' },
    { name: 'place_order_label_qr', kind: 'text', label: 'Place-order label (QR)', translatable: true, default: 'สร้าง QR ชำระเงิน' },
    { name: 'place_order_label_line', kind: 'text', label: 'Place-order label (LINE)', translatable: true, default: 'สั่งซื้อผ่าน LINE' },
    { name: 'submitting_label', kind: 'text', label: 'Submitting label', translatable: true, default: 'กำลังดำเนินการ…' },
    // Editor-only gateway launcher (stores nothing) — connect the KBank
    // credentials this step charges through, straight from the panel.
    { name: 'payment_setup', kind: 'payment_setup', label: 'Payment processors', help: 'Connect KBank for this brand — the card / PromptPay widgets use these credentials.' },
    { name: 'shipping_setup', kind: 'shipping_setup', label: 'Shipping methods', help: 'Add or edit live shipping methods. Checkout lists these options for the shopper.' },
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-checkout-payment', component: BlockFnbCheckoutPayment, schema };
export default descriptor;
