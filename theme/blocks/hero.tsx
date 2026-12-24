// block-fnb-hero — the FnB hero, converted to a BARE composition block.
// Identical render to the legacy `fnb-hero` section (split copy + photo card with
// two floating stat cards, token-driven). The ONLY change vs the section component
// is the outer `<section>` → `<div>` (the Section/Container primitives now own the
// page frame). Every hook + `data-edit-field` + token is kept verbatim. This block
// lives in the gen-y-food theme ONLY — never in the sparti-builder drawer.
import { useState } from 'react';
import { Check, Star, Truck } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getArray, getEntryField, getButton, getBoolean, getRichText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { RichInline, resolveRichTitle } from '@sparti/site-engine/features/cms/themes/master/RichInline';
import { sanitizeBlockRichHtml } from '@sparti/site-engine/lib/sanitizeRichHtml';
import { useResolveLink } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useAncestorSectionItems } from '@sparti/site-engine/features/cms/themes/master/SectionItemsContext';
import { mergeAncestorSectionItems } from '@sparti/site-engine/features/cms/themes/master/mergeSectionItems';
import { resolveFnbHeroSurface } from '@sparti/site-engine/features/cms/themes/master/fnbHeroSurface';
import { FnbHeroSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, bool, img, link, rich, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

/** Animated motion background — drifting brand-colour orbs + a slow diagonal
 *  light sweep + a faint dot grid. Pure CSS keyframes (injected once), zero JS
 *  per frame, `pointer-events:none` so it never blocks interaction. Honors
 *  prefers-reduced-motion. */
function MotionBackground({ dark }: { dark: boolean }) {
  const orb = dark ? 'rgba(240,112,56,0.22)' : 'rgba(240,112,56,0.16)';
  const orb2 = dark ? 'rgba(255,176,128,0.14)' : 'rgba(254,245,238,0.9)';
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`
        @keyframes fnb-hero-drift-a { 0% { transform: translate3d(-8%, -6%, 0) scale(1); } 50% { transform: translate3d(10%, 8%, 0) scale(1.15); } 100% { transform: translate3d(-8%, -6%, 0) scale(1); } }
        @keyframes fnb-hero-drift-b { 0% { transform: translate3d(6%, 10%, 0) scale(1.1); } 50% { transform: translate3d(-10%, -8%, 0) scale(0.95); } 100% { transform: translate3d(6%, 10%, 0) scale(1.1); } }
        @keyframes fnb-hero-sweep { 0% { transform: translateX(-60%) rotate(12deg); } 100% { transform: translateX(160%) rotate(12deg); } }
        @media (prefers-reduced-motion: reduce) { .fnb-hero-motion * { animation: none !important; } }
      `}</style>
      <div className="fnb-hero-motion absolute inset-0">
        <div className="absolute -top-1/4 -left-1/4 h-[70%] w-[55%] rounded-full blur-3xl"
          style={{ background: `radial-gradient(closest-side, ${orb}, transparent 70%)`, animation: 'fnb-hero-drift-a 16s ease-in-out infinite' }} />
        <div className="absolute -bottom-1/3 -right-1/5 h-[80%] w-[60%] rounded-full blur-3xl"
          style={{ background: `radial-gradient(closest-side, ${orb2}, transparent 70%)`, animation: 'fnb-hero-drift-b 22s ease-in-out infinite' }} />
        <div className="absolute inset-y-0 w-1/3 opacity-40"
          style={{
            background: 'linear-gradient(90deg, transparent, hsl(var(--on-media) / 0.06), transparent)',
            animation: 'fnb-hero-sweep 14s linear infinite',
          }} />
        <div className="absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
      </div>
    </div>
  );
}

/** Inline email-capture form — replaces the CTA buttons when `contact_form`
 *  is on. Fields are content-editable via schema (form_email_placeholder,
 *  form_submit, form_hint, form_email); submit is a mailto fallback that
 *  opens the visitor's mail client pre-filled (no backend dependency). */
function HeroContactForm({ items, dark }: { items: ReturnType<typeof itemsOf>; dark: boolean }) {
  const [sent, setSent] = useState(false);
  // NOTE the real signatures (src/features/cms/themes/master/lib.ts):
  //   getText(items, key)            — no default parameter
  //   getButton(items, keys: string[]) — an ARRAY of aliases, no default
  // Defaults belong on this side of the call.
  const emailPh = getText(items, 'form_email_placeholder') || 'กรอกอีเมลของคุณ…';
  const submit = getButton(items, ['form_submit']) ?? { content: 'รับสิทธิ์', link: '#' };
  const hint = getText(items, 'form_hint');
  const to = getText(items, 'form_email');

  const inputCls = [
    'w-full rounded-full border px-5 py-3.5 text-sm outline-none transition',
    dark
      ? 'border-on-media/15 bg-on-media/[0.07] text-on-media placeholder:text-on-media/40 focus:border-[hsl(var(--primary))] focus:bg-on-media/10'
      : 'border-[hsl(var(--border))] bg-white text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))]',
  ].join(' ');

  return (
    <form
      data-edit-field="contact_form"
      className="w-full max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const email = String(fd.get('email') ?? '');
        if (to && email) window.open(`mailto:${to}?subject=${encodeURIComponent('สมัครรับข่าวสาร Gen Y Food')}&body=${encodeURIComponent(email)}`, '_self');
        setSent(true);
      }}
    >
      {sent ? (
        <div className="flex items-center gap-2 rounded-full bg-[hsl(var(--primary)/0.12)] px-5 py-3.5 text-sm font-medium text-[hsl(var(--primary))]">
          <Check size={16} /> ขอบคุณค่ะ ทีมงานจะติดต่อกลับโดยเร็ว
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input name="email" type="email" required placeholder={emailPh} data-edit-field="form_email_placeholder" className={inputCls} />
            <button type="submit" data-edit-field="form_submit"
              className="shrink-0 rounded-full bg-[hsl(var(--primary))] px-7 py-3.5 text-sm font-bold text-on-media shadow-lg shadow-[hsl(var(--primary)/0.3)] transition hover:brightness-110 active:scale-[0.98]">
              {submit.content || 'รับสิทธิ์'}
            </button>
          </div>
          {hint && (
            <p data-edit-field="form_hint" className="mt-2.5 text-xs"
              style={{ color: dark ? 'hsl(var(--on-media) / 0.45)' : 'hsl(var(--muted-foreground))' }}>{hint}</p>
          )}
        </>
      )}
    </form>
  );
}

function BlockFnbHero({ component }: Props) {
  // Chat/CMS often writes onto the parent `sparti-section`; this block is the
  // nested leaf. Merge ancestor items first so those flags actually render.
  const items = mergeAncestorSectionItems(useAncestorSectionItems(), itemsOf(component));
  const resolve = useResolveLink();

  const eyebrow = resolveRichTitle(items, 'eyebrow');
  // Merged richline title; un-migrated pages fold the legacy emphasis pair in
  // via resolveRichTitle (rich value wins — leftover emphasis items ignored).
  const headline = resolveRichTitle(items, 'headline', ['headline_emphasis', 'emphasis']);
  // Semantic heading level, chosen via the editor's tag chip. Visual size stays
  // fixed (it's a design choice); only the emitted element changes, for SEO/a11y.
  const headlineLevel = (getText(items, 'headline_level') || 'h1').toLowerCase();
  const HeadingTag = (headlineLevel === 'h2' ? 'h2' : headlineLevel === 'h3' ? 'h3' : 'h1') as 'h1' | 'h2' | 'h3';
  const sublineRich = getRichText(items, 'subline').value ? getRichText(items, 'subline') : getRichText(items, 'subheadline');
  const subline = sublineRich.value;
  const image = getImageUrl(items, 'image') || getImageUrl(items, 'media_url');
  const imageAlt = getText(items, 'image_alt');
  const cta = getButton(items, ['cta', 'primary_cta', 'button']);
  const cta2 = getButton(items, ['cta2', 'secondary_cta']);
  const showCta2 = getBoolean(items, 'show_secondary_cta', true) && !!cta2?.content;
  const metrics = getArray(items, 'metrics')
    .map((m) => ({ value: getEntryField(m, 'value'), label: getEntryField(m, 'label') }))
    .filter((m) => m.value);
  // Bespoke dark variant: intentionally hardcoded (not the shared `.dark`
  // token scope, which redefines --primary for the admin theme, not the
  // brand). Keeps the brand's real --color-primary for accents/CTAs while
  // the section itself stays dark independent of the rest of the (light) site.
  // Contact-form mode is a white lead layout — never pair it with dark type.
  const { dark, contactForm } = resolveFnbHeroSurface(
    getBoolean(items, 'dark_variant', false),
    getBoolean(items, 'contact_form', false),
  );
  const imageLeft = getBoolean(items, 'image_left', false);
  const darkGlassCard = 'rgba(20,22,28,0.92)';
  // Animated motion background (drifting orbs + light sweep).
  const motionBg = getBoolean(items, 'motion_background', false);

  return (
    <div className="relative overflow-hidden" style={contactForm ? { backgroundColor: '#FFFFFF' } : dark ? { backgroundColor: '#111318' } : undefined}>
      {motionBg && !contactForm && <MotionBackground dark={dark} />}
      {!contactForm && (
      <span aria-hidden
            className={`pointer-events-none absolute -right-32 -top-24 h-[460px] w-[460px] rounded-full blur-3xl ${dark ? '' : 'bg-primary/10'}`}
            style={dark ? { backgroundColor: 'color-mix(in srgb, var(--color-primary, #F07038) 12%, transparent)' } : undefined} />
      )}
      {dark && !contactForm && (
        <span aria-hidden className="pointer-events-none absolute -left-24 bottom-0 h-[320px] w-[320px] rounded-full blur-3xl" style={{ backgroundColor: 'color-mix(in srgb, var(--color-primary, #F07038) 6%, transparent)' }} />
      )}
      <div className={`relative mx-auto grid max-w-[1240px] items-center gap-8 px-4 pb-14 pt-8 md:gap-14 md:px-8 md:pb-20 md:pt-12 ${contactForm ? 'md:grid-cols-[1fr_minmax(280px,380px)]' : imageLeft ? 'md:grid-cols-[.95fr_1.05fr]' : 'md:grid-cols-[1.05fr_.95fr]'}`}>
        {/* copy — text only when contact_form (form moves to the right column) */}
        <div className={`${contactForm ? 'max-w-[40ch]' : 'max-w-[34ch]'} ${imageLeft && !contactForm ? 'md:order-2' : ''}`}>
          {eyebrow && (
            <span className="block text-xs font-bold uppercase tracking-[0.18em] text-primary"><RichInline html={eyebrow} /></span>
          )}
          {headline && (
            <HeadingTag className={`mt-4 font-headline text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl ${dark ? '' : 'text-foreground'}`}
                        style={dark ? { color: 'hsl(var(--on-media))' } : undefined}>
              <RichInline html={headline} />
            </HeadingTag>
          )}
          {subline && (
            sublineRich.isRich
              ? <div className={`sparti-rich mt-4 text-base leading-relaxed md:text-lg ${dark ? '' : 'text-muted-foreground'}`}
                     style={dark ? { color: 'hsl(var(--on-media) / 0.65)' } : undefined}
                     dangerouslySetInnerHTML={{ __html: sanitizeBlockRichHtml(subline) }} />
              : <p className={`mt-4 text-base leading-relaxed md:text-lg ${dark ? '' : 'text-muted-foreground'}`}
                   style={dark ? { color: 'hsl(var(--on-media) / 0.65)' } : undefined}>{subline}</p>
          )}
          {!contactForm && (cta?.content || showCta2) && (
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {cta?.content && (
                <a href={resolve(cta.link)}
                   className={`inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-bold shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${dark ? '' : 'bg-primary text-primary-foreground'}`}
                   style={dark ? { backgroundColor: 'var(--color-primary, #F07038)', color: 'hsl(var(--on-media))' } : undefined}>
                  {cta.content}
                </a>
              )}
              {dark && showCta2 && (
                <a href={resolve(cta2!.link)}
                   className="inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-bold transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                   style={{ backgroundColor: 'hsl(var(--on-media) / 0.08)', color: 'hsl(var(--on-media))', outline: '1px solid hsl(var(--on-media) / 0.18)' }}>
                  {cta2!.content}
                </a>
              )}
            </div>
          )}
        </div>

        {contactForm ? (
          /* White minimalist lead card — right column */
          <div className="rounded-[24px] border border-border/70 bg-white p-6 shadow-lg md:p-8">
            <HeroContactForm items={items} dark={false} />
          </div>
        ) : (
          /* media + floating stat cards */
          <div className={`relative ${imageLeft ? 'md:order-1' : ''}`}>
            <div className={`overflow-hidden rounded-[24px] shadow-xl ${dark ? '' : 'bg-muted'}`} style={dark ? { backgroundColor: '#1E2028' } : undefined}>
              {image
                ? <img src={image} alt={imageAlt} loading="eager" fetchpriority="high" className="aspect-[4/3] w-full object-cover" />
                : <div className="aspect-[4/3] w-full" />}
            </div>
            {(metrics[0] || metrics[1]) && (
              <div className="mt-4 flex flex-wrap gap-3 md:mt-0 md:contents">
                {metrics[0] && (
                  <div className={`flex flex-1 items-center gap-2.5 rounded-2xl px-4 py-3 shadow-lg backdrop-blur md:absolute md:bottom-7 md:-left-4 md:flex-none ${dark ? '' : 'bg-card/95 ring-1 ring-border'}`}
                       style={dark ? { backgroundColor: darkGlassCard, outline: '1px solid hsl(var(--on-media) / 0.10)' } : undefined}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${dark ? '' : 'bg-muted text-primary'}`}
                          style={dark ? { backgroundColor: 'hsl(var(--on-media) / 0.08)', color: 'var(--color-primary, #F07038)' } : undefined}>
                      <Truck className="h-[18px] w-[18px]" strokeWidth={2} />
                    </span>
                    <div>
                      <div className={`text-sm font-bold ${dark ? '' : 'text-foreground'}`} style={dark ? { color: 'hsl(var(--on-media))' } : undefined}>{metrics[0].value}</div>
                      {metrics[0].label && <div className={`text-[0.72rem] font-medium ${dark ? '' : 'text-muted-foreground'}`} style={dark ? { color: 'hsl(var(--on-media) / 0.55)' } : undefined}>{metrics[0].label}</div>}
                    </div>
                  </div>
                )}
                {metrics[1] && (
                  <div className={`flex flex-1 items-center gap-2.5 rounded-2xl px-4 py-3 shadow-lg backdrop-blur md:absolute md:top-6 md:right-4 md:flex-none ${dark ? '' : 'bg-card/95 ring-1 ring-border'}`}
                       style={dark ? { backgroundColor: darkGlassCard, outline: '1px solid hsl(var(--on-media) / 0.10)' } : undefined}>
                    <Star className={`h-5 w-5 shrink-0 ${dark ? '' : 'fill-accent text-accent'}`} strokeWidth={1.5}
                          style={dark ? { fill: 'var(--color-primary, #F07038)', color: 'var(--color-primary, #F07038)' } : undefined} />
                    <div>
                      <div className={`text-sm font-bold ${dark ? '' : 'text-foreground'}`} style={dark ? { color: 'hsl(var(--on-media))' } : undefined}>{metrics[1].value}</div>
                      {metrics[1].label && <div className={`text-[0.72rem] font-medium ${dark ? '' : 'text-muted-foreground'}`} style={dark ? { color: 'hsl(var(--on-media) / 0.55)' } : undefined}>{metrics[1].label}</div>}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-hero',
  component: BlockFnbHero,
  schema: FnbHeroSchema,
  preset: {
    id: 'fnb-preset-hero',
    label: 'Hero',
    category: 'FnB Store',
    description: 'Split hero with food photo and two floating stat cards.',
    build: () => wrapBlock('Hero', 'block-fnb-hero', [
      rich('eyebrow', 'Authentic Japanese taste'),
      rich('headline', 'Fresh sushi ingredients, <span style="color: hsl(var(--primary))">delivered home</span>'),
      txt('subline', 'Ready-to-serve Japanese ingredients and instant sushi seasonings. Order in a few taps.'),
      img('image', ''),
      txt('image_alt', 'Fresh salmon sashimi'),
      link('cta', 'Shop now', '/store'),
      link('cta2', 'View menu', '/store'),
      bool('show_secondary_cta', true),
      arr('metrics', [
        { value: 'Free $30+', label: 'Nationwide delivery' },
        { value: '4.9 / 5', label: '2,400+ reviews' },
      ]),
      bool('dark_variant', false),
      bool('image_left', false),
    ]),
  },
};

export default descriptor;
