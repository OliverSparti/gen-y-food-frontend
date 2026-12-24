// Every section here has ONE implementation, its composition block
// (../blocks/<name>.tsx). The legacy `fnb-*` ids in registry.ts render the
// block through these names.
// 2026-11-18: usp, steps, feature and story were identical to their blocks.
// Categories, delivery and cta had drifted (heading spacing, a redesigned
// delivery teaser, a LINE link fallback on the cta); the operator chose the
// block versions, so the legacy copies were removed.
import uspBlock from '../blocks/usp';
import stepsBlock from '../blocks/steps';
import featureBlock from '../blocks/feature';
import storyBlock from '../blocks/story';
import categoriesBlock from '../blocks/categories';
import deliveryBlock from '../blocks/delivery';
import ctaBlock from '../blocks/cta';

export const FnbUsp = uspBlock.component;
export const FnbSteps = stepsBlock.component;
export const FnbFeature = featureBlock.component;
export const FnbStory = storyBlock.component;
export const FnbCategories = categoriesBlock.component;
export const FnbDelivery = deliveryBlock.component;
export const FnbCta = ctaBlock.component;
