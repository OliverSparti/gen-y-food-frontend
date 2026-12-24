import { useState, useEffect, useCallback, type ComponentType } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Menu, X, Search, ShoppingBag, Facebook, Instagram, MessageCircle, Link2 } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getArray, getEntryField, getBoolean, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext, useThemeChromeLogo } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { useStorefrontUI } from '@sparti/site-engine/features/cms/themes/shared/useStorefrontUI';
import { getBrandLanguages, type BrandLanguage } from '@sparti/site-engine/utils/brandLanguages';
import { publicSelectOne } from '@sparti/site-engine/integrations/sparti-api/publicData';
import { createPortal } from 'react-dom';
import { FnbCartDrawer } from './FnbCommerce';
import { FnbStorefrontModals } from './FnbModals';
import { readBrandLineOaId, lineChatUrl, FNB_LINE_OA_DEFAULT } from '../lib/line';
import { useFnbT } from '../lib/i18n';
import { FnbTypeStyle } from '../lib/thaiType';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

type NavItem = { label: string; href: string };
const readNav = (items: unknown, key: string): NavItem[] =>
  getArray(items, key)
    .map((e) => ({ label: getEntryField(e, 'label'), href: getEntryField(e, 'href') || '#' }))
    .filter((n) => n.label);

const SOCIAL_ICON: Record<string, ComponentType<{ className?: string }>> = {
  line: MessageCircle, facebook: Facebook, fb: Facebook, messenger: MessageCircle,
  instagram: Instagram, ig: Instagram,
};
const socialIcon = (label: string): ComponentType<{ className?: string }> =>
  SOCIAL_ICON[label.toLowerCase().replace(/[^a-z]/g, '')] ?? Link2;

// ── Language switcher — shared by FnbHeader and BlockFnbHeader ───────────────
export function FnbLangSwitcher({ brand, brandId: propBrandId }: { brand?: BrandDesignRow | null; brandId?: string | null }) {
  const { brandId: ctxBrandId, mode, langCode, linkBase } = usePageContext();
  const brandId = propBrandId ?? brand?.id ?? ctxBrandId ?? null;

  const brandLangs = (brand as unknown as { languages?: BrandLanguage[] } | null)?.languages;
  const hasBrandLangs = Array.isArray(brandLangs) && brandLangs.length > 0;

  const { data: fetchedLangs } = useQuery({
    queryKey: ['fnb-brand-languages', brandId],
    enabled: !!brandId && !hasBrandLangs,
    staleTime: 300_000,
    queryFn: async (): Promise<BrandLanguage[]> => {
      const { data } = await publicSelectOne<{ languages?: BrandLanguage[] }>('brands', {
        select: 'languages',
        eq: { id: brandId! },
      });
      return data?.languages ?? [];
    },
  });

  const langs = (
    hasBrandLangs ? brandLangs!
      : (Array.isArray(fetchedLangs) && fetchedLangs.length > 0 ? fetchedLangs : getBrandLanguages(brandId))
  ).filter((l) => l.code);

  const defaultLang = langs.find((l) => l.isDefault) ?? langs[0];
  const activeLangCode = langCode ?? defaultLang?.code ?? null;
  const queryLang = typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('lang') || '').toLowerCase() || null
    : null;
  const effectiveActive = activeLangCode ?? queryLang ?? defaultLang?.code ?? null;

  const buildLangHref = (lang: BrandLanguage): string => {
    if (typeof window === 'undefined') return '#';
    const { pathname, search, hash } = window.location;
    const isPreview = mode === 'admin' || pathname.startsWith('/website/');
    if (isPreview) {
      const sp = new URLSearchParams(search);
      if (lang.isDefault) sp.delete('lang');
      else sp.set('lang', lang.code);
      const qs = sp.toString();
      return `${pathname}${qs ? `?${qs}` : ''}${hash}`;
    }
    const codes = new Set(langs.map((l) => l.code));
    // Theme preview (`/theme/<slug>`): the site root is the theme base, so the
    // language segment goes AFTER it (`/theme/<slug>/en`). The base is either
    // `linkBase` from context (in-app builder preview) OR detected straight from
    // the URL — the Vultr build box (build.sparti.ai) serves the storefront
    // preview under `/theme/<slug>` without threading linkBase, so detect it here
    // too. Strip the base + any current language segment, then rebuild. Without
    // this the storefront branch below would prepend `/en` to the WHOLE path
    // (incl. the base), duplicating it (`/theme/<slug>/en/theme/<slug>`).
    let previewBase = '';
    if (linkBase && (pathname === linkBase || pathname.startsWith(`${linkBase}/`))) {
      previewBase = linkBase;
    } else {
      const m = pathname.match(/^\/theme\/[^/]+/);
      if (m) previewBase = m[0];
    }
    if (previewBase) {
      const after = pathname.slice(previewBase.length).split('/').filter(Boolean);
      if (after[0] && codes.has(after[0])) after.shift();
      const restTail = after.join('/');
      const path = `${previewBase}${lang.isDefault ? '' : `/${lang.code}`}${restTail ? `/${restTail}` : ''}`;
      return `${path}${search}${hash}`;
    }
    const segs = pathname.split('/').filter(Boolean);
    if (segs[0] && codes.has(segs[0])) segs.shift();
    const rest = segs.join('/');
    const path = `${lang.isDefault ? '' : `/${lang.code}`}${rest ? `/${rest}` : ''}` || '/';
    return `${path}${search}${hash}`;
  };

  if (langs.length <= 1) return null;

  return (
    <div className="mr-1 flex items-center gap-0.5 rounded-full border border-border p-0.5">
      {langs.map((l) => {
        const active = effectiveActive === l.code;
        return (
          <a key={l.code} href={buildLangHref(l)} aria-current={active ? 'true' : undefined}
             className={`rounded-full px-2 py-1 text-xs font-bold uppercase leading-none transition-colors ${active ? 'bg-primary text-primary-foreground' : 'text-foreground/60 hover:text-foreground'}`}>
            {l.code}
          </a>
        );
      })}
    </div>
  );
}

// ── LINE sticky chat button — opens the LINE OA chat directly ────────────────
// One click goes straight to LINE (no compose popover). Any element on the page
// can trigger the same jump by dispatching `fnb:open-line-chat`.
export function FnbStickyContact({ brand }: { brand?: BrandDesignRow | null }) {
  const t = useFnbT();
  const oaId = readBrandLineOaId(brand) ?? FNB_LINE_OA_DEFAULT;

  const openLine = useCallback(() => {
    const url = lineChatUrl(oaId);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  }, [oaId]);

  // Other LINE CTAs on the page jump straight to LINE too.
  useEffect(() => {
    window.addEventListener('fnb:open-line-chat', openLine);
    return () => window.removeEventListener('fnb:open-line-chat', openLine);
  }, [openLine]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed z-[190]"
      style={{ right: 'max(1.25rem, env(safe-area-inset-right))', bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
      <button
        type="button"
        onClick={openLine}
        aria-label={t('line.contactAria')}
        className="grid h-14 w-14 place-items-center rounded-full text-on-media shadow-lg shadow-scrim/25 transition-transform hover:-translate-y-0.5 active:scale-90 motion-reduce:transition-none md:h-[60px] md:w-[60px]"
        style={{ backgroundColor: 'var(--brand-line)' }}>
        <MessageCircle className="h-7 w-7 md:h-8 md:w-8" strokeWidth={2.25} />
      </button>
    </div>,
    document.body,
  );
}

// ── Header — announcement bar + sticky nav + commerce icons ──────────────────
export function FnbHeader({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const t = useFnbT();
  const [open, setOpen] = useState(false);
  const { brandId: ctxBrandId, mode } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const cart = useCart(brandId);
  const ui = useStorefrontUI(brandId);

  const showAnnounce = getBoolean(items, 'show_announcement', true);
  const announce = getText(items, 'announcement');
  const logo = useThemeChromeLogo(getImageUrl(items, 'logo_url'));
  const logoText = getText(items, 'logo_text');
  const nav = readNav(items, 'nav_items');

  const Brand = () => (
    <a href={resolve('/')} className="flex shrink-0 items-center gap-2" aria-label={logoText || 'Home'}>
      {logo
        ? <img src={logo} alt={logoText || 'Logo'} className="h-9 w-auto" />
        : <span className="font-headline text-xl font-extrabold tracking-tight text-foreground">{logoText || 'FnB Store'}</span>}
    </a>
  );

  return (
    <>
    <FnbTypeStyle />
    <header className="sticky top-0 z-40">
      {showAnnounce && announce && (
        <div className="bg-foreground px-4 py-2 text-center text-[13px] font-medium leading-relaxed text-background sm:text-sm">
          {announce}
        </div>
      )}
      <div className="border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex h-[68px] max-w-[1240px] items-center gap-3 px-4 sm:gap-5 md:px-8">
          <Brand />
          <nav className="mx-auto hidden items-center gap-1 md:flex">
            {nav.map((n, i) => (
              <a key={i} href={resolve(n.href)}
                 className="rounded-full px-3.5 py-2 text-sm font-semibold text-foreground/80 transition-colors hover:text-primary">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <FnbLangSwitcher brand={brand} />
            <button type="button" aria-label="Search" onClick={() => ui.setSearchOpen(true)}
              className="grid h-11 w-11 place-items-center rounded-full text-foreground transition-transform hover:bg-muted active:scale-90 motion-reduce:transition-none">
              <Search className="h-[22px] w-[22px]" strokeWidth={2} />
            </button>
            <button type="button" onClick={() => cart.setOpen(true)} aria-label={t('cart.yourCart')}
              className="relative grid h-11 w-11 place-items-center rounded-full text-foreground transition-transform hover:bg-muted active:scale-90 motion-reduce:transition-none">
              <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={2} />
              {cart.count > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-primary px-1 text-[0.6rem] font-bold leading-none text-primary-foreground">{cart.count}</span>
              )}
            </button>
            <button type="button" aria-label="Menu" onClick={() => setOpen((v) => !v)}
              className="grid h-11 w-11 place-items-center rounded-full text-foreground transition-transform hover:bg-muted active:scale-90 motion-reduce:transition-none md:hidden">
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
        <div className={`grid overflow-hidden bg-background transition-[grid-template-rows] duration-300 ease-out md:hidden motion-reduce:transition-none ${open ? 'grid-rows-[1fr] border-t border-border' : 'grid-rows-[0fr]'}`}>
          <nav className="min-h-0 overflow-hidden px-4" aria-hidden={!open}>
            {nav.map((n, i) => (
              <a key={i} href={resolve(n.href)} onClick={() => setOpen(false)}
                 className="block border-b border-border py-3.5 text-base font-semibold text-foreground last:border-0">
                {n.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
    {mode !== 'admin' && (
      <>
        <FnbCartDrawer brand={brand} />
        <FnbStorefrontModals brand={brand} />
        <FnbStickyContact brand={brand} />
      </>
    )}
    </>
  );
}

// ── Footer — brand blurb + link columns + payment + social ───────────────────
export function FnbFooter({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();

  const logo = useThemeChromeLogo(getImageUrl(items, 'logo_url'), { footer: true });
  const tagline = getText(items, 'tagline');
  const cols = [1, 2, 3].map((n) => ({
    title: getText(items, `col${n}_title`),
    links: readNav(items, `col${n}_links`),
  })).filter((c) => c.title || c.links.length);
  const payments = getArray(items, 'payment_labels').map((e) => getEntryField(e, 'label')).filter(Boolean);
  // LINE surfaces ONLY via the floating sticky button — remove any LINE social icon.
  const socials = readNav(items, 'socials').filter((s) => !/line/i.test(s.label));
  const copyright = getText(items, 'copyright');

  return (
    <footer className="bg-foreground text-background/70">
      <div className="mx-auto max-w-[1240px] px-4 py-14 md:px-8">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            {logo
              ? <img src={logo} alt="" className="mb-4 h-10 w-auto" />
              : <div className="mb-4 font-headline text-lg font-extrabold text-background">{getText(items, 'logo_text') || 'FnB Store'}</div>}
            {tagline && <p className="max-w-[34ch] text-sm">{tagline}</p>}
            {payments.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {payments.map((p, i) => (
                  <span key={i} className="rounded-md bg-background/10 px-2.5 py-1.5 text-xs font-bold text-background/85">{p}</span>
                ))}
              </div>
            )}
          </div>
          {cols.map((c, i) => (
            <div key={i}>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-background">{c.title}</h4>
              {c.links.map((l, j) => (
                <a key={j} href={resolve(l.href)} className="block py-1.5 text-sm transition-colors hover:text-primary">{l.label}</a>
              ))}
              {i === cols.length - 1 && socials.length > 0 && (
                <div className="mt-4 flex gap-2">
                  {socials.map((s, k) => {
                    const Ic = socialIcon(s.label);
                    return (
                      <a key={k} href={resolve(s.href)} aria-label={s.label}
                         className="grid h-10 w-10 place-items-center rounded-full bg-background/10 text-background transition-[background-color,transform] hover:bg-primary hover:text-primary-foreground active:scale-90 motion-reduce:transition-none">
                        <Ic className="h-[18px] w-[18px]" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
        {copyright && (
          <div className="mt-10 border-t border-background/10 pt-6 text-sm">{copyright}</div>
        )}
      </div>
    </footer>
  );
}
