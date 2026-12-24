// block-fnb-story — the FnB brand-story block, BARE composition block.
// Identical render to legacy `fnb-story`; outer `<section>` → `<div>`, every token
// + hook kept verbatim. gen-y-food-scoped — never the sparti-builder drawer.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getArray, getEntryField, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { sanitizeBlockRichHtml } from '@sparti/site-engine/lib/sanitizeRichHtml';
import { FnbStorySchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, img, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

function BlockFnbStory({ component }: Props) {
  const items = itemsOf(component);
  const image = getImageUrl(items, 'image');
  const badge = getImageUrl(items, 'badge_image');
  const body = getText(items, 'body');
  const stats = getArray(items, 'stats').map((e) => ({ value: getEntryField(e, 'value'), label: getEntryField(e, 'label') })).filter((s) => s.value);
  return (
    <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 py-14 md:grid-cols-2 md:gap-16 md:px-8 md:py-20">
      <div className="relative mx-auto w-full max-w-[460px]">
        {image
          ? <img src={image} alt="" className="aspect-[4/4.4] w-full rounded-3xl object-cover shadow-lg" />
          : <div className="aspect-[4/4.4] w-full rounded-3xl bg-muted" />}
        {badge && <img src={badge} alt="" className="absolute -bottom-4 -right-3 w-28" />}
      </div>
      <div>
        {getText(items, 'eyebrow') && <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{getText(items, 'eyebrow')}</span>}
        <h2 className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{getText(items, 'title')}</h2>
        {body && <div className="sparti-rich mt-4 max-w-[52ch] text-base leading-relaxed text-muted-foreground" dangerouslySetInnerHTML={{ __html: sanitizeBlockRichHtml(body) }} />}
        {stats.length > 0 && (
          <div className="mt-7 flex flex-wrap gap-8">
            {stats.map((s, i) => (
              <div key={i}>
                <div className="font-headline text-3xl font-extrabold leading-none text-primary">{s.value}</div>
                {s.label && <div className="mt-1 text-xs text-muted-foreground">{s.label}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-story',
  component: BlockFnbStory,
  schema: FnbStorySchema,
  preset: {
    id: 'fnb-preset-story',
    label: 'Brand Story',
    category: 'FnB Store',
    description: 'Story block with image, badge and stat row.',
    build: () => wrapBlock('Brand Story', 'block-fnb-story', [
      img('image', ''),
      img('badge_image', ''),
      txt('eyebrow', 'Our story'),
      txt('title', 'We start by sourcing the very best'),
      txt('body', '<p>We hand-pick authentic Japanese ingredients and control freshness at every step, so you can cook restaurant-grade Japanese food at home.</p>'),
      arr('stats', [
        { value: '20+', label: 'Provinces served' },
        { value: '2,400+', label: 'Customer reviews' },
        { value: '100%', label: 'Hand-picked fresh' },
      ]),
    ]),
  },
};

export default descriptor;
