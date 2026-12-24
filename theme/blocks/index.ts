// FnB Store composition blocks — aggregator.
//
// Every `blocks/<name>.tsx` default-exports a `FnbBlockDescriptor` (a bare
// `block-fnb-*` component + its schema + a Section/Container preset). This module
// globs them ALL into the three registry contracts + the preset list, so adding
// a converted section = dropping one file in this folder (no central edit). The
// gen-y-food `registry.ts` merges these into its component/schema maps and
// re-exports the presets; the central theme registry then aggregates them.
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { SectionPreset } from '@sparti/site-engine/features/cms/themes/registry';
import type { FnbBlockComponent, FnbBlockDescriptor } from './_fnbkit';

const modules = import.meta.glob<{ default: FnbBlockDescriptor }>('./*.tsx', { eager: true });
const descriptors: FnbBlockDescriptor[] = Object.values(modules)
  .map((m) => m.default)
  .filter((d): d is FnbBlockDescriptor => !!d && typeof d.id === 'string');

export const FNB_STORE_BLOCK_REGISTRY: Record<string, FnbBlockComponent> =
  Object.fromEntries(descriptors.map((d) => [d.id, d.component]));

export const FNB_STORE_BLOCK_SCHEMAS: Record<string, SectionSchema> =
  Object.fromEntries(descriptors.map((d) => [d.id, d.schema]));

export const FNB_STORE_BLOCK_PRESETS: SectionPreset[] = descriptors
  .map((d) => d.preset)
  .filter((p): p is SectionPreset => !!p);

// Convenience: build a preset tree by its block id (used when rebuilding the
// gen-y-food page bodies so the page order is independent of glob order).
export function fnbPresetTreeById(presetId: string): ComponentSchema | null {
  return descriptors.find((d) => d.preset?.id === presetId)?.preset.build() ?? null;
}
