// block-fnb-delivery — the FnB delivery teaser, BARE composition block.
// gen-y-food-scoped — never the sparti-builder drawer.
//
// CTA uses the brand PRIMARY (orange) — the site's one primary-action colour —
// not the near-black `foreground` it used before, which stranded a lone black
// button in a sea of orange CTAs. Zone chips get a staggered rise on entry;
// the reveal is additive (base state is fully visible, motion only adds the
// rise) so SSR / reduced-motion / headless renders never ship the chips hidden.
import { MapPin, ArrowRight } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getArray, getEntryField, getButton, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { FnbDeliverySchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, link, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

// Base style stays visible; `.fnb-rise` only ADDS the entrance, and reduced
// motion drops it entirely — so the chips are never gated behind a class that
// might not fire (headless render, hidden tab).
const FNB_DELIVERY_MOTION = `
@keyframes fnbRise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.fnb-rise { animation: fnbRise .56s cubic-bezier(.23, 1, .32, 1) both; }
@media (prefers-reduced-motion: reduce) { .fnb-rise { animation: none; } }
`;

function BlockFnbDelivery({ component }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const cta = getButton(items, ['cta']);
  const zones = getArray(items, 'zones').map((e) => getEntryField(e, 'label')).filter(Boolean);
  const eyebrow = getText(items, 'eyebrow');
  const title = getText(items, 'title');
  const body = getText(items, 'body');
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <style>{FNB_DELIVERY_MOTION}</style>
      <div className="relative grid items-center gap-8 overflow-hidden rounded-3xl bg-muted p-8 ring-1 ring-border/60 md:grid-cols-[minmax(0,1fr)_auto] md:p-12">
        <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-primary/[0.07] blur-3xl" />
        <div className="relative">
          {eyebrow && (
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary" />
              {eyebrow}
            </span>
          )}
          <h2 className="mt-3 text-balance font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{title}</h2>
          {body && <p className="mt-3 max-w-[48ch] text-base leading-relaxed text-muted-foreground">{body}</p>}
          {zones.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {zones.map((z, i) => (
                <span key={i} style={{ animationDelay: `${60 + i * 55}ms` }}
                  className="fnb-rise inline-flex items-center gap-1.5 rounded-full bg-background px-3.5 py-1.5 text-sm font-semibold text-foreground/80 shadow-sm ring-1 ring-border/50">
                  <MapPin className="h-3.5 w-3.5 text-primary" strokeWidth={2.5} />
                  {z}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="md:justify-self-end">
          {cta?.content && (
            <a href={resolve(cta.link)}
               className="group inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              {cta.content}
              <ArrowRight className="h-[18px] w-[18px] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1 motion-reduce:transition-none" strokeWidth={2.75} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-delivery',
  component: BlockFnbDelivery,
  schema: FnbDeliverySchema,
  preset: {
    id: 'fnb-preset-delivery',
    label: 'Delivery Teaser',
    category: 'FnB Store',
    description: 'Delivery-coverage teaser with zone chips and CTA.',
    build: () => wrapBlock('Delivery Teaser', 'block-fnb-delivery', [
      txt('eyebrow', 'Nationwide delivery'),
      txt('title', 'We deliver to 20+ provinces'),
      txt('body', 'Choose your delivery day by zone. Free shipping on orders over $30, with real-time tracking.'),
      link('cta', 'Check your delivery day', '/store'),
      arr('zones', [
        { label: 'Bangkok' }, { label: 'Nonthaburi' }, { label: 'Samut Prakan' },
        { label: 'Chonburi' }, { label: 'Rayong' }, { label: '+ more' },
      ]),
    ]),
  },
};

export default descriptor;
