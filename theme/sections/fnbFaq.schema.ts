/**
 * FnB Store — FAQ section schema + defaults (pure, no React).
 *
 * Every copy field is `translatable: true` so a TH brand and an EN brand render
 * the same accordion. The block emits FAQPage JSON-LD (GEO / SEO) — see
 * `../blocks/faq.tsx`. Defaults are neutral English placeholders for the editor;
 * real per-brand, per-language copy lives in the page `layout_json`.
 */
import type { FieldDef, SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';

const text = (name: string, label: string, def = ''): FieldDef =>
  ({ name, kind: 'text', label, translatable: true, default: def });
const longtext = (name: string, label: string, def = ''): FieldDef =>
  ({ name, kind: 'longtext', label, translatable: true, default: def });

export const FNB_FAQ_DEFAULTS = {
  eyebrow: 'FAQ',
  title: 'Frequently asked questions',
  subtitle: '',
  faqs: [
    { question: 'What do you sell?', answer: 'A short, factual answer that answer engines can quote.' },
    { question: 'Where do you deliver?', answer: 'A short, factual answer that answer engines can quote.' },
  ],
} as const;

export const FnbFaqSchema: SectionSchema = {
  id: 'block-fnb-faq',
  name: 'FAQ',
  category: 'Content',
  theme: 'gen-y-food',
  description:
    'Accordion of frequently asked questions. Emits FAQPage structured data (JSON-LD) for SEO and AI answer engines (GEO). Great for adding keyword-rich, factual text to a page.',
  tags: ['faq', 'accordion', 'seo', 'geo', 'fnb'],
  fields: [
    text('eyebrow', 'Eyebrow', FNB_FAQ_DEFAULTS.eyebrow),
    text('title', 'Title', FNB_FAQ_DEFAULTS.title),
    longtext('subtitle', 'Subtitle', FNB_FAQ_DEFAULTS.subtitle),
    {
      name: 'faqs',
      kind: 'list',
      label: 'Questions',
      help: 'Each question + answer is added to the page text and to FAQPage structured data (helps SEO + AI answers).',
      itemSchema: [
        text('question', 'Question'),
        longtext('answer', 'Answer'),
      ],
      default: FNB_FAQ_DEFAULTS.faqs as unknown as never,
    },
  ],
};
