// block-fnb-cta — the FnB CTA band, BARE composition block.
// Identical render to legacy `fnb-cta`; outer `<section>` → `<div>`, every token
// + hook kept verbatim. gen-y-food-scoped — never the sparti-builder drawer.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getButton, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { FnbCtaSchema } from '../sections/fnbStore.schema';
import { readBrandLineOaId, lineChatUrl, FNB_LINE_OA_DEFAULT } from '../lib/line';
import { type FnbBlockDescriptor, link, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

function BlockFnbCta({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const cta = getButton(items, ['cta']);
  // LINE OA is brand config, never baked into layout_json (see lib/line.ts), so
  // an unset/placeholder button link resolves to the brand's add-friend URL —
  // same source as the floating LINE button + checkout flow.
  const rawLink = cta?.link;
  const isPlaceholder = !rawLink || rawLink.trim() === '' || rawLink.trim() === '#';
  const lineHref = lineChatUrl(readBrandLineOaId(brand) ?? FNB_LINE_OA_DEFAULT);
  const href = isPlaceholder && lineHref ? lineHref : resolve(rawLink);
  const external = /^https?:\/\//i.test(href);
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <div className="rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground md:py-16">
        <h2 className="mx-auto max-w-2xl font-headline text-3xl font-extrabold tracking-tight md:text-4xl">{getText(items, 'title')}</h2>
        {getText(items, 'body') && <p className="mx-auto mt-3 max-w-xl text-base text-primary-foreground/90">{getText(items, 'body')}</p>}
        {cta?.content && (
          <a href={href}
             {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
             className="mt-6 inline-flex items-center gap-2 rounded-full bg-background px-7 py-3.5 text-base font-bold text-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none">
            {cta.content}
          </a>
        )}
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-cta',
  component: BlockFnbCta,
  schema: FnbCtaSchema,
  preset: {
    id: 'fnb-preset-cta',
    label: 'CTA Band',
    category: 'FnB Store',
    description: 'Full-width gradient call-to-action band.',
    build: () => wrapBlock('CTA Band', 'block-fnb-cta', [
      txt('title', 'Get offers first on LINE'),
      txt('body', 'Add us as a friend for member discounts and fresh-arrival alerts every week.'),
      link('cta', 'Add on LINE', '#'),
    ]),
  },
};

export default descriptor;
