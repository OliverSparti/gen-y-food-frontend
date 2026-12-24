// block-fnb-checkout-summary — the checkout order-summary aside. Decomposed
// per-element atom, READ-ONLY: cart line items + subtotal / shipping / total +
// trust badges. Markup verbatim from the monolith's summary aside, MINUS the
// place-order button and its wrapping error — those moved into
// `block-fnb-checkout-payment` so the transactional unit stays whole. Labels are
// editable. Cart comes from `useCart`.
import { Lock } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { cartLineKey } from '@sparti/site-engine/features/shop/product-editor/quantityBundle';
import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { baht, useFnbShippingSelection } from '../sections/fnbCheckoutShared';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbCheckoutSummary({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const resolve = useResolveLink();
  const { brandId: ctxBrandId } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const cart = useCart(brandId);
  const ship = useFnbShippingSelection(brandId);
  const items = itemsOf(component);
  const t = useFnbT();

  const lines = cart.items;
  const subtotal = cart.subtotalCents / 100;
  const shipping = ship.shippingCents / 100;
  const totalDue = subtotal + shipping;

  const title = getText(items, 'title') || t('cart.orderSummary');
  const emptyText = getText(items, 'empty_text') || t('cart.emptyDash');
  const emptyCta = getText(items, 'empty_cta') || t('cart.shopNow');
  const subtotalLabel = getText(items, 'subtotal_label') || t('cart.itemsSubtotal');
  const shippingLabel = getText(items, 'shipping_label') || t('cart.shipping');
  const totalLabel = getText(items, 'total_label') || t('checkout.totalDue');
  const badgeSsl = getText(items, 'badge_ssl') || t('checkout.badgeSsl');
  const badgePci = getText(items, 'badge_pci') || 'PCI-DSS';
  const badgeRefund = getText(items, 'badge_refund') || t('checkout.badgeRefund');

  return (
    <aside className="h-fit w-full self-start overflow-hidden rounded-2xl bg-card shadow-md lg:sticky lg:top-28">
      <div className="flex min-h-8 items-center px-6 pt-6">
        <h2 className="font-headline text-lg font-bold leading-none text-foreground">{title}</h2>
      </div>
      <div className="mt-4">
        {lines.length === 0
          ? <p className="px-6 py-8 text-center text-sm text-muted-foreground">{emptyText} <a href={resolve('/store')} className="font-bold text-primary">{emptyCta}</a></p>
          : lines.map((l) => (
            <div key={cartLineKey(l.variantId, l.bundleId)} className="flex items-center gap-4 border-b border-border px-6 py-4 last:border-0">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">{l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}<span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-foreground text-[0.7rem] font-bold text-background">{l.quantity}</span></div>
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-foreground">{l.title}</div>{l.variantTitle && l.variantTitle !== 'มาตรฐาน' && <div className="mt-0.5 text-xs text-muted-foreground">{l.variantTitle}</div>}</div>
              <div className="shrink-0 pl-2 text-sm font-bold text-foreground">{baht((l.priceCents * l.quantity) / 100)}</div>
            </div>
          ))}
      </div>
      <div className="bg-muted px-6 py-5">
        <div className="flex justify-between py-1.5 text-sm text-muted-foreground"><span>{subtotalLabel}</span><span>{baht(subtotal)}</span></div>
        <div className="flex justify-between py-1.5 text-sm text-muted-foreground"><span>{shippingLabel}</span><span className="font-bold text-primary">{ship.loading ? t('checkout.loadingShipping') : ship.options.length === 0 ? t('cart.calculatedNext') : (shipping > 0 ? baht(shipping) : t('cart.free'))}</span></div>
        <div className="mt-3 flex items-center justify-between border-t border-border pt-4 text-xl font-extrabold text-foreground"><span>{totalLabel}</span><span>{baht(totalDue)}</span></div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 shrink-0" /> {badgeSsl}</span>
          <span>{badgePci}</span>
          <span>{badgeRefund}</span>
        </div>
      </div>
    </aside>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-checkout-summary',
  name: 'Order summary',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'Checkout order summary: cart lines + subtotal / shipping / total + trust badges. Read-only (the place-order button lives in the payment atom).',
  tags: ['checkout', 'summary', 'gen-y-food'],
  fields: [
    { name: 'title', kind: 'text', label: 'Summary title', translatable: true, default: 'สรุปคำสั่งซื้อ' },
    { name: 'empty_text', kind: 'text', label: 'Empty-cart text', translatable: true, default: 'ตะกร้าว่าง —' },
    { name: 'empty_cta', kind: 'text', label: 'Empty-cart link', translatable: true, default: 'เลือกซื้อสินค้า' },
    { name: 'subtotal_label', kind: 'text', label: 'Subtotal label', translatable: true, default: 'ยอดสินค้า' },
    { name: 'shipping_label', kind: 'text', label: 'Shipping label', translatable: true, default: 'ค่าจัดส่ง' },
    { name: 'total_label', kind: 'text', label: 'Total label', translatable: true, default: 'ยอดชำระ' },
    { name: 'badge_ssl', kind: 'text', label: 'Trust badge · SSL', translatable: true, default: 'เข้ารหัส SSL' },
    { name: 'badge_pci', kind: 'text', label: 'Trust badge · PCI', translatable: true, default: 'PCI-DSS' },
    { name: 'badge_refund', kind: 'text', label: 'Trust badge · refund', translatable: true, default: 'คืนเงินได้' },
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-checkout-summary', component: BlockFnbCheckoutSummary, schema };
export default descriptor;
