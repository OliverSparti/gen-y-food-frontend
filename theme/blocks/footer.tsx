// block-fnb-footer — the FnB footer chrome, BARE composition block.
// Identical render to legacy `fnb-footer`; the semantic `<footer>` root is KEPT
// (chrome, not a `<section>`), every hook + `data-edit-field` kept verbatim.
// gen-y-food-scoped — never the sparti-builder drawer.
import type { ComponentType } from 'react';
import { Facebook, Instagram, MessageCircle, Link2 } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getArray, getEntryField, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, useThemeChromeLogo } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { FnbFooterSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, img, link, txt, wrapBlock } from './_fnbkit';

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

function BlockFnbFooter({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();

  const logo = useThemeChromeLogo(getImageUrl(items, 'logo_url'), { footer: true });
  const tagline = getText(items, 'tagline');
  const cols = [1, 2, 3].map((n) => ({
    title: getText(items, `col${n}_title`),
    links: readNav(items, `col${n}_links`),
  })).filter((c) => c.title || c.links.length);
  const payments = getArray(items, 'payment_labels').map((e) => getEntryField(e, 'label')).filter(Boolean);
  // LINE is surfaced only via the floating button — drop any LINE social icon
  // here so there is a single LINE CTA on the site.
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

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-footer',
  component: BlockFnbFooter,
  schema: FnbFooterSchema,
  preset: {
    id: 'fnb-preset-footer',
    label: 'Footer',
    category: 'FnB Store',
    description: 'F&B footer with brand blurb, link columns, payment + social.',
    build: () => wrapBlock('Footer', 'block-fnb-footer', [
      img('logo_url', ''),
      txt('tagline', 'Fresh ingredients and ready meals, delivered to your door.'),
      txt('col1_title', 'Shop'),
      arr('col1_links', [{ label: 'All products', href: '/store' }, { label: 'Best sellers', href: '/store' }, { label: 'Sets', href: '/store' }]),
      txt('col2_title', 'Help'),
      arr('col2_links', [{ label: 'How to order', href: '#' }, { label: 'Delivery', href: '#' }, { label: 'Track order', href: '#' }, { label: 'FAQ', href: '#' }]),
      txt('col3_title', 'About'),
      arr('col3_links', [{ label: 'Our story', href: '/about' }, { label: 'Blog', href: '/blog' }, { label: 'Contact', href: '#' }, { label: 'Terms', href: '/terms' }, { label: 'Privacy', href: '#' }]),
      arr('payment_labels', [{ label: 'PromptPay' }, { label: 'TrueMoney' }, { label: 'VISA' }, { label: 'Mastercard' }]),
      arr('socials', [{ label: 'LINE', href: '#' }, { label: 'Facebook', href: '#' }, { label: 'Instagram', href: '#' }]),
      txt('copyright', '© FnB Store. All rights reserved.'),
    ]),
  },
};

export default descriptor;
