// block-fnb-faq — an accordion of frequently asked questions, BARE composition
// block. Emits FAQPage structured data (JSON-LD) so search engines AND generative
// answer engines (GEO) can read the full Q&A. Every answer ships in the markup —
// the collapse is purely visual — so a crawler reads all answers whether or not a
// panel is expanded. gen-y-food-scoped — never the sparti-builder drawer.
import { useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getArray, getEntryField, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { FnbFaqSchema, FNB_FAQ_DEFAULTS } from '../sections/fnbFaq.schema';
import { type FnbBlockDescriptor, arr, txt, wrapBlock } from './_fnbkit';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

interface FaqEntry {
  question: string;
  answer: string;
}

function BlockFnbFaq({ component }: Props) {
  const items = itemsOf(component);
  const eyebrow = getText(items, 'eyebrow');
  const title = getText(items, 'title') || FNB_FAQ_DEFAULTS.title;
  const subtitle = getText(items, 'subtitle');

  const faqs: FaqEntry[] = getArray(items, 'faqs')
    .map((row) => ({
      question: getEntryField(row, 'question'),
      answer: getEntryField(row, 'answer'),
    }))
    .filter((f) => f.question && f.answer);

  // First item open by default — the section has visible content on load and the
  // rest are one tap away.
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId().replace(/[^a-z0-9]/gi, '');

  // FAQPage structured data — the core GEO / SEO payload. `<` is escaped so an
  // answer containing markup can't break out of the <script> block.
  const jsonLd = useMemo(
    () =>
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      }).replace(/</g, '\\u003c'),
    [faqs],
  );

  return (
    <div id="faq" className="mx-auto w-full max-w-3xl px-4 py-14 md:px-8 md:py-20">
      {faqs.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      )}

      <div className="mb-10 text-center md:mb-12">
        {eyebrow && (
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</span>
        )}
        <h2 className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">{subtitle}</p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          const panelId = `${baseId}-faq-panel-${i}`;
          const btnId = `${baseId}-faq-btn-${i}`;
          return (
            <div
              key={i}
              className={`overflow-hidden rounded-2xl border bg-card transition-colors ${
                isOpen ? 'border-primary/50' : 'border-border'
              }`}
            >
              <h3 className="m-0">
                <button
                  id={btnId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left md:px-6"
                >
                  <span className="text-base font-bold text-foreground md:text-lg">{f.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 text-primary transition-transform duration-300 ease-out motion-reduce:transition-none ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={btnId}
                className="grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none"
                style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
              >
                <div className="overflow-hidden">
                  <p className="px-5 pb-6 text-sm leading-relaxed text-muted-foreground md:px-6 md:text-base">
                    {f.answer}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-faq',
  component: BlockFnbFaq,
  schema: FnbFaqSchema,
  preset: {
    id: 'fnb-preset-faq',
    label: 'FAQ',
    category: 'FnB Store',
    description:
      'Accordion of frequently asked questions. Emits FAQPage structured data (JSON-LD) for SEO and AI answer engines (GEO). Great for adding keyword-rich, factual text to a page.',
    build: () =>
      wrapBlock('FAQ', 'block-fnb-faq', [
        txt('eyebrow', FNB_FAQ_DEFAULTS.eyebrow),
        txt('title', FNB_FAQ_DEFAULTS.title),
        txt('subtitle', FNB_FAQ_DEFAULTS.subtitle),
        arr('faqs', FNB_FAQ_DEFAULTS.faqs as unknown as Array<Record<string, unknown>>),
      ]),
  },
};

export default descriptor;
