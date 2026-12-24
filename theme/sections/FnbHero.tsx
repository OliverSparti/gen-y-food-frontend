// The hero has ONE implementation, the composition block (../blocks/hero.tsx).
// The legacy `fnb-hero` id renders it through this name.
// 2026-11-18, operator decision: the block replaced the old always-dark hero.
// The block is light unless the page sets `dark_variant`, and in light mode it
// shows one button. A page that should keep the dark look sets `dark_variant`.
import descriptor from '../blocks/hero';

export const FnbHero = descriptor.component;
