// Shared checkout form store for the DECOMPOSED gen-y-food checkout.
//
// When the checkout monolith is split into independent `block-fnb-checkout-*`
// atoms (contact, address, delivery, payment, summary) they no longer share a
// common React parent that owns the form + payment-method + submit state — yet
// the address the shopper types in the ADDRESS atom must reach the PAYMENT
// atom's `storefront-checkout` call, and the payment method chosen in PAYMENT
// gates its own KBank widgets. So the coupled state lives here, in a
// module-level store, subscribed via `useSyncExternalStore`.
//
// Checkout is one-at-a-time (a single cart is checked out), so — unlike the PDP
// store which keys by product — this store keys by brandId, defaulting to the
// single '__fnb_checkout__' bucket when no brand is resolved. Each field atom
// owns its own fields (there is exactly one writer per field), so there is no
// contention; the no-op guard still breaks any effect→write→effect loop.
import { useCallback, useMemo, useSyncExternalStore } from 'react';

export interface FnbCheckoutForm {
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  address: string;
  province: string;
  postal: string;
}

export type FnbPayMethod = 'promptpay' | 'card';

export interface FnbCheckoutState {
  form: FnbCheckoutForm;
  /** Selected storefront shipping_option id (empty until options load). */
  shippingOptionId: string;
  /** Selected payment method (admin-pay gateway only). */
  pay: FnbPayMethod;
  /** In-flight order submit — disables the place-order button across atoms. */
  submitting: boolean;
  /** User-facing error surfaced under the payment step. */
  error: string | null;
}

// province default is filled by the address atom from its (editable) list; a
// blank seed keeps the store dumb about the province vocabulary.
const DEFAULT_STATE: FnbCheckoutState = {
  form: { email: '', phone: '', first_name: '', last_name: '', address: '', province: '', postal: '' },
  shippingOptionId: '',
  pay: 'promptpay',
  submitting: false,
  error: null,
};

interface Entry {
  state: FnbCheckoutState;
  listeners: Set<() => void>;
}

const registry = new Map<string, Entry>();

function entryFor(key: string): Entry {
  let e = registry.get(key);
  if (!e) {
    e = { state: DEFAULT_STATE, listeners: new Set() };
    registry.set(key, e);
  }
  return e;
}

function commit(key: string, next: FnbCheckoutState): void {
  const e = entryFor(key);
  if (e.state === next) return;
  e.state = next;
  e.listeners.forEach((cb) => cb());
}

function setFormField<K extends keyof FnbCheckoutForm>(key: string, field: K, value: FnbCheckoutForm[K]): void {
  const e = entryFor(key);
  if (e.state.form[field] === value) return; // no-op guard breaks effect→write→effect loops
  commit(key, { ...e.state, form: { ...e.state.form, [field]: value } });
}

function setTop<K extends keyof FnbCheckoutState>(key: string, field: K, value: FnbCheckoutState[K]): void {
  const e = entryFor(key);
  if (e.state[field] === value) return; // no-op guard
  commit(key, { ...e.state, [field]: value });
}

export interface FnbCheckoutActions {
  setField: <K extends keyof FnbCheckoutForm>(field: K, value: FnbCheckoutForm[K]) => void;
  setShippingOptionId: (id: string) => void;
  setPay: (pay: FnbPayMethod) => void;
  setSubmitting: (submitting: boolean) => void;
  setError: (error: string | null) => void;
}

/** Subscribe to the shared checkout state for one brand. Every checkout atom
 *  calls this with the same brandId and stays in sync. Returns the live state +
 *  stable action callbacks. */
export function useFnbCheckoutStore(brandId: string | null): readonly [FnbCheckoutState, FnbCheckoutActions] {
  const key = brandId || '__fnb_checkout__';
  const subscribe = useCallback(
    (cb: () => void) => {
      const e = entryFor(key);
      e.listeners.add(cb);
      return () => {
        e.listeners.delete(cb);
      };
    },
    [key],
  );
  const getSnapshot = useCallback(() => entryFor(key).state, [key]);
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const actions = useMemo<FnbCheckoutActions>(
    () => ({
      setField: (field, value) => setFormField(key, field, value),
      setShippingOptionId: (id) => setTop(key, 'shippingOptionId', id),
      setPay: (pay) => setTop(key, 'pay', pay),
      setSubmitting: (submitting) => setTop(key, 'submitting', submitting),
      setError: (error) => setTop(key, 'error', error),
    }),
    [key],
  );
  return [state, actions] as const;
}
