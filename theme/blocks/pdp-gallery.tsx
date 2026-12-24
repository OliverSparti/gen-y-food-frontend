// block-fnb-pdp-gallery — the PDP image gallery (main image + thumbnail strip).
// Decomposed per-element atom. Reads the shared active-image state from the
// selection store and OWNS the active-image writes (incl. reset when the selected
// variant changes), so the variant atom drives the displayed image and the cart
// thumbnail. Markup is verbatim from the monolith's gallery column.
import { useEffect, useRef } from 'react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { pickCommerceFields } from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { useFnbPdpProduct, useFnbPdpSelection } from '../sections/useFnbPdpData';
import { useFnbT } from '../lib/i18n';
import type { FnbBlockDescriptor } from './_fnbkit';

function BlockFnbPdpGallery({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const core = useFnbPdpProduct(component, brand);
  const sel = useFnbPdpSelection(core);
  const { galleryImgs, heroImg, selectedVariant, selectedOffer, state, actions } = sel;
  const { title } = core;
  const t = useFnbT();

  // Reset to the first image when the selected unit/pack changes; otherwise clamp
  // the active index into the (possibly shorter) new image set.
  const galleryActiveForOffer = useRef<string | undefined>(undefined);
  useEffect(() => {
    const id = selectedOffer?.key ?? selectedVariant?.id;
    if (id !== galleryActiveForOffer.current) {
      galleryActiveForOffer.current = id;
      actions.setActiveImg(0);
      return;
    }
    actions.setActiveImg(galleryImgs.length ? Math.min(state.activeImg, galleryImgs.length - 1) : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOffer?.key, selectedVariant?.id, galleryImgs.length]);

  return (
    <div className="md:sticky md:top-24 md:self-start">
      <div className="aspect-square overflow-hidden rounded-3xl bg-muted shadow-md">{heroImg && <img src={heroImg} alt={title} className="h-full w-full object-cover" />}</div>
      {galleryImgs.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2.5">
          {galleryImgs.slice(0, 5).map((src, i) => (
            <button key={i} type="button" onClick={() => actions.setActiveImg(i)} aria-label={`${t('pdp.imageN')} ${i + 1}`}
              className={`h-16 w-16 overflow-hidden rounded-xl bg-muted transition-shadow active:scale-95 motion-reduce:transition-none ${state.activeImg === i ? 'shadow-[inset_0_0_0_2px] shadow-primary' : 'shadow-[inset_0_0_0_1.5px] shadow-border hover:shadow-primary'}`}>
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-pdp-gallery',
  name: 'Gallery',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'PDP image gallery: main image + thumbnail strip. Live product / editor-override images.',
  tags: ['pdp', 'gallery', 'gen-y-food'],
  fields: [
    // Live product data this atom edits (source:'product'): the image gallery.
    ...pickCommerceFields('p_gallery'),
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-pdp-gallery', component: BlockFnbPdpGallery, schema };
export default descriptor;
