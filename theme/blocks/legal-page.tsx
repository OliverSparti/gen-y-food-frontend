// block-fnb-legal-page — long-form terms / privacy article for Gen Y Food.
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import { getArray, getEntryField, getText, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { sanitizeBlockRichHtml } from '@sparti/site-engine/lib/sanitizeRichHtml';
import { type FnbBlockDescriptor, arr, txt, wrapBlock } from './_fnbkit';

function sectionBody(s: unknown): string {
  const html = getEntryField(s, 'body');
  if (html && html.trim()) return sanitizeBlockRichHtml(html);
  const row = s as { items?: unknown[]; body?: unknown };
  const legacy: unknown[] = Array.isArray(row?.items)
    ? ((row.items.find((c: { key?: string }) => (c?.key ?? '').toLowerCase() === 'body') as { items?: unknown[] } | undefined)?.items ?? [])
    : Array.isArray(row?.body)
      ? row.body
      : [];
  return sanitizeBlockRichHtml(
    legacy
      .map((p) => (typeof p === 'string' ? p : (p as { content?: string; text?: string })?.content ?? (p as { text?: string })?.text ?? ''))
      .filter(Boolean)
      .map((p) => `<p>${p}</p>`)
      .join(''),
  );
}

function BlockFnbLegalPage({ component }: { component: ComponentSchema }) {
  const items = itemsOf(component);
  const title = getText(items, 'title');
  const lastUpdated = getText(items, 'last_updated');
  const sections = getArray(items, 'sections');

  return (
    <div className="bg-background py-16 md:py-20">
      <article className="mx-auto max-w-3xl px-4 md:px-8">
        {title && (
          <h1 data-edit-field="title" className="mb-3 font-headline text-3xl font-extrabold text-foreground md:text-4xl">
            {title}
          </h1>
        )}
        {lastUpdated && (
          <p data-edit-field="last_updated" className="mb-10 text-sm text-muted-foreground">
            {lastUpdated}
          </p>
        )}
        <div data-edit-field="sections" className="space-y-10">
          {sections.map((s, i) => {
            const heading = getEntryField(s, 'heading') || getEntryField(s, 'title');
            const body = sectionBody(s);
            return (
              <div key={i}>
                {heading && <h2 className="mb-3 font-headline text-xl font-bold text-foreground">{heading}</h2>}
                {body && (
                  <div
                    className="space-y-4 text-base leading-relaxed text-foreground/85 sparti-rich [&_a]:text-primary [&_a]:underline"
                    dangerouslySetInnerHTML={{ __html: body }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </article>
    </div>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-legal-page',
  name: 'FnB Legal Page',
  category: 'FnB Store',
  description: 'Long-form terms page with title, last-updated date, and heading + rich-text sections.',
  tags: ['legal', 'terms', 'fnb'],
  theme: 'gen-y-food',
  fields: [
    { name: 'title', kind: 'text', label: 'Page title', translatable: true, default: '' },
    { name: 'last_updated', kind: 'text', label: 'Last updated', translatable: true, default: '' },
    {
      name: 'sections',
      kind: 'list',
      label: 'Sections',
      itemSchema: [
        { name: 'heading', kind: 'text', label: 'Heading', translatable: true, default: '' },
        { name: 'body', kind: 'richtext', label: 'Body', translatable: true, default: '' },
      ],
      default: [],
      min: 1,
    },
  ],
};

const descriptor: FnbBlockDescriptor = {
  id: 'block-fnb-legal-page',
  component: BlockFnbLegalPage,
  schema,
  preset: {
    id: 'fnb-preset-legal-page',
    label: 'Legal Page',
    category: 'FnB Store',
    description: 'Terms or privacy article — title, date, stacked heading + body sections.',
    build: () => wrapBlock('Legal Page', 'block-fnb-legal-page', [
      txt('title', 'Terms & Conditions'),
      txt('last_updated', 'Last updated: September 2026'),
      arr('sections', [
        { heading: 'Agreement', body: '<p>By using this website you agree to these terms.</p>' },
      ]),
    ]),
  },
};

export default descriptor;
