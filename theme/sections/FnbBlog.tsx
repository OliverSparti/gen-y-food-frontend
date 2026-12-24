/**
 * FnB Store — blog sections.
 *
 * fnb-blog-list  : archive grid; fetches published posts for the brand, with
 *                  optional landing_slug filter for multi-blog brands.
 * fnb-blog-post  : post page template — self-fetches blog_posts by URL slug
 *                  (SEO automation writes the table, not layout_json).
 */
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, User } from 'lucide-react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getText, getImageUrl, getBoolean, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { useResolveLink, usePageContext, readEditorPost } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { publicSelect } from '@sparti/site-engine/integrations/sparti-api/publicData';
import { sanitizeBlockRichHtml } from '@sparti/site-engine/lib/sanitizeRichHtml';
import { useFnbT, isFnbEnglish } from '../lib/i18n';

interface Props {
  component: ComponentSchema;
  brand?: BrandDesignRow | null;
}

// ── Shared helpers ────────────────────────────────────────────────────────────
function formatDate(iso: string | null, en: boolean): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(en ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
}

interface PostRow {
  id: string;
  title: string | null;
  slug: string | null;
  excerpt: string | null;
  featured_image: string | null;
  published_at: string | null;
  landing_slug: string | null;
  category: string | null;
}

interface DetailRow {
  id: string;
  title: string | null;
  slug: string | null;
  excerpt: string | null;
  content: string | null;
  featured_image: string | null;
  published_at: string | null;
  published_date: string | null;
  author: string | null;
}

const TEMPLATE_TITLES = new Set(['ชื่อบทความ', 'Post title', 'Your Post Title Goes Here']);

function normalizeSlug(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/^\/+/, '').replace(/\/+$/, '');
}

function usePostSlug(): string | null {
  const { pathname } = useLocation();
  const segs = pathname.split(/[?#]/)[0].split('/').filter(Boolean);
  if (!segs.length) return null;
  const last = normalizeSlug(decodeURIComponent(segs[segs.length - 1] ?? ''));
  if (!last || last === 'blog' || last === ':slug') return null;
  return last;
}

function itemBody(items: ReturnType<typeof itemsOf>): string {
  const raw = items.find((it: { key?: string }) => it.key === 'body');
  if (!raw) return '';
  return String((raw as { value?: string; content?: string }).value
    ?? (raw as { content?: string }).content
    ?? '');
}

// ── Blog list — archive grid ──────────────────────────────────────────────────
export function FnbBlogList({ component }: Props) {
  const items = itemsOf(component);
  const t = useFnbT();
  const eyebrow = getText(items, 'eyebrow') || t('blog.eyebrow');
  const title = getText(items, 'title') || t('blog.title');
  const subtitle = getText(items, 'subtitle') || '';
  const landingSlug = getText(items, 'landing_slug') || '';
  const showFeatured = getBoolean(items, 'show_featured_image', true);
  const resolve = useResolveLink();
  const { brandId, mode, langCode } = usePageContext();

  const { data: posts = [], isLoading } = useQuery<PostRow[]>({
    queryKey: ['fnb-blog-posts', brandId, landingSlug],
    enabled: !!brandId,
    staleTime: 60_000,
    queryFn: async () => {
      // The door serves no joins, so the landing slug (blog_layouts.slug) is
      // resolved client-side: read the brand's layouts once, then the posts.
      const [{ data: layouts }, { data, error }] = await Promise.all([
        publicSelect<{ id: string; slug: string | null }>('blog_layouts', {
          select: 'id, slug',
          eq: { brand_id: brandId! },
        }),
        publicSelect<PostRow>('blog_posts', {
          select: 'id, title, slug, excerpt, featured_image, published_at',
          eq: { brand_id: brandId!, status: 'published' },
          order: 'published_at.desc',
          limit: 48,
        }),
      ]);
      if (error) throw error;
      const landingByLayout = new Map((layouts ?? []).map((l) => [l.id, l.slug]));
      let rows = (data ?? []).map((p) => ({
        ...p,
        landing_slug: landingByLayout.get((p as { layout_id?: string }).layout_id ?? '') ?? null,
      })) as PostRow[];
      if (landingSlug) {
        const norm = landingSlug.replace(/^\//, '');
        rows = rows.filter((p) => (p.landing_slug ?? '').replace(/^\//, '') === norm);
      }
      return rows.slice(0, 12);
    },
  });

  const postHref = (post: PostRow): string => {
    if (mode === 'admin') return `/website/contents/${post.id}/view`;
    const base = (post.landing_slug ?? 'blog').replace(/^\//, '');
    return resolve(`/${base}/${post.slug ?? post.id}`);
  };

  // Demo skeleton cards while loading or when no posts yet
  const skeletons = Array.from({ length: 3 });

  return (
    <section data-edit-field="section" className="mx-auto max-w-[1240px] px-4 py-16 md:px-8 md:py-24">
      {/* Section head */}
      <div className="mx-auto mb-12 max-w-2xl text-center">
        {eyebrow && (
          <span data-edit-field="eyebrow"
            className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            {eyebrow}
          </span>
        )}
        <h2 data-edit-field="title"
          className="mt-2 font-headline text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
          {title}
        </h2>
        {subtitle && (
          <p data-edit-field="subtitle"
            className="mt-3 text-base leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>

      {/* Post grid */}
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {skeletons.map((_, i) => (
            <div key={i} className="animate-pulse rounded-3xl bg-muted">
              <div className="aspect-[4/3] rounded-t-3xl bg-muted-foreground/10" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-1/3 rounded-full bg-muted-foreground/15" />
                <div className="h-5 w-full rounded-full bg-muted-foreground/15" />
                <div className="h-4 w-4/5 rounded-full bg-muted-foreground/10" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          {t('blog.empty')}
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <a key={post.id} href={postHref(post)}
              className="group flex flex-col overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border/50 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:ring-border">
              {showFeatured && post.featured_image ? (
              <div className="aspect-[4/3] overflow-hidden bg-muted">
                <img src={post.featured_image} alt={post.title ?? ''}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" />
              </div>
              ) : null}

              {/* Card body */}
              <div className="flex flex-1 flex-col p-5">
                {post.category && (
                  <span className="mb-2 inline-flex self-start rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                    {post.category}
                  </span>
                )}
                <h3 className="font-headline text-lg font-extrabold leading-snug tracking-tight text-foreground line-clamp-2">
                  {post.title}
                </h3>
                {post.excerpt && (
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                    {post.excerpt}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {formatDate(post.published_at, isFnbEnglish(langCode))}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary transition-[gap] duration-150 group-hover:gap-1.5">
                    {t('blog.readMore')} <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

// ── Blog post — full page template (hero + body) ──────────────────────────────
export function FnbBlogPost({ component }: Props) {
  const items = itemsOf(component);
  const t = useFnbT();
  const { brandId, editorPostId, langCode, readPostById } = usePageContext();
  const slug = usePostSlug();
  const injectedTitle = getText(items, 'title');
  const injectedImage = getText(items, 'image') || getImageUrl(items, 'image');
  const injectedBody = itemBody(items);
  const injectedAuthor = getText(items, 'author');
  const injectedDate = getText(items, 'date');
  const eyebrow = getText(items, 'eyebrow') || '';
  const showMeta = getBoolean(items, 'show_meta', true);
  const showFeatured = getBoolean(items, 'show_featured_image', true);

  const { data: postBySlug } = useQuery<DetailRow | null>({
    queryKey: ['fnb-blog-post', brandId, slug],
    enabled: !!brandId && !!slug && !editorPostId,
    queryFn: async () => {
      const { data, error } = await publicSelect<DetailRow>('blog_posts', {
        select: 'id, title, slug, excerpt, content, featured_image, published_at, published_date, author',
        in: { status: ['published', 'live'] },
        eq: { brand_id: brandId! },
        limit: 256,
      });
      if (error) throw error;
      const n = normalizeSlug(slug);
      return ((data ?? []) as DetailRow[]).find((row) => normalizeSlug(row.slug) === n) ?? null;
    },
  });
  const { data: postById } = useQuery<DetailRow | null>({
    queryKey: ['fnb-blog-post-editor', editorPostId],
    enabled: !!editorPostId,
    queryFn: async () => {
      const { data, error } = await readEditorPost<DetailRow>(readPostById, editorPostId!, 'id, title, slug, excerpt, content, featured_image, published_at, published_date, author');
      if (error) throw error;
      return (data ?? null) as DetailRow | null;
    },
  });
  const post = postBySlug ?? postById ?? null;
  // Visual editor (editorPostId): items[] drive the preview so TipTap edits
  // update instantly — seedPostBoundContent has already copied blog_posts
  // columns onto title/body. Live storefront: real post row wins over template
  // placeholders when the section is shared across many posts.
  const title = editorPostId
    ? (injectedTitle || post?.title || '')
    : ((injectedTitle && !TEMPLATE_TITLES.has(injectedTitle) ? injectedTitle : null)
      || post?.title
      || injectedTitle
      || '');
  const image = editorPostId
    ? (injectedImage || post?.featured_image || '')
    : (post?.featured_image || injectedImage);
  const author = post?.author || injectedAuthor;
  const date = injectedDate || formatDate(post?.published_at ?? post?.published_date ?? null, isFnbEnglish(langCode));
  const body = sanitizeBlockRichHtml(
    editorPostId
      ? injectedBody
      : (injectedBody || post?.content || post?.excerpt || ''),
  );
  const showHero = showFeatured && !!image;

  const meta = showMeta && (author || date) ? (
            <div className={`mt-4 flex flex-wrap items-center gap-4 text-sm ${showHero ? 'text-on-media/75' : 'text-muted-foreground'}`}>
              {author && (
                <span data-edit-field="author" className="flex items-center gap-1.5">
                  <User className="h-4 w-4" strokeWidth={2} />
                  {author}
                </span>
              )}
              {date && (
                <span data-edit-field="date" className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" strokeWidth={2} />
                  {date}
                </span>
              )}
            </div>
          ) : null;

  return (
    <article>
      {showHero ? (
      <div className="relative flex min-h-[420px] items-end bg-muted md:min-h-[560px]">
        <img src={image} alt={title}
          data-edit-field="image"
          className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-scrim/80 via-scrim/30 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-3xl px-4 pb-10 pt-24 md:px-8 md:pb-14">
          {eyebrow && (
            <span data-edit-field="eyebrow"
              className="mb-3 inline-flex items-center rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-primary-foreground"
              style={{ animationDelay: '0ms' }}>
              {eyebrow}
            </span>
          )}
          <h1 data-edit-field="title"
            className="font-headline text-3xl font-extrabold leading-tight tracking-tight text-on-media md:text-5xl">
            {title || t('blog.placeholderTitle')}
          </h1>
          {meta}
        </div>
      </div>
      ) : (
      <div className="mx-auto max-w-3xl px-4 pt-16 pb-4 md:px-8 md:pt-24">
          {eyebrow && (
            <span data-edit-field="eyebrow"
              className="mb-3 inline-flex items-center rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-primary-foreground"
              style={{ animationDelay: '0ms' }}>
              {eyebrow}
            </span>
          )}
          <h1 data-edit-field="title"
            className="font-headline text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-5xl">
            {title || t('blog.placeholderTitle')}
          </h1>
          {meta}
      </div>
      )}

      {/* Body */}
      {body ? (
        <div className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
          <div
            data-edit-field="body"
            className="prose prose-lg max-w-none prose-headings:font-headline prose-headings:font-extrabold prose-a:text-primary prose-img:rounded-2xl"
            dangerouslySetInnerHTML={{ __html: body }}
          />
        </div>
      ) : (
        <div className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
          <p className="text-center text-sm text-muted-foreground">{t('blog.placeholderBody')}</p>
        </div>
      )}
    </article>
  );
}
