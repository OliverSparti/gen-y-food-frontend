// Shared primitives for the decomposed gen-y-food checkout atoms.
//
// Field / Step / OptionCard are the visual contract for contact, address,
// delivery, payment and summary. Spacing is owned here so the composition
// tree (stackGap none) and the monolith fallback stay in lockstep.
import { useEffect } from 'react';
import { Check, Loader2 } from 'lucide-react';
import type React from 'react';

import {
  appliedShippingCents,
  filterStorefrontShipping,
  useStorefrontShipping,
  type StorefrontShippingOption,
} from '@sparti/site-engine/features/cms/themes/shared/useStorefrontShipping';
import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { useFnbCheckoutStore } from './fnbCheckoutStore';
import { useFnbT } from '../lib/i18n';

export { isCheckoutPhoneFilled } from '../lib/checkoutPhone';

export const FREE_SHIP = 1000;
export const baht = (n: number) => '฿' + n.toLocaleString('en-US');
export const ctaCls =
  'inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0';

/** Shared input chrome — Field + ProvinceSearchSelect must stay pixel-matched. */
export const fnbFieldInputClass =
  'w-full min-w-0 rounded-xl bg-card px-4 py-3.5 text-[0.98rem] leading-normal text-foreground shadow-[inset_0_0_0_1.5px] shadow-border outline-none ring-0 transition-shadow focus:shadow-[inset_0_0_0_2px] focus:shadow-primary';

/** Two-up row for name / province+postal — 20px gutter so fields never look merged. */
export const fnbFieldRowClass = 'grid w-full min-w-0 grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2';

export function Field({ label, hint, required, ...rest }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-semibold leading-snug text-foreground">
        {label}
        {required ? <span className="text-destructive" aria-hidden="true"> *</span> : null}
        {hint && <span className="font-normal text-muted-foreground"> {hint}</span>}
      </span>
      <input {...rest} required={required} aria-required={required || undefined} className={fnbFieldInputClass} />
    </label>
  );
}

export function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8 w-full">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-foreground text-sm font-extrabold text-background">{n}</span>
        <h2 className="font-headline text-lg font-bold leading-none text-foreground">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export function OptionCard({ active, onClick, title, desc, right }: { active?: boolean; onClick?: () => void; title: string; desc: string; right?: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-2xl bg-card px-5 py-4 text-left transition-shadow active:scale-[0.995] motion-reduce:transition-none ${active ? 'shadow-[inset_0_0_0_2px] shadow-primary' : 'shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-[inset_0_0_0_1.5px] hover:shadow-primary'}`}>
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${active ? 'bg-primary' : 'ring-2 ring-border'}`}>{active && <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} />}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-foreground">{title}</span>
        {desc ? <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{desc}</span> : null}
      </span>
      {right ? <span className="ml-1 shrink-0 text-right">{right}</span> : null}
    </button>
  );
}

export function fnbShippingDisplayName(
  name: string | null | undefined,
  t: (key: string) => string,
): string {
  const n = (name ?? '').toLowerCase();
  if (n.includes('bangkok') || (name ?? '').includes('กรุงเทพ')) return t('checkout.zoneGreaterBangkok');
  if (n.includes('upcountry') || (name ?? '').includes('ต่างจังหวัด')) return t('checkout.zoneUpcountry');
  if (
    n.includes('outside')
    || n.includes('listed')
    || (name ?? '').includes('พื้นที่อื่น')
  ) {
    return t('checkout.zoneOther');
  }
  return name || t('checkout.shippingMethod');
}

export function useFnbShippingSelection(brandId: string | null) {
  const [state, actions] = useFnbCheckoutStore(brandId);
  const { options: allOptions, loading, freeShippingThresholdCents } = useStorefrontShipping(brandId);
  const cart = useCart(brandId);
  const options = filterStorefrontShipping(allOptions, {
    countryCode: 'TH',
    province: state.form.province,
    city: state.form.province,
  }, cart.subtotalCents);
  const winner = options[0] ?? null;

  useEffect(() => {
    if (!winner) return;
    if (state.shippingOptionId !== winner.id) actions.setShippingOptionId(winner.id);
  }, [actions, winner, state.shippingOptionId]);

  const selected: StorefrontShippingOption | null =
    options.find((o) => o.id === state.shippingOptionId) ?? winner;
  const shippingCents = appliedShippingCents(selected, cart.subtotalCents);
  return {
    options,
    loading,
    selected,
    shippingCents,
    subtotalCents: cart.subtotalCents,
    shippingOptionId: selected?.id ?? '',
    freeShippingThresholdCents,
  };
}

export function FnbShippingMethodStep({
  brandId,
  n,
  title,
}: {
  brandId: string | null;
  n: number;
  title?: string;
}) {
  const t = useFnbT();
  const [state] = useFnbCheckoutStore(brandId);
  const { loading, selected, subtotalCents } = useFnbShippingSelection(brandId);
  const stepTitle = title || t('checkout.shippingMethod');
  const hasProvince = Boolean(state.form.province?.trim());
  const fee = appliedShippingCents(selected, subtotalCents);
  const label = fnbShippingDisplayName(selected?.name, t);
  const desc = selected?.freeShippingMinCents != null && selected.freeShippingMinCents > 0
    ? `${t('cart.getFreeShip')} ${baht(selected.freeShippingMinCents / 100)}`
    : '';

  return (
    <Step n={n} title={stepTitle}>
      {loading ? (
        <div className="inline-flex items-center gap-2 rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t('checkout.loadingShipping')}
        </div>
      ) : !hasProvince ? (
        <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">{t('checkout.needProvinceForShip')}</p>
      ) : !selected ? (
        <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">{t('checkout.noShippingOptions')}</p>
      ) : (
        <div className="flex w-full items-center gap-4 rounded-2xl bg-card px-5 py-4 shadow-[inset_0_0_0_1.5px] shadow-border">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-foreground">{label}</span>
            {desc ? <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{desc}</span> : null}
          </span>
          <span className="shrink-0 font-bold text-primary">{fee > 0 ? baht(fee / 100) : t('cart.free')}</span>
        </div>
      )}
    </Step>
  );
}
