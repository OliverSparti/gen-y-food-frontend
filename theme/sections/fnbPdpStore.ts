// Shared per-product selection store for the DECOMPOSED gen-y-food PDP.
//
// When the PDP is split into independent `block-fnb-pdp-*` atoms (gallery, price,
// variant & cart, accordions, …) they no longer share a common React parent that
// owns the variant / image / accordion state — yet picking a variant in the
// variant atom must still drive the price atom, and the cart thumbnail is whatever
// the gallery is showing. So the coupled state lives here, in a module-level store
// keyed by the resolved product identifier, subscribed via `useSyncExternalStore`.
// Navigating to a new product = a new key = a fresh default (no cross-product
// bleed). qty stays LOCAL to the variant atom (nothing else needs it).
import { useCallback, useMemo, useSyncExternalStore } from 'react';

export interface FnbPdpSelectionState {
  /** Index of the USER-selected variant in the live `variants[]` list, or -1 when
   *  the customer hasn't tapped a pill yet (the read-side derives the default
   *  from the variants purely, so the price never flashes `variants[0]` first). */
  selectedVariantIx: number;
  /** Active gallery image index (the variant atom reads it for the cart thumbnail). */
  activeImg: number;
  /** Currently-open PDP accordion index (-1 = all closed). */
  openAccordion: number;
}

const DEFAULT_STATE: FnbPdpSelectionState = {
  selectedVariantIx: -1,
  activeImg: 0,
  openAccordion: 0,
};

interface Entry {
  state: FnbPdpSelectionState;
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

function commit(key: string, next: FnbPdpSelectionState): void {
  const e = entryFor(key);
  if (e.state === next) return;
  e.state = next;
  e.listeners.forEach((cb) => cb());
}

function setField<K extends keyof FnbPdpSelectionState>(key: string, field: K, value: FnbPdpSelectionState[K]): void {
  const e = entryFor(key);
  if (e.state[field] === value) return; // no-op guard breaks effect→write→effect loops
  commit(key, { ...e.state, [field]: value });
}

export interface FnbPdpSelectionActions {
  setSelectedVariantIx: (ix: number) => void;
  setActiveImg: (index: number) => void;
  setOpenAccordion: (index: number) => void;
}

/** Subscribe to the selection state for one product identifier. Returns the live
 *  state + stable action callbacks. Multiple atoms can call this for the same
 *  identifier and stay in sync. */
export function useFnbPdpStore(identifier: string | null): readonly [FnbPdpSelectionState, FnbPdpSelectionActions] {
  const key = identifier || '__fnb_pdp_none__';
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
  const actions = useMemo<FnbPdpSelectionActions>(
    () => ({
      setSelectedVariantIx: (ix) => setField(key, 'selectedVariantIx', ix),
      setActiveImg: (index) => setField(key, 'activeImg', index),
      setOpenAccordion: (index) => setField(key, 'openAccordion', index),
    }),
    [key],
  );
  return [state, actions] as const;
}
