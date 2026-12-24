// block-fnb-usp — the FnB USP strip, converted to a BARE composition block.
// Identical render to the legacy `fnb-usp` section; outer `<section>` → `<div>`,
// every token + hook kept verbatim. gen-y-food-scoped — never the sparti-builder drawer.
import type { ComponentType } from 'react';
import { Truck, ShieldCheck, CreditCard, MessageCircle, Leaf, Clock, Star, Gift, ChefHat, ShoppingBasket, Home, MapPin } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getArray, getEntryField, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { FnbUspSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, wrapBlock } from './_fnbkit';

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

function BlockFnbUsp({ component }: Props) {
  const items = itemsOf(component);
  const usps = getArray(items, 'items').map((e) => ({
    icon: getEntryField(e, 'icon') || 'leaf',
    title: getEntryField(e, 'title'),
    subtitle: getEntryField(e, 'subtitle'),
  })).filter((u) => u.title);
  if (!usps.length) return null;
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {usps.map((u, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-primary">
              <Icon name={u.icon} className="h-[22px] w-[22px]" />
            </span>
            <div>
              <div className="text-sm font-bold text-foreground">{u.title}</div>
              {u.subtitle && <div className="text-xs text-muted-foreground">{u.subtitle}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-usp',
  component: BlockFnbUsp,
  schema: FnbUspSchema,
  preset: {
    id: 'fnb-preset-usp',
    label: 'USP Strip',
    category: 'FnB Store',
    description: 'Row of trust / benefit items with icons.',
    build: () => wrapBlock('USP Strip', 'block-fnb-usp', [
      arr('items', [
        { icon: 'truck', title: 'Free over $30', subtitle: 'Nationwide delivery' },
        { icon: 'leaf', title: 'Hand-picked fresh', subtitle: 'Restaurant quality' },
        { icon: 'card', title: 'Secure payment', subtitle: 'PromptPay · cards' },
        { icon: 'chat', title: 'Order updates', subtitle: 'On every step' },
      ]),
    ]),
  },
};

export default descriptor;
