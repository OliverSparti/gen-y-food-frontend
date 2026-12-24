// block-fnb-feature — the FnB dark feature banner, BARE composition block.
// Identical render to legacy `fnb-feature`; outer `<section>` → `<div>`, every
// token + hook kept verbatim. gen-y-food-scoped — never the sparti-builder drawer.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getButton, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { FnbFeatureSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, img, link, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

const ctaCls =
  'inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0';

function BlockFnbFeature({ component }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const logo = getImageUrl(items, 'logo_image');
  const image = getImageUrl(items, 'image');
  const cta = getButton(items, ['cta']);
  const body = getText(items, 'body');
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-foreground text-background">
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-32 h-[460px] w-[460px] rounded-full bg-primary/25 blur-3xl" />
        <div className="relative grid items-center gap-8 p-8 md:grid-cols-2 md:p-12">
          <div>
            {logo && <img src={logo} alt="" className="mb-4 h-12 w-auto" />}
            {getText(items, 'eyebrow') && <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{getText(items, 'eyebrow')}</span>}
            <h2 className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-background md:text-4xl">{getText(items, 'headline')}</h2>
            {body && <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-background/70">{body}</p>}
            {cta?.content && <a href={resolve(cta.link)} className={`mt-6 ${ctaCls}`}>{cta.content}</a>}
          </div>
          <div className="grid place-items-center">
            {image && <img src={image} alt={getText(items, 'image_alt') || ''} className="max-h-[360px] w-auto drop-shadow-2xl" />}
          </div>
        </div>
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-feature',
  component: BlockFnbFeature,
  schema: FnbFeatureSchema,
  preset: {
    id: 'fnb-preset-feature',
    label: 'Feature Banner',
    category: 'FnB Store',
    description: 'Dark product-feature banner with image and CTA.',
    build: () => wrapBlock('Feature Banner', 'block-fnb-feature', [
      img('logo_image', ''),
      txt('eyebrow', ''),
      txt('headline', 'Instant sushi seasoning, ready to serve'),
      txt('body', 'Tear, mix, serve — restaurant sushi flavour at home, easy and delicious.'),
      img('image', ''),
      txt('image_alt', ''),
      link('cta', 'Shop the range', '/store'),
    ]),
  },
};

export default descriptor;
