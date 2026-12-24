// block-fnb-header — the FnB header chrome, BARE composition block.
// Identical render to legacy `fnb-header`; the semantic `<header>` root is KEPT
// (chrome, not a `<section>`), every hook + commerce wiring + `data-edit-field`
// kept verbatim. gen-y-food-scoped — never the sparti-builder drawer.
import { useState, type ComponentType } from 'react';
import { Menu, X, Search, ShoppingBag } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getArray, getEntryField, getBoolean, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext, useThemeChromeLogo } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useCart } from '@sparti/site-engine/features/cms/themes/shared/useCart';
import { useStorefrontUI } from '@sparti/site-engine/features/cms/themes/shared/useStorefrontUI';
import { FnbCartDrawer } from '../sections/FnbCommerce';
import { FnbStorefrontModals } from '../sections/FnbModals';
import { FnbStickyContact, FnbLangSwitcher } from '../sections/FnbChrome';
import { FnbTypeStyle } from '../lib/thaiType';
import { useFnbT } from '../lib/i18n';
import { FnbHeaderSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, bool, img, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

type NavItem = { label: string; href: string };
const readNav = (items: unknown, key: string): NavItem[] =>
  getArray(items, key)
    .map((e) => ({ label: getEntryField(e, 'label'), href: getEntryField(e, 'href') || '#' }))
    .filter((n) => n.label);

function BlockFnbHeader({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const [open, setOpen] = useState(false);
  const { brandId: ctxBrandId, mode } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const cart = useCart(brandId);
  const ui = useStorefrontUI(brandId);
  const t = useFnbT();

  const showAnnounce = getBoolean(items, 'show_announcement', true);
  const announce = getText(items, 'announcement');
  const logo = useThemeChromeLogo(getImageUrl(items, 'logo_url'));
  const logoText = getText(items, 'logo_text');
  const nav = readNav(items, 'nav_items');

  const Brand = () => (
    <a href={resolve('/')} className="flex shrink-0 items-center gap-2" aria-label={logoText || t('collection.home')}>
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
            <button type="button" aria-label={t('search.title')} onClick={() => ui.setSearchOpen(true)}
              className="grid h-11 w-11 place-items-center rounded-full text-foreground transition-transform hover:bg-muted active:scale-90 motion-reduce:transition-none">
              <Search className="h-[22px] w-[22px]" strokeWidth={2} />
            </button>
            <button type="button" onClick={() => cart.setOpen(true)} aria-label={t('cart.viewCart')}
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

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-header',
  component: BlockFnbHeader,
  schema: FnbHeaderSchema,
  preset: {
    id: 'fnb-preset-header',
    label: 'Header',
    category: 'FnB Store',
    description: 'Sticky F&B header with announcement bar, logo, nav, and cart.',
    build: () => wrapBlock('Header', 'block-fnb-header', [
      bool('show_announcement', true),
      txt('announcement', 'Free shipping on orders over $30 — delivered nationwide'),
      img('logo_url', ''),
      txt('logo_text', 'FnB Store'),
      arr('nav_items', [
        { label: 'Home', href: '/' }, { label: 'Shop', href: '/store' },
        { label: 'Categories', href: '/store' }, { label: 'About', href: '/about' },
      ]),
    ]),
  },
};

export default descriptor;
