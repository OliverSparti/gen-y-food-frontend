// gen-y-food · per-language typography normalization.
//
// The theme's headings/labels are authored with Latin-tuned utilities —
// `.font-headline` resolves to Space Grotesk (an angular, Latin-only geometric
// display face), plus negative letter-spacing (`tracking-tight`), positive
// tracking on eyebrows (`uppercase tracking-[…]`) and very tight line-heights.
// That styling suits neither script cleanly, so we correct per render language:
//
// THAI (default / `th`) — Thai (Prompt/Sarabun) is a NON-SPACED script that
// stacks tone marks above and upper/lower vowels around the baseline, so:
//   • any letter-spacing pulls base consonants into — or spreads them from —
//     their combining marks (the cramped "หมวดหมู่ / สินค้าทั้งหมด" look), and
//   • tight leading crowds/clips the stacked marks on multi-line headings.
// → normalize spacing and give the marks room.
//
// ENGLISH (`en`) — Space Grotesk reads angular/technical next to the soft,
// rounded Thai render, so the two languages felt like different brands. Swap
// the heading face to Fredoka (a rounded, bold geometric display font,
// self-hosted via @fontsource-variable in src/index.css) so English headings
// read soft + bold, matching the Thai side. Latin-only, so any Latin words on
// a mixed heading pick it up while Thai glyphs fall back down the stack.
//
// Scoping (both variants): `.sparti-master-preview` wins on specificity for
// in-page content; the bare-class rules win on source order (this <style>
// mounts in <body>, after the head Tailwind sheet) for the portaled dialogs —
// cart, search, quick-view, newsletter, category sheet — which render outside
// that wrapper. One `<style>` per page via the header.
import { usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { isFnbEnglish } from './i18n';

const THAI_TYPE_CSS = `
.sparti-master-preview .font-headline,.font-headline,
.sparti-master-preview h1,.sparti-master-preview h2,.sparti-master-preview h3,.sparti-master-preview h4,
.sparti-master-preview .uppercase,.uppercase{letter-spacing:normal}
.sparti-master-preview .font-headline,.font-headline{line-height:1.32}
.sparti-master-preview .leading-snug,.leading-snug{line-height:1.5}
`;

const EN_ROUNDED_HEADLINE = `'Fredoka Variable','Fredoka','Prompt',ui-rounded,ui-sans-serif,system-ui,sans-serif`;
const ENGLISH_TYPE_CSS = `
.sparti-master-preview .font-headline,.font-headline{font-family:${EN_ROUNDED_HEADLINE};letter-spacing:-.01em}
`;

/** Injects language-appropriate typography for the gen-y-food storefront. */
export function FnbTypeStyle() {
  const { langCode } = usePageContext();
  const english = isFnbEnglish(langCode);
  return (
    <style data-fnb-typography={english ? 'en' : 'th'}>
      {english ? ENGLISH_TYPE_CSS : THAI_TYPE_CSS}
    </style>
  );
}
