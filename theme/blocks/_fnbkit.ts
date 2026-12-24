// FnB Store — composition kit (shared by every block descriptor).
//
// Gen Y Food's live `gen-y-food` theme is being converted to the Puck COMPOSITION
// model (faithful per-brand WRAP pattern, SPARTI_BUILDER_MIGRATION §9): every
// marketing section becomes a Section → Container tree whose leaf is a BARE
// `block-fnb-*` atom (this brand's own blocks — NOT the sparti-builder
// `block-sb-*` drawer). The wrap is structural only: the block keeps its own
// `bg-*` band + inner max-width container + every hook + `data-edit-field`, so
// the look is byte-for-byte identical to the legacy flat `fnb-*` section.
// Each descriptor file under `blocks/` default-exports a `FnbBlockDescriptor`;
// `blocks/index.ts` globs them into the three registry contracts + the presets.
//
// This module is globbed into the live bundle via the theme registry, so it must
// stay free of the Puck editor field stack — it hand-builds `items[]` in the
// canonical layout_json storage shape (mirroring `schemaBridge.propsToItems`),
// exactly like the sparti-builder presets.
import type { ComponentType } from 'react';
import type { ComponentSchema, SchemaItem } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { SectionPreset } from '@sparti/site-engine/features/cms/themes/registry';

export type FnbBlockComponent = ComponentType<{ component: ComponentSchema; brand?: BrandDesignRow | null }>;

/** One converted FnB section: a bare block + its schema + the Section/Container
 *  preset that frames it. Default-export one per file. */
export interface FnbBlockDescriptor {
  /** `block-fnb-<name>` — the bare leaf component's registry id. */
  id: string;
  component: FnbBlockComponent;
  schema: SectionSchema;
  /** The Section/Container preset that frames this block in the "+" picker.
   *  Optional: a decomposed section ships one umbrella preset on its root
   *  descriptor and leaves the per-element atom descriptors preset-less (they
   *  are inserted by the preset tree, not offered as standalone sections). */
  preset?: SectionPreset;
}

// ── Canonical item builders (mirror schemaBridge.propsToItems output) ─────────
export const txt = (key: string, value: string | number): SchemaItem =>
  ({ key, type: 'text', value: String(value) } as unknown as SchemaItem);
export const rich = (key: string, value: string): SchemaItem =>
  ({ key, type: 'richtext', value } as unknown as SchemaItem);
export const link = (key: string, content: string, href: string): SchemaItem =>
  ({ key, type: 'button', content, link: href } as unknown as SchemaItem);
export const bool = (key: string, value: boolean): SchemaItem =>
  ({ key, type: 'boolean', value: String(value) } as unknown as SchemaItem);
export const arr = (key: string, rows: Array<Record<string, unknown>>): SchemaItem =>
  ({ key, type: 'array', value: rows } as unknown as SchemaItem);
export const img = (key: string, src = ''): SchemaItem =>
  ({ key, type: 'image', src } as unknown as SchemaItem);

// ── Structural builders (Section → Container → Columns) ───────────────────────
const controls = (c: Record<string, string>): SchemaItem[] =>
  Object.entries(c).map(([key, value]) => txt(key, value));
export const section = (c: Record<string, string>, children: ComponentSchema[]): ComponentSchema =>
  ({ type: 'sparti-section', items: controls(c), children });
export const container = (c: Record<string, string>, children: ComponentSchema[]): ComponentSchema =>
  ({ type: 'sparti-container', items: controls(c), children });
export const columns = (c: Record<string, string>, slots: Record<string, ComponentSchema[]>): ComponentSchema =>
  ({ type: 'sparti-columns', items: controls(c), slots });
export const atom = (type: string, items: SchemaItem[]): ComponentSchema => ({ type, items });
export const named = (name: string, node: ComponentSchema): ComponentSchema => ({ ...node, name });

/** A faithful "one bespoke block per section" preset: structural Section →
 *  Container wrappers (no visual change — the block keeps its own bg + width)
 *  framing the bare `block-fnb-<name>` so the page is a real composition tree. */
export const wrapBlock = (
  name: string,
  blockId: string,
  items: SchemaItem[],
): ComponentSchema =>
  named(name, section({ padY: 'none', padX: 'none' }, [
    container({ maxw: 'full', padX: 'none' }, [atom(blockId, items)]),
  ]));
