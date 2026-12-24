// block-fnb-categories — the FnB category bento, BARE composition block.
// Identical render to legacy `fnb-categories`; outer `<section>` → `<div>`, every
// token + hook kept verbatim. gen-y-food-scoped — never the sparti-builder drawer.
import { ArrowRight } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getArray, getEntryField, getEntryImageSrc, getButton, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { useCategoryHrefRebase } from '@sparti/site-engine/features/cms/themes/shared/categoryLinks';
import { FnbCategoriesSchema } from '../sections/fnbStore.schema';
import { type FnbBlockDescriptor, arr, link, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

function SectionHead({ eyebrow, title }: { eyebrow?: string; title?: string }) {
  if (!eyebrow && !title) return null;
  return (
    <div className="mb-8">
      {eyebrow && <span data-edit-field="eyebrow" className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</span>}
      {title && <h2 data-edit-field="title" className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{title}</h2>}
    </div>
  );
}

function BlockFnbCategories({ component, brand }: Props) {
  const items = itemsOf(component);
  const resolve = useResolveLink();
  const { brandId: ctxBrandId } = usePageContext();
  // Category links rebase onto the commerce archive's CURRENT slug at render
  // time — renaming the shop page re-points every card automatically.
  const rebase = useCategoryHrefRebase(brand?.id ?? ctxBrandId ?? null);
  const cats = getArray(items, 'items').map((e) => ({
    image: getEntryImageSrc(e, ['image', 'src']),
    label: getEntryField(e, 'label'),
    caption: getEntryField(e, 'caption'),
    count: getEntryField(e, 'count'),
    href: rebase(getEntryField(e, 'href') || '/store'),
  })).filter((c) => c.label);
  const viewAll = getButton(items, ['view_all']);
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-14 md:px-8 md:py-20">
      <div className="mb-8 flex items-end justify-between gap-4">
        <SectionHead eyebrow={getText(items, 'eyebrow')} title={getText(items, 'title')} />
        {viewAll?.content && (
          <a href={resolve(viewAll.link)} className="group inline-flex items-center gap-1.5 font-bold text-primary">
            {viewAll.content}
            <ArrowRight className="h-[18px] w-[18px] transition-transform group-hover:translate-x-1" />
          </a>
        )}
      </div>
      <div className="grid auto-rows-[180px] grid-cols-2 gap-4 md:grid-cols-4 md:auto-rows-[200px]">
        {cats.map((c, i) => (
          <a key={i} href={resolve(c.href)}
             className={`group relative isolate flex items-end overflow-hidden rounded-2xl p-5 text-on-media ${i === 0 ? 'col-span-2 row-span-2' : ''} ${i === cats.length - 1 && cats.length > 4 ? 'col-span-2' : ''}`}>
            {c.image
              ? <img src={c.image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
              : <span className="absolute inset-0 -z-20 bg-muted" />}
            <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-foreground/75 to-foreground/0" />
            <div>
              {c.caption && <div className="text-[0.78rem] font-bold uppercase tracking-[0.16em] text-on-media/80">{c.caption}</div>}
              <h3 className="font-headline text-xl font-bold text-on-media">{c.label}</h3>
              {c.count && <div className="text-sm text-on-media/80">{c.count}</div>}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-categories',
  component: BlockFnbCategories,
  schema: FnbCategoriesSchema,
  preset: {
    id: 'fnb-preset-categories',
    label: 'Category Grid',
    category: 'FnB Store',
    description: 'Bento grid of shoppable categories (first tile is featured).',
    build: () => wrapBlock('Category Grid', 'block-fnb-categories', [
      txt('eyebrow', 'Shop by category'),
      txt('title', 'Everything Japanese'),
      link('view_all', 'View all', '/store'),
      // Path-style category URLs — served by the shop page marked as the
      // commerce archive (resolve-tenant-page SHOP ARCHIVE branch). The legacy
      // `?categoryId=pcat_…` form still works but new content uses handles.
      arr('items', [
        { image: '', label: 'ปลาแซลม่อน', caption: 'SALMON', count: '15 รายการ', href: '/store/salmon-ปลาแซลม-อน' },
        { image: '', label: 'อาหารทะเลปรุงรส', caption: 'SEASONED SEAFOODS', count: '29 รายการ', href: '/store/seasoned-seafoods-อาหารทะเลปร-งรส' },
        { image: '', label: 'สาหร่ายญี่ปุ่น', caption: 'NORI', count: '15 รายการ', href: '/store/nori-สาหร-าย' },
        { image: '', label: 'เมนูทานเล่น', caption: 'APPETIZERS', count: '39 รายการ', href: '/store/appetizers-เมน-ทานเล-น' },
      ]),
    ]),
  },
};

export default descriptor;
