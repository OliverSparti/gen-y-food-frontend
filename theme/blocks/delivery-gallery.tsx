// block-fnb-delivery-gallery — the FnB delivery-SCHEDULE showcase.
//
// The dedicated /delivery page body. Gen Y Food ships fresh ingredients on fixed
// weekly routes across ~20 Thai provinces, one poster graphic per route. This
// section is a SINGLE, map-led view (no fussy weekday tab rail): an interactive
// Thailand map plots every route by its origin province, and one unified gallery
// shows all route posters — Bangkok & Metro first, then upcountry — each with a
// day badge. Click a card → the map flies to its pin; click a poster → full-screen
// lightbox (the posters are dense; district lists must be readable at full size).
// Coordinates are derived from each route title (province → centroid) so the map
// stays correct through CMS edits with no extra data. Token-driven chrome so the
// vivid posters carry the colour; Emil motion on hover / focus / lightbox;
// gen-y-food scoped (never the sparti-builder drawer).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, X, ChevronLeft, ChevronRight, CalendarDays, Navigation } from 'lucide-react';
import type { ComponentSchema, SchemaItem } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import { getText, getArray, getEntryField, getEntryImageSrc, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useFnbT, isFnbEnglish } from '../lib/i18n';
import { type FnbBlockDescriptor, arr, img, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

interface Poster {
  image: string;
  title: string;
  day: string;
  group: string;
  dayKey: string;
  lat: number | null;
  lng: number | null;
  province: string;
}

const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const DAY_META: Record<string, { label: string; en: string; short: string }> = {
  mon: { label: 'จันทร์', en: 'Monday', short: 'จ' },
  tue: { label: 'อังคาร', en: 'Tuesday', short: 'อ' },
  wed: { label: 'พุธ', en: 'Wednesday', short: 'พ' },
  thu: { label: 'พฤหัสบดี', en: 'Thursday', short: 'พฤ' },
  fri: { label: 'ศุกร์', en: 'Friday', short: 'ศ' },
  sat: { label: 'เสาร์', en: 'Saturday', short: 'ส' },
};

const dayLabel = (key: string, en: boolean) => (en ? DAY_META[key]?.en : DAY_META[key]?.label) ?? key;

// Weekday tokens → dayKey. Thai AND English (the `day` field is translatable, so
// on /en it renders "Monday–Saturday"); tokens are lowercased before matching so
// the day filter works in both languages. Longest Thai names first.
const DAY_TOKENS: Array<[string, string]> = [
  ['พฤหัสบดี', 'thu'], ['จันทร์', 'mon'], ['อังคาร', 'tue'],
  ['พุธ', 'wed'], ['ศุกร์', 'fri'], ['เสาร์', 'sat'],
  ['thursday', 'thu'], ['monday', 'mon'], ['tuesday', 'tue'],
  ['wednesday', 'wed'], ['friday', 'fri'], ['saturday', 'sat'],
];

// Every weekday a route delivers on, read from its `day` label. Handles a range
// ("จันทร์–เสาร์" → Mon…Sat), a pair ("อังคาร · เสาร์"), or a single day; falls
// back to the stored dayKey. Lets one day tab surface every matching route.
function daysOf(day: string, dayKey: string): Set<string> {
  const s = (day || '').toLowerCase();
  const out = new Set<string>();
  const found: Array<{ pos: number; key: string }> = [];
  for (const [tok, key] of DAY_TOKENS) {
    const pos = s.indexOf(tok);
    if (pos !== -1) found.push({ pos, key });
  }
  // A dash between two weekday tokens = a range (จันทร์–เสาร์ / Monday–Saturday);
  // any other separator (·, &, ,) lists each day on its own.
  if (/[–—-]/.test(s) && found.length >= 2) {
    found.sort((x, y) => x.pos - y.pos);
    const a = DAY_ORDER.indexOf(found[0].key as (typeof DAY_ORDER)[number]);
    const b = DAY_ORDER.indexOf(found[found.length - 1].key as (typeof DAY_ORDER)[number]);
    if (a !== -1 && b !== -1) { for (let k = Math.min(a, b); k <= Math.max(a, b); k++) out.add(DAY_ORDER[k]); return out; }
  }
  for (const f of found) out.add(f.key);
  if (!out.size && dayKey) out.add(dayKey);
  return out;
}

// Thailand map defaults — bounds cover the served provinces (lat ~11.8–17.0).
const TH_CENTER: [number, number] = [14.1, 100.9];
const TH_ZOOM = 6;
const ROUTE_ZOOM = 9;

// Province / key-district → centroid. Ordered longest-first so a specific name
// wins over a substring (ประจวบคีรีขันธ์ before ประจวบ). The pin sits on the
// FIRST province mentioned in a route title — its origin/anchor.
const PROVINCES: Array<{ match: string; label: string; lat: number; lng: number }> = [
  { match: 'ประจวบคีรีขันธ์', label: 'ประจวบคีรีขันธ์', lat: 11.8126, lng: 99.7957 },
  { match: 'ประจวบ', label: 'ประจวบคีรีขันธ์', lat: 11.8126, lng: 99.7957 },
  { match: 'พระนครศรีอยุธยา', label: 'พระนครศรีอยุธยา', lat: 14.3532, lng: 100.5689 },
  { match: 'อยุธยา', label: 'พระนครศรีอยุธยา', lat: 14.3532, lng: 100.5689 },
  { match: 'สมุทรสงคราม', label: 'สมุทรสงคราม', lat: 13.4098, lng: 100.0022 },
  { match: 'สมุทรสาคร', label: 'สมุทรสาคร', lat: 13.5475, lng: 100.2745 },
  { match: 'สมุทรปราการ', label: 'สมุทรปราการ', lat: 13.5990, lng: 100.5998 },
  { match: 'นครราชสีมา', label: 'นครราชสีมา', lat: 14.9799, lng: 102.0977 },
  { match: 'โคราช', label: 'นครราชสีมา', lat: 14.9799, lng: 102.0977 },
  { match: 'นครสวรรค์', label: 'นครสวรรค์', lat: 15.7047, lng: 100.1372 },
  { match: 'นครปฐม', label: 'นครปฐม', lat: 13.8199, lng: 100.0621 },
  { match: 'นครนายก', label: 'นครนายก', lat: 14.2069, lng: 101.2130 },
  { match: 'กำแพงเพชร', label: 'กำแพงเพชร', lat: 16.4828, lng: 99.5220 },
  { match: 'เพชรบูรณ์', label: 'เพชรบูรณ์', lat: 16.4190, lng: 101.1591 },
  { match: 'เพชรบุรี', label: 'เพชรบุรี', lat: 13.1119, lng: 99.9399 },
  { match: 'กาญจนบุรี', label: 'กาญจนบุรี', lat: 14.0227, lng: 99.5328 },
  { match: 'ราชบุรี', label: 'ราชบุรี', lat: 13.5283, lng: 99.8134 },
  { match: 'สุพรรณบุรี', label: 'สุพรรณบุรี', lat: 14.4745, lng: 100.1177 },
  { match: 'ชัยนาท', label: 'ชัยนาท', lat: 15.1852, lng: 100.1250 },
  { match: 'สิงห์บุรี', label: 'สิงห์บุรี', lat: 14.8907, lng: 100.3969 },
  { match: 'อ่างทอง', label: 'อ่างทอง', lat: 14.5896, lng: 100.4550 },
  { match: 'ลพบุรี', label: 'ลพบุรี', lat: 14.7995, lng: 100.6534 },
  { match: 'สระบุรี', label: 'สระบุรี', lat: 14.5289, lng: 100.9108 },
  { match: 'สระแก้ว', label: 'สระแก้ว', lat: 13.8240, lng: 102.0645 },
  { match: 'ฉะเชิงเทรา', label: 'ฉะเชิงเทรา', lat: 13.6904, lng: 101.0779 },
  { match: 'ปราจีนบุรี', label: 'ปราจีนบุรี', lat: 14.0509, lng: 101.3660 },
  { match: 'ชลบุรี', label: 'ชลบุรี', lat: 13.3611, lng: 100.9847 },
  { match: 'พัทยา', label: 'พัทยา (ชลบุรี)', lat: 12.9236, lng: 100.8825 },
  { match: 'ระยอง', label: 'ระยอง', lat: 12.6833, lng: 101.2372 },
  { match: 'จันทบุรี', label: 'จันทบุรี', lat: 12.6113, lng: 102.1035 },
  { match: 'ตราด', label: 'ตราด', lat: 12.2436, lng: 102.5150 },
  { match: 'พิษณุโลก', label: 'พิษณุโลก', lat: 16.8211, lng: 100.2659 },
  { match: 'พิจิตร', label: 'พิจิตร', lat: 16.4429, lng: 100.3487 },
  { match: 'สุโขทัย', label: 'สุโขทัย', lat: 17.0061, lng: 99.8265 },
  { match: 'อุทัยธานี', label: 'อุทัยธานี', lat: 15.3835, lng: 100.0246 },
  { match: 'ตาก', label: 'ตาก', lat: 16.8840, lng: 99.1258 },
  { match: 'บางบัวทอง', label: 'นนทบุรี', lat: 13.9099, lng: 100.4256 },
  { match: 'นนทบุรี', label: 'นนทบุรี', lat: 13.8591, lng: 100.5217 },
  { match: 'ปทุมธานี', label: 'ปทุมธานี', lat: 14.0208, lng: 100.5250 },
  { match: 'กรุงเทพ', label: 'กรุงเทพฯ', lat: 13.7563, lng: 100.5018 },
];

const BANGKOK: [number, number] = [13.7563, 100.5018];

function resolveProvince(title: string): { label: string; lat: number; lng: number } | null {
  let best: { label: string; lat: number; lng: number } | null = null;
  let bestPos = Infinity;
  for (const p of PROVINCES) {
    const pos = title.indexOf(p.match);
    if (pos !== -1 && pos < bestPos) {
      bestPos = pos;
      best = { label: p.label, lat: p.lat, lng: p.lng };
    }
  }
  return best;
}

// Nudge pins that resolve to the same centroid (multiple routes per province)
// so every route stays individually clickable on the map.
function dejitter(posters: Poster[]): Poster[] {
  const seen = new Map<string, number>();
  return posters.map((p) => {
    if (p.lat == null || p.lng == null) return p;
    const key = `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`;
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    if (n === 0) return p;
    const angle = (n * 137.5 * Math.PI) / 180; // golden-angle spiral
    const r = 0.055 * Math.ceil(n / 2);
    return { ...p, lat: p.lat + r * Math.sin(angle), lng: p.lng + r * Math.cos(angle) };
  });
}

function readPosters(items: SchemaItem[], en: boolean): Poster[] {
  let bangkokFallback = 0;
  const raw = getArray(items, 'posters')
    .map((e) => {
      const title = getEntryField(e, 'title') || '';
      const group = (getEntryField(e, 'group') || 'upcountry').toLowerCase();
      const hit = title ? resolveProvince(title) : null;
      let lat: number | null = null;
      let lng: number | null = null;
      let province = hit?.label || '';
      if (hit) {
        lat = hit.lat;
        lng = hit.lng;
      } else if (group === 'bangkok' && title) {
        // Metro route with only district names — ring it around Bangkok.
        const a = (bangkokFallback++ * 137.5 * Math.PI) / 180;
        lat = BANGKOK[0] + 0.12 * Math.sin(a);
        lng = BANGKOK[1] + 0.12 * Math.cos(a);
        province = en ? 'Bangkok & Metro' : 'กรุงเทพฯ และปริมณฑล';
      }
      return {
        image: getEntryImageSrc(e, ['image', 'src']),
        title,
        day: getEntryField(e, 'day'),
        group,
        dayKey: (getEntryField(e, 'dayKey') || '').toLowerCase(),
        lat,
        lng,
        province,
      } as Poster;
    })
    .filter((p) => p.image);
  return dejitter(raw);
}

/* ─────────────────────────── Poster card ─────────────────────────────────── */

function PosterCard({
  poster,
  featured,
  selected,
  onOpen,
  onFocusMap,
  cardRef,
}: {
  poster: Poster;
  featured?: boolean;
  selected?: boolean;
  onOpen: () => void;
  onFocusMap?: () => void;
  cardRef?: (el: HTMLElement | null) => void;
}) {
  const t = useFnbT();
  const mappable = poster.lat != null && poster.lng != null;
  return (
    <figure
      ref={cardRef}
      className={`group flex flex-col overflow-hidden rounded-2xl bg-card ring-1 transition-all duration-300 ease-out ${
        selected
          ? 'ring-2 ring-primary shadow-xl'
          : 'ring-border/60 shadow-sm hover:-translate-y-1 hover:shadow-xl hover:ring-primary/40'
      } motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${t('delivery.viewFull')}: ${poster.title || poster.day}`}
        className="relative block w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <img
          src={poster.image}
          alt={poster.title ? `${t('delivery.round')} ${poster.title} (${poster.day})` : `${t('delivery.round')} ${poster.day}`}
          loading="lazy"
          decoding="async"
          className="aspect-square w-full bg-muted object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {poster.day && (
          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-foreground/85 px-3 py-1 text-xs font-bold text-background backdrop-blur-sm">
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.5} />
            {poster.day}
          </span>
        )}
        {featured && (
          <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-sm">
            {t('delivery.overview')}
          </span>
        )}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
        />
      </button>
      {(poster.title || mappable) && (
        <figcaption className="flex items-start justify-between gap-2 px-4 py-3">
          <span className="flex items-start gap-1.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.4} />
            <span className="text-sm font-semibold leading-snug text-foreground">
              {poster.title || poster.province}
            </span>
          </span>
          {mappable && onFocusMap && (
            <button
              type="button"
              onClick={onFocusMap}
              aria-label={`${t('delivery.viewOnMap')}: ${poster.province || poster.title}`}
              className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95"
            >
              <Navigation className="h-3.5 w-3.5" strokeWidth={2.5} />
              {t('delivery.mapLink')}
            </button>
          )}
        </figcaption>
      )}
    </figure>
  );
}

/* ─────────────────────────── Lightbox ────────────────────────────────────── */

function Lightbox({
  posters,
  index,
  onClose,
  onNav,
}: {
  posters: Poster[];
  index: number;
  onClose: () => void;
  onNav: (dir: 1 | -1) => void;
}) {
  const t = useFnbT();
  const closeRef = useRef<HTMLButtonElement>(null);
  const poster = posters[index];

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') onNav(1);
      else if (e.key === 'ArrowLeft') onNav(-1);
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onNav]);

  if (!poster) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={poster.title || poster.day || t('delivery.round')}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-foreground/85 p-4 backdrop-blur-md sb-dg-fade"
    >
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t('delivery.close')}
          className="grid h-11 w-11 place-items-center rounded-full bg-background/95 text-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {posters.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onNav(-1); }}
            aria-label={t('delivery.prev')}
            className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:left-6 motion-reduce:transition-none"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onNav(1); }}
            aria-label={t('delivery.next')}
            className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:right-6 motion-reduce:transition-none"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <figure onClick={(e) => e.stopPropagation()} className="flex max-h-full flex-col items-center gap-3">
        <img
          key={poster.image}
          src={poster.image}
          alt={poster.title ? `${t('delivery.round')} ${poster.title} (${poster.day})` : `${t('delivery.round')} ${poster.day}`}
          className="sb-dg-pop max-h-[78vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
        />
        <figcaption className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-background">
          {poster.day && <span className="rounded-full bg-background/15 px-3 py-1 text-sm font-bold">{poster.day}</span>}
          {poster.title && <span className="text-sm font-semibold">{poster.title}</span>}
        </figcaption>
      </figure>
    </div>
  );
}

/* ─────────────────────── Interactive Leaflet map ─────────────────────────── */

const LEAFLET_CSS_HREF = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS_SRC   = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

let leafletLoadingPromise: Promise<void> | null = null;

function ensureLeafletLoaded(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if ((window as unknown as { L?: unknown }).L) return Promise.resolve();
  if (leafletLoadingPromise) return leafletLoadingPromise;

  leafletLoadingPromise = new Promise<void>((resolve, reject) => {
    if (!document.querySelector('link[data-leaflet]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET_CSS_HREF;
      link.dataset.leaflet = 'true';
      document.head.appendChild(link);
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-leaflet]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('leaflet load failed')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = LEAFLET_JS_SRC;
    script.async = true;
    script.dataset.leaflet = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('leaflet load failed'));
    document.body.appendChild(script);
  });
  return leafletLoadingPromise;
}

// Read the brand primary (HSL triplet, e.g. "18 86% 58%") from CSS at render so
// the pins match the live design system in both light and dark mode.
function brandPin(selected: boolean): { fill: string; ring: string } {
  let triplet = '18 86% 58%'; // Gen Y orange fallback
  if (typeof window !== 'undefined') {
    // Brand tokens live on a scoped `.cms-ds-*` wrapper, NOT :root — read
    // --primary from an element INSIDE the section (the map container inherits
    // it) so pins match the brand orange. Reading documentElement returns the
    // platform default (blue) and paints every pin the wrong colour.
    const scope = document.querySelector('.geny-leaflet-map') ?? document.documentElement;
    const v = getComputedStyle(scope).getPropertyValue('--primary').trim();
    if (v) triplet = v;
  }
  const parts = triplet.split(/\s+/);
  const h = parts[0] ?? '18';
  const s = parts[1] ?? '86%';
  const l = parts[2] ?? '58%';
  return {
    fill: selected ? `hsl(${h} ${s} 48%)` : `hsl(${h} ${s} ${l})`,
    ring: `hsl(${h} ${s} 38%)`,
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function buildPinIcon(L: any, selected: boolean) {
  const { fill, ring } = brandPin(selected);
  const size = selected ? 42 : 30;
  const html = `
    <div style="
      width:${size}px;height:${size}px;
      filter:drop-shadow(0 4px 6px hsl(var(--scrim) / 0.32));
      transition:transform .2s ease;
      ${selected ? 'transform:translateY(-2px);' : ''}
    ">
      <svg viewBox="0 0 24 32" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20c0-6.6-5.4-12-12-12z" fill="${fill}" stroke="${ring}" stroke-width="1.5"/>
        <circle cx="12" cy="12" r="6.4" fill="white"/>
        <g transform="translate(12 12)">
          <rect x="-4.6" y="0.2" width="9.2" height="3.3" rx="1.65" fill="${fill}"/>
          <ellipse cx="0" cy="-1.1" rx="4.7" ry="2.4" fill="${fill}"/>
          <path d="M-3.4 -1.6c1 -0.7 5.8 -0.7 6.8 0" stroke="white" stroke-width="0.7" fill="none" opacity="0.85"/>
        </g>
      </svg>
    </div>`;
  return L.divIcon({ html, className: 'geny-pin-icon', iconSize: [size, size], iconAnchor: [size / 2, size] });
}

function fitToPins(L: any, map: any, pins: Poster[]) {
  const pts = pins.filter((p) => p.lat != null && p.lng != null).map((p) => [p.lat, p.lng] as [number, number]);
  if (!pts.length) { map.flyTo(TH_CENTER, TH_ZOOM, { duration: 0.6 }); return; }
  if (pts.length === 1) { map.flyTo(pts[0], ROUTE_ZOOM, { duration: 0.6 }); return; }
  map.fitBounds(L.latLngBounds(pts), { padding: [44, 44], maxZoom: 9, animate: true });
}

function ThailandDeliveryMap({
  pins,
  selectedKey,
  onSelect,
}: {
  pins: Poster[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
}) {
  const t = useFnbT();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const onSelectRef = useRef(onSelect);
  const selectedKeyRef = useRef(selectedKey);
  const pinsRef = useRef(pins);
  const [mapReady, setMapReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  onSelectRef.current = onSelect;
  selectedKeyRef.current = selectedKey;
  pinsRef.current = pins;

  const signature = pins.map((p) => `${p.image}:${p.lat},${p.lng}`).join('|');

  const applySelection = useCallback((key: string | null) => {
    const L = (window as unknown as { L?: any }).L;
    const map = mapRef.current;
    if (!L || !map) return;
    Object.entries(markersRef.current).forEach(([k, marker]) => {
      const isSel = k === key;
      (marker as any).setIcon(buildPinIcon(L, isSel));
      (marker as any).setZIndexOffset(isSel ? 1000 : 0);
    });
    if (key) {
      const p = pinsRef.current.find((x) => x.image === key);
      if (p && p.lat != null && p.lng != null) map.flyTo([p.lat, p.lng], ROUTE_ZOOM, { duration: 0.9 });
    } else {
      fitToPins(L, map, pinsRef.current);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    ensureLeafletLoaded()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        const L = (window as any).L;
        if (!L || mapRef.current) return;
        const map = L.map(containerRef.current, {
          center: TH_CENTER,
          zoom: TH_ZOOM,
          scrollWheelZoom: false,
          zoomControl: true,
          attributionControl: true,
        });
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap',
          maxZoom: 19,
        }).addTo(map);
        mapRef.current = map;
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => map.invalidateSize());
          resizeObserver.observe(containerRef.current);
        }
        setTimeout(() => map.invalidateSize(), 100);
        setMapReady(true);
      })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
      markersRef.current = {};
    };
  }, []);

  // (Re)build markers when the pin set changes.
  useEffect(() => {
    const L = (window as unknown as { L?: any }).L;
    const map = mapRef.current;
    if (!L || !map) return;
    Object.values(markersRef.current).forEach((marker) => map.removeLayer(marker));
    markersRef.current = {};
    pinsRef.current.forEach((p) => {
      if (p.lat == null || p.lng == null) return;
      const marker = L.marker([p.lat, p.lng], {
        icon: buildPinIcon(L, p.image === selectedKeyRef.current),
        title: p.title || p.province,
      }).addTo(map);
      marker.bindTooltip(`${p.title || p.province}${p.day ? ` · ${p.day}` : ''}`, { direction: 'top', offset: [0, -26] });
      marker.on('click', () => onSelectRef.current(p.image));
      markersRef.current[p.image] = marker;
    });
    if (selectedKeyRef.current && markersRef.current[selectedKeyRef.current]) applySelection(selectedKeyRef.current);
    else fitToPins(L, map, pinsRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, mapReady, applySelection]);

  useEffect(() => { applySelection(selectedKey); }, [selectedKey, applySelection]);

  if (loadError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-base font-bold text-foreground">{t('delivery.mapFailTitle')}</p>
        <p className="text-sm text-muted-foreground">{t('delivery.mapFailBody')}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="geny-leaflet-map h-full w-full"
      style={{ background: 'hsl(var(--muted))' }}
      aria-label={t('delivery.mapAria')}
    />
  );
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ─────────────────────────── Section ─────────────────────────────────────── */

function ZoneHeading({ label, count, unit }: { label: string; count: number; unit: string }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <h2 className="font-headline text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">{label}</h2>
      <span className="h-px flex-1 bg-border" />
      <span className="whitespace-nowrap rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
        {count} {unit}
      </span>
    </div>
  );
}

function BlockFnbDeliveryGallery({ component }: Props) {
  const { langCode } = usePageContext();
  const en = isFnbEnglish(langCode);
  const t = useFnbT();
  const items = itemsOf(component);
  const posters = useMemo(() => readPosters(items, en), [items, en]);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [dayFilter, setDayFilter] = useState<string | null>(null); // null = ทั้งหมด (all)
  const mapWrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const eyebrow = getText(items, 'eyebrow');
  const title = getText(items, 'title');
  const body = getText(items, 'body');
  const note = getText(items, 'note');
  const bangkokLabel = getText(items, 'bangkok_label') || (en ? 'Bangkok & Metro' : 'กรุงเทพฯ และปริมณฑล');
  const upcountryLabel = getText(items, 'upcountry_label') || (en ? 'Upcountry' : 'ต่างจังหวัด');

  const bangkok = useMemo(() => posters.filter((p) => p.group === 'bangkok'), [posters]);
  const upcountry = useMemo(() => posters.filter((p) => p.group !== 'bangkok'), [posters]);
  const ordered = useMemo(() => [...bangkok, ...upcountry], [bangkok, upcountry]);
  const pins = useMemo(() => ordered.filter((p) => p.lat != null && p.lng != null), [ordered]);
  const provinceCount = useMemo(
    () => new Set(pins.map((p) => p.province).filter(Boolean)).size,
    [pins],
  );

  // Weekday tabs — every day that has ≥1 route, Mon→Sat, with a route count.
  const dayTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of ordered) for (const d of daysOf(p.day, p.dayKey)) counts.set(d, (counts.get(d) ?? 0) + 1);
    return DAY_ORDER.filter((d) => counts.has(d)).map((d) => ({ key: d, count: counts.get(d) ?? 0 }));
  }, [ordered]);

  const matchesDay = useCallback(
    (p: Poster) => dayFilter == null || daysOf(p.day, p.dayKey).has(dayFilter),
    [dayFilter],
  );
  const visibleBangkok = useMemo(() => bangkok.filter(matchesDay), [bangkok, matchesDay]);
  const visibleUpcountry = useMemo(() => upcountry.filter(matchesDay), [upcountry, matchesDay]);
  const visiblePins = useMemo(() => pins.filter(matchesDay), [pins, matchesDay]);

  const indexOf = useCallback((p: Poster) => ordered.indexOf(p), [ordered]);
  const nav = useCallback(
    (dir: 1 | -1) => setLightbox((i) => (i == null ? i : (i + dir + ordered.length) % ordered.length)),
    [ordered.length],
  );

  // Card → map: select the pin, scroll the map into view (sticky header safe).
  const focusOnMap = useCallback((key: string) => {
    setSelected(key);
    const el = mapWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = window.scrollY + rect.top - 88;
    window.scrollTo({ top, behavior: 'smooth' });
  }, []);

  // Map pin → filter + card: switch the day tab to the route's day, select it,
  // then scroll its card into view (the "click a location → filter" flow).
  const focusOnCard = useCallback((key: string) => {
    setSelected(key);
    const p = ordered.find((x) => x.image === key);
    if (p) setDayFilter(p.dayKey || Array.from(daysOf(p.day, p.dayKey))[0] || null);
    requestAnimationFrame(() => {
      const el = cardRefs.current[key];
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [ordered]);

  const showAll = useCallback(() => { setSelected(null); setDayFilter(null); }, []);

  const pillCls = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95 ${
      active
        ? 'bg-primary text-primary-foreground shadow-sm'
        : 'bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary'
    }`;

  if (!posters.length) return null;

  return (
    <section className="mx-auto max-w-[1240px] px-4 py-12 md:px-8 md:py-16">
      <style>{`
        @keyframes sbDgFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes sbDgPop { from { opacity: 0; transform: scale(0.96) } to { opacity: 1; transform: scale(1) } }
        .sb-dg-fade { animation: sbDgFade 0.18s ease-out both }
        .sb-dg-pop { animation: sbDgPop 0.22s cubic-bezier(0.22,1,0.36,1) both }
        .geny-leaflet-map { z-index: 0 }
        .geny-leaflet-map .leaflet-control-zoom a { border-radius: 10px }
        @media (prefers-reduced-motion: reduce) { .sb-dg-fade, .sb-dg-pop { animation: none } }
      `}</style>

      {/* Header */}
      <div className="mx-auto max-w-2xl text-center">
        {eyebrow && (
          <span data-edit-field="eyebrow" className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </span>
        )}
        {title && (
          <h1 data-edit-field="title" className="mt-4 text-balance font-headline text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            {title}
          </h1>
        )}
        {body && (
          <p data-edit-field="body" className="mx-auto mt-4 max-w-[60ch] text-pretty text-base leading-relaxed text-muted-foreground">
            {body}
          </p>
        )}
      </div>

      {/* Thailand coverage map — the primary navigator */}
      {pins.length > 0 && (
        <div className="mt-10 md:mt-12">
          <div
            ref={mapWrapRef}
            className="relative h-[380px] overflow-hidden rounded-3xl ring-1 ring-border shadow-[0_12px_40px_-12px_hsl(var(--primary)/0.28)] sm:h-[440px] md:h-[520px]"
          >
            <ThailandDeliveryMap pins={visiblePins} selectedKey={selected} onSelect={focusOnCard} />
            {(selected || dayFilter) && (
              <button
                type="button"
                onClick={showAll}
                className="absolute left-4 top-4 z-[1000] inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-xs font-bold text-primary shadow-lg ring-1 ring-primary/25 transition-transform hover:scale-105 active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
                {t('delivery.showAllRoutes')}
              </button>
            )}
          </div>
          <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm font-bold text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary" strokeWidth={2.5} />
            {en
              ? `Delivering ${ordered.length} routes across ${provinceCount}+ provinces in Thailand`
              : `จัดส่ง ${ordered.length} เส้นทาง ครอบคลุม ${provinceCount}+ จังหวัดทั่วไทย`}
          </p>
        </div>
      )}

      {/* Weekday filter tabs — "ทั้งหมด" shows every route; a day filters the
          gallery AND the map pins. Clicking a map pin also switches the tab. */}
      {dayTabs.length > 1 && (
        <div
          className="sticky top-2 z-20 mx-auto mt-8 flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-border bg-background/85 p-1.5 shadow-sm backdrop-blur-md md:mt-10"
          role="tablist"
          aria-label={t('delivery.filterAria')}
        >
          <button type="button" role="tab" aria-selected={dayFilter == null} onClick={showAll} className={pillCls(dayFilter == null)}>
            {t('delivery.all')}
          </button>
          {dayTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={dayFilter === tab.key}
              onClick={() => { setSelected(null); setDayFilter(tab.key); }}
              className={pillCls(dayFilter === tab.key)}
            >
              <CalendarDays className="h-4 w-4" strokeWidth={2.4} />
              {dayLabel(tab.key, en)}
              <span className={dayFilter === tab.key ? 'opacity-80' : 'opacity-60'}>{tab.count}</span>
            </button>
          ))}
        </div>
      )}

      {/* Bangkok & Metro */}
      {visibleBangkok.length > 0 && (
        <div className="mt-12 md:mt-16">
          <ZoneHeading label={bangkokLabel} count={visibleBangkok.length} unit={t('delivery.rounds')} />
          <div data-edit-field="posters" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleBangkok.map((p) => (
              <PosterCard
                key={p.image}
                poster={p}
                featured={!p.title}
                selected={selected === p.image}
                onOpen={() => setLightbox(indexOf(p))}
                onFocusMap={p.lat != null ? () => focusOnMap(p.image) : undefined}
                cardRef={(el) => { cardRefs.current[p.image] = el; }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Upcountry */}
      {visibleUpcountry.length > 0 && (
        <div className="mt-14 md:mt-20">
          <ZoneHeading label={upcountryLabel} count={visibleUpcountry.length} unit={t('delivery.routes')} />
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {visibleUpcountry.map((p) => (
              <PosterCard
                key={p.image}
                poster={p}
                selected={selected === p.image}
                onOpen={() => setLightbox(indexOf(p))}
                onFocusMap={p.lat != null ? () => focusOnMap(p.image) : undefined}
                cardRef={(el) => { cardRefs.current[p.image] = el; }}
              />
            ))}
          </div>
        </div>
      )}

      {note && (
        <p className="mx-auto mt-14 max-w-[70ch] text-center text-sm leading-relaxed text-muted-foreground">{note}</p>
      )}

      {lightbox != null && (
        <Lightbox posters={ordered} index={lightbox} onClose={() => setLightbox(null)} onNav={nav} />
      )}
    </section>
  );
}

// ── schema ────────────────────────────────────────────────────────────────────
const FnbDeliveryGallerySchema: SectionSchema = {
  id: 'block-fnb-delivery-gallery',
  name: 'Delivery Gallery',
  category: 'Content',
  theme: 'gen-y-food',
  description: 'Delivery-schedule showcase — an interactive Thailand map plus one unified gallery of route posters, with a full-screen lightbox.',
  tags: ['delivery', 'schedule', 'gallery', 'map', 'fnb'],
  fields: [
    { name: 'eyebrow', kind: 'text', label: 'Eyebrow', translatable: true, default: 'จัดส่งทั่วไทย 20+ จังหวัด' },
    { name: 'title', kind: 'text', label: 'Title', translatable: true, default: 'รอบจัดส่ง' },
    { name: 'body', kind: 'longtext', label: 'Intro', translatable: true, default: 'เราจัดส่งวัตถุดิบสดใหม่ทั่วประเทศไทยตามรอบประจำของแต่ละเส้นทาง เพื่อความสดใหม่ถึงมือคุณ เลือกดูรอบและพื้นที่จัดส่งของคุณได้จากตารางด้านล่าง' },
    { name: 'note', kind: 'text', label: 'Footnote', translatable: true, default: '* รอบจัดส่งอาจปรับเปลี่ยนตามวันหยุดและปริมาณคำสั่งซื้อ — สอบถามรอบและพื้นที่จัดส่งล่าสุดได้ที่ LINE @genyfood' },
    { name: 'bangkok_label', kind: 'text', label: 'Bangkok heading', translatable: true, default: 'กรุงเทพฯ และปริมณฑล' },
    { name: 'upcountry_label', kind: 'text', label: 'Upcountry heading', translatable: true, default: 'ต่างจังหวัด' },
    {
      name: 'posters',
      kind: 'list',
      label: 'Delivery posters',
      max: 60,
      itemSchema: [
        { name: 'image', kind: 'image', label: 'Poster image' },
        { name: 'title', kind: 'text', label: 'Route name (province)', translatable: true, default: '' },
        { name: 'day', kind: 'text', label: 'Delivery day', translatable: true, default: '' },
        {
          name: 'group', kind: 'select', label: 'Group', default: 'upcountry',
          options: [
            { value: 'bangkok', label: 'Bangkok & Metro' },
            { value: 'upcountry', label: 'Upcountry' },
          ],
        },
        {
          name: 'dayKey', kind: 'select', label: 'Weekday (grouping)', default: 'mon',
          options: DAY_ORDER.map((d) => ({ value: d, label: DAY_META[d].label })),
        },
      ],
      default: [
        { image: '', title: '', day: 'จันทร์–เสาร์', group: 'bangkok', dayKey: 'mon' },
        { image: '', title: 'โซนอนุสาวรีย์ · ลาดพร้าว · บางบัวทอง', day: 'จันทร์ · พฤหัสบดี', group: 'bangkok', dayKey: 'mon' },
        { image: '', title: 'สายพัทยา', day: 'จันทร์', group: 'upcountry', dayKey: 'mon' },
        { image: '', title: 'สายชลบุรี – ระยอง', day: 'พุธ', group: 'upcountry', dayKey: 'wed' },
      ] as never,
    },
  ],
};

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-delivery-gallery',
  component: BlockFnbDeliveryGallery,
  schema: FnbDeliveryGallerySchema,
  preset: {
    id: 'fnb-preset-delivery-gallery',
    label: 'Delivery Gallery',
    category: 'FnB Store',
    description: 'Delivery-schedule showcase — Thailand coverage map + one unified gallery of route posters, with a lightbox.',
    build: () =>
      wrapBlock('Delivery Gallery', 'block-fnb-delivery-gallery', [
        txt('eyebrow', 'จัดส่งทั่วไทย 20+ จังหวัด'),
        txt('title', 'รอบจัดส่ง'),
        txt('body', 'เราจัดส่งวัตถุดิบสดใหม่ทั่วประเทศไทยตามรอบประจำของแต่ละเส้นทาง เพื่อความสดใหม่ถึงมือคุณ เลือกดูรอบและพื้นที่จัดส่งของคุณได้จากตารางด้านล่าง'),
        txt('note', '* รอบจัดส่งอาจปรับเปลี่ยนตามวันหยุดและปริมาณคำสั่งซื้อ — สอบถามรอบและพื้นที่จัดส่งล่าสุดได้ที่ LINE @genyfood'),
        txt('bangkok_label', 'กรุงเทพฯ และปริมณฑล'),
        txt('upcountry_label', 'ต่างจังหวัด'),
        arr('posters', [
          { items: [img('image', ''), txt('title', ''), txt('day', 'จันทร์–เสาร์'), txt('group', 'bangkok'), txt('dayKey', 'mon')] },
          { items: [img('image', ''), txt('title', 'สายพัทยา'), txt('day', 'จันทร์'), txt('group', 'upcountry'), txt('dayKey', 'mon')] },
        ]),
      ]),
  },
};

export default descriptor;
