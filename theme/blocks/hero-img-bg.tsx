// block-fnb-hero-img-bg — full-viewport image-background hero variant.
// The product image becomes a true full-width/height CSS background (object-cover),
// a dark gradient overlay sits on top for legibility, and all copy + CTAs render
// in white over the overlay.
// Design differences vs hero-bg:
//   • min-h-[80vh] on the wrapper (viewport-height fill)
//   • heavier bottom-weighted gradient: black/75 → black/45 → black/20
//   • metrics row uses a slightly lighter glass pill (hsl(var(--scrim) / 0.55))
//   • supports text_align: left | center | right
// Schema keys are identical to FnbHeroBgSchema so existing field values carry
// over without migration. Accent colour from var(--color-primary), fonts from
// var(--font-heading) / var(--font-body) — never hardcoded.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getArray, getEntryField, getButton, getBoolean, getRichText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { RichInline, resolveRichTitle } from '@sparti/site-engine/features/cms/themes/master/RichInline';
import { sanitizeBlockRichHtml } from '@sparti/site-engine/lib/sanitizeRichHtml';
import { useResolveLink } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { FnbHeroImgBgSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, bool, img, link, rich, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

function BlockFnbHeroImgBg({ component }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();

  const eyebrow = resolveRichTitle(items, 'eyebrow');
  const headline = resolveRichTitle(items, 'headline', ['headline_emphasis', 'emphasis']);
  const headlineLevel = (getText(items, 'headline_level') || 'h1').toLowerCase();
  const HeadingTag = (headlineLevel === 'h2' ? 'h2' : headlineLevel === 'h3' ? 'h3' : 'h1') as 'h1' | 'h2' | 'h3';
  const sublineRich = getRichText(items, 'subline').value ? getRichText(items, 'subline') : getRichText(items, 'subheadline');
  const subline = sublineRich.value;
  const image = getImageUrl(items, 'image') || getImageUrl(items, 'media_url');
  const imageAlt = getText(items, 'image_alt');
  const cta = getButton(items, ['cta', 'primary_cta', 'button']);
  const cta2 = getButton(items, ['cta2', 'secondary_cta']);
  const showCta2 = getBoolean(items, 'show_secondary_cta', false) && !!cta2?.content;
  const metrics = getArray(items, 'metrics')
    .map((m) => ({ value: getEntryField(m, 'value'), label: getEntryField(m, 'label') }))
    .filter((m) => m.value);

  const align = getText(items, 'text_align') || 'left';
  const alignClass =
    align === 'center' ? 'items-center text-center' :
    align === 'right'  ? 'items-end text-right' :
    'items-start text-left';
  const ctaClass =
    align === 'center' ? 'justify-center' :
    align === 'right'  ? 'justify-end' :
    'justify-start';

  return (
    <section
      className="relative flex min-h-[80vh] flex-col overflow-hidden"
      style={{ backgroundColor: '#0d0f12' }}
    >
      {/* background image — full cover */}
      {image && (
        <img
          src={image}
          alt={imageAlt}
          loading="eager"
          fetchpriority="high"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: 'center' }}
        />
      )}

      {/* dark overlay — heavier at bottom, lighter at top */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, hsl(var(--scrim) / 0.75) 0%, hsl(var(--scrim) / 0.45) 55%, hsl(var(--scrim) / 0.20) 100%)',
        }}
      />

      {/* content */}
      <div
        className={`relative z-10 mx-auto flex w-full max-w-[1240px] flex-1 flex-col justify-center gap-5 px-4 py-20 md:px-8 md:py-28 ${alignClass}`}
      >
        {eyebrow && (
          <span
            className="block text-xs font-bold uppercase tracking-[0.18em]"
            style={{ color: 'var(--color-primary, #F07038)', fontFamily: 'var(--font-body)' }}
          >
            <RichInline html={eyebrow} />
          </span>
        )}

        {headline && (
          <HeadingTag
            className="font-headline text-4xl font-extrabold leading-[1.05] tracking-tight text-on-media md:text-[3.5rem] lg:text-[4rem]"
            style={{ fontFamily: 'var(--font-heading)', textShadow: '0 2px 16px hsl(var(--scrim) / 0.45)' }}
          >
            <RichInline html={headline} />
          </HeadingTag>
        )}

        {subline && (
          sublineRich.isRich
            ? <div
                className="sparti-rich max-w-[54ch] text-base leading-relaxed text-on-media/75 md:text-lg"
                style={{ fontFamily: 'var(--font-body)' }}
                dangerouslySetInnerHTML={{ __html: sanitizeBlockRichHtml(subline) }}
              />
            : <p
                className="max-w-[54ch] text-base leading-relaxed text-on-media/75 md:text-lg"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {subline}
              </p>
        )}

        {(cta?.content || showCta2) && (
          <div className={`mt-2 flex flex-wrap items-center gap-3 ${ctaClass}`}>
            {cta?.content && (
              <a
                href={resolve(cta.link)}
                className="inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-bold text-on-media shadow-lg transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                style={{ backgroundColor: 'var(--color-primary, #F07038)', fontFamily: 'var(--font-body)' }}
              >
                {cta.content}
              </a>
            )}
            {showCta2 && (
              <a
                href={resolve(cta2!.link)}
                className="inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-bold text-on-media transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                style={{
                  backgroundColor: 'hsl(var(--on-media) / 0.12)',
                  outline: '1px solid hsl(var(--on-media) / 0.32)',
                  fontFamily: 'var(--font-body)',
                }}
              >
                {cta2!.content}
              </a>
            )}
          </div>
        )}

        {metrics.length > 0 && (
          <div className={`mt-4 flex flex-wrap gap-3 ${ctaClass}`}>
            {metrics.map((m, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 rounded-2xl px-4 py-3 shadow-lg backdrop-blur"
                style={{
                  backgroundColor: 'hsl(var(--scrim) / 0.55)',
                  outline: '1px solid hsl(var(--on-media) / 0.14)',
                }}
              >
                <div>
                  <div
                    className="text-sm font-bold text-on-media"
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    {m.value}
                  </div>
                  {m.label && (
                    <div
                      className="text-[0.72rem] font-medium"
                      style={{ color: 'hsl(var(--on-media) / 0.55)', fontFamily: 'var(--font-body)' }}
                    >
                      {m.label}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-hero-img-bg',
  component: BlockFnbHeroImgBg,
  schema: FnbHeroImgBgSchema,
  preset: {
    id: 'fnb-preset-hero-img-bg',
    label: 'Hero — Full-viewport Image Background',
    category: 'FnB Store',
    description: 'Full-viewport-height image-background hero with dark overlay, white text, and glassmorphism metric pills.',
    build: () => wrapBlock('Hero Img BG', 'block-fnb-hero-img-bg', [
      rich('eyebrow', 'Authentic Japanese taste'),
      rich('headline', 'Fresh sushi ingredients, <span style="color: var(--color-primary, #F07038)">delivered home</span>'),
      txt('subline', 'Ready-to-serve Japanese ingredients and instant sushi seasonings. Order in a few taps.'),
      img('image', ''),
      txt('image_alt', 'Fresh salmon sashimi'),
      link('cta', 'Shop now', '/store'),
      link('cta2', 'View menu', '/store'),
      bool('show_secondary_cta', false),
      arr('metrics', [
        { value: 'Free ฿1,000+', label: 'Nationwide delivery' },
        { value: '4.9 / 5', label: '2,400+ reviews' },
      ]),
      txt('text_align', 'left'),
    ]),
  },
};

export default descriptor;
