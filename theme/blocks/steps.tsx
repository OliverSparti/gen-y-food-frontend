// block-fnb-steps — the FnB "How it works" explainer, BARE composition block.
// Identical render to legacy `fnb-steps`; outer `<section>` → `<div>`, every token
// + hook kept verbatim. gen-y-food-scoped — never the sparti-builder drawer.
import type { ComponentType } from 'react';
import { Truck, ShieldCheck, CreditCard, MessageCircle, Leaf, Clock, Star, Gift, ChefHat, ShoppingBasket, Home, MapPin } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getArray, getEntryField, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { FnbStepsSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

const ICON_MAP: Record<string, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  truck: Truck, shield: ShieldCheck, card: CreditCard, chat: MessageCircle, leaf: Leaf,
  clock: Clock, star: Star, gift: Gift, chef: ChefHat, basket: ShoppingBasket, home: Home, pin: MapPin,
};
const Icon = ({ name, className }: { name: string; className?: string }) => {
  const C = ICON_MAP[name] || Leaf;
  return <C className={className} strokeWidth={2} />;
};

function SectionHead({ eyebrow, title, center }: { eyebrow?: string; title?: string; center?: boolean }) {
  if (!eyebrow && !title) return null;
  return (
    <div className={`mb-8 md:mb-12 ${center ? 'mx-auto max-w-2xl text-center' : ''}`}>
      {eyebrow && <span data-edit-field="eyebrow" className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</span>}
      {title && <h2 data-edit-field="title" className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{title}</h2>}
    </div>
  );
}

function BlockFnbSteps({ component }: Props) {
  const items = itemsOf(component);
  const steps = getArray(items, 'steps').map((e) => ({
    icon: getEntryField(e, 'icon') || 'basket',
    title: getEntryField(e, 'title'),
    body: getEntryField(e, 'body'),
  })).filter((s) => s.title);
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-14 md:px-8 md:py-20">
      <SectionHead eyebrow={getText(items, 'eyebrow')} title={getText(items, 'title')} center />
      <div className="grid gap-8 md:grid-cols-3">
        {steps.map((s, i) => (
          <div key={i} className="group text-center transition-transform duration-200 ease-out hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none">
            <span className="mx-auto mb-5 grid h-[72px] w-[72px] place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition-shadow duration-200 ease-out group-hover:shadow-lg motion-reduce:transition-none">
              <Icon name={s.icon} className="h-8 w-8" />
            </span>
            <h3 className="font-headline text-xl font-bold text-foreground">{s.title}</h3>
            {s.body && <p className="mx-auto mt-1.5 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">{s.body}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-steps',
  component: BlockFnbSteps,
  schema: FnbStepsSchema,
  preset: {
    id: 'fnb-preset-steps',
    label: 'How It Works',
    category: 'FnB Store',
    description: 'Three-step ordering explainer.',
    build: () => wrapBlock('How It Works', 'block-fnb-steps', [
      txt('eyebrow', 'Easy in 3 steps'),
      txt('title', 'Order easy, get it fresh'),
      arr('steps', [
        { icon: 'basket', title: 'Choose ingredients', body: 'Pick sushi, sashimi and seasonings from the curated menu.' },
        { icon: 'card', title: 'Order online', body: 'Pay easily with PromptPay, e-wallet or card.' },
        { icon: 'home', title: 'Get it home', body: 'We deliver to your door with updates on every step.' },
      ]),
    ]),
  },
};

export default descriptor;
