// Renders an admin-authored product description. The RichTextEditor stores HTML
// for some products (`<p>…</p>`) and plain multi-line text for others. Rendering
// the value as a JSX text child printed the raw tags on the storefront for the
// HTML ones ("code balises"). Detect markup and render accordingly: HTML → the
// shared `.sparti-rich` block (styled in the master theme), plain → keep literal
// newlines. `data-edit-field` and other props flow to the wrapper so the visual
// builder's click-to-edit binding is preserved.
import * as React from 'react';

const HTML_TAG_RE = /<\/?[a-z][^>]*>/i;

export function descriptionHasHtml(value: string): boolean {
  return HTML_TAG_RE.test(value);
}

type Props = React.HTMLAttributes<HTMLDivElement> & { value: string; className?: string };

export function ProductDescription({ value, className, ...rest }: Props) {
  const cls = (extra: string) => [extra, className].filter(Boolean).join(' ');
  if (descriptionHasHtml(value)) {
    return (
      <div
        className={cls('sparti-rich')}
        dangerouslySetInnerHTML={{ __html: value }}
        {...rest}
      />
    );
  }
  return (
    <div className={cls('whitespace-pre-line')} {...rest}>
      {value}
    </div>
  );
}
