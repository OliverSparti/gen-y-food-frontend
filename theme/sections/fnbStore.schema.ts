/**
 * FnB Store — section schemas (pure, no React).
 *
 * Discovered by the central theme registry (`*_SECTION_SCHEMAS`) AND by the
 * translation glob (`themes/**\/*.schema.ts`). Every copy field is
 * `translatable: true` so a TH brand and an EN brand render the same components.
 * Colours bind to brand design tokens (role) — never hard-coded — so one theme
 * serves any F&B brand.
 */
import type { FieldDef, SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import {
  PRODUCT_COMMERCE_FIELDS,
  PRODUCT_DETAIL_SETTINGS_FIELDS,
} from '@sparti/site-engine/features/cms/themes/shared/commerceProductFields';
import { BLOG_POST_DISPLAY_FIELDS } from '@sparti/site-engine/features/cms/themes/shared/blogPostFields';

// ── compact, type-safe field builders ────────────────────────────────────────
const text = (name: string, label: string, def = '', translatable = true): FieldDef =>
  ({ name, kind: 'text', label, translatable, default: def });
const longtext = (name: string, label: string, def = ''): FieldDef =>
  ({ name, kind: 'longtext', label, translatable: true, default: def });
const richtext = (name: string, label: string, def = ''): FieldDef =>
  ({ name, kind: 'richtext', label, translatable: true, default: def });
const richline = (name: string, label: string, def = ''): FieldDef =>
  ({ name, kind: 'richline', label, translatable: true, default: def });
const image = (name: string, label: string, def = ''): FieldDef =>
  ({ name, kind: 'image', label, default: def });
const link = (name: string, label: string, content = '', href = '#'): FieldDef =>
  ({ name, kind: 'link', label, translatable: true, default: { content, link: href } });
const bool = (name: string, label: string, def = true): FieldDef =>
  ({ name, kind: 'boolean', label, default: def });
const num = (name: string, label: string, def: number): FieldDef =>
  ({ name, kind: 'number', label, default: def });
const sel = (name: string, label: string, options: Array<{ value: string; label: string }>, def: string): FieldDef =>
  ({ name, kind: 'select', label, options, default: def });
const list = (name: string, label: string, itemSchema: FieldDef[], def: unknown[] = [], max?: number): FieldDef =>
  ({ name, kind: 'list', label, itemSchema, default: def as never, ...(max ? { max } : {}) });

const ICONS = [
  { value: 'truck', label: 'Delivery' }, { value: 'shield', label: 'Shield' },
  { value: 'card', label: 'Payment' }, { value: 'chat', label: 'Chat' },
  { value: 'leaf', label: 'Leaf / fresh' }, { value: 'clock', label: 'Clock' },
  { value: 'star', label: 'Star' }, { value: 'gift', label: 'Gift' },
  { value: 'chef', label: 'Chef hat' }, { value: 'basket', label: 'Basket' },
  { value: 'home', label: 'Home' }, { value: 'pin', label: 'Pin' },
];

// ── chrome ───────────────────────────────────────────────────────────────────
export const FnbHeaderSchema: SectionSchema = {
  id: 'fnb-header', name: 'Header', category: 'Navigation', theme: 'gen-y-food',
  description: 'Sticky F&B header with announcement bar, logo, nav, and cart.',
  tags: ['header', 'navigation', 'fnb'],
  fields: [
    bool('show_announcement', 'Show announcement bar', true),
    text('announcement', 'Announcement text', 'Free shipping on orders over $30 — delivered nationwide'),
    image('logo_url', 'Logo image'),
    text('logo_text', 'Logo wordmark', 'FnB Store'),
    { ...list('nav_items', 'Navigation links', [
      text('label', 'Label', ''),
      { name: 'href', kind: 'text', label: 'Link', default: '/' },
    ], [
      { label: 'Home', href: '/' }, { label: 'Shop', href: '/store' },
      { label: 'Categories', href: '/store' }, { label: 'About', href: '/about' },
    ], 8), editor: 'modal' as const },
    { name: 'commerce_actions', kind: 'commerce_actions', label: 'Commerce icons',
      commerceCatalog: ['search', 'cart'], default: ['search', 'cart'] },
  ],
};

export const FnbFooterSchema: SectionSchema = {
  id: 'fnb-footer', name: 'Footer', category: 'Navigation', theme: 'gen-y-food',
  description: 'F&B footer with brand blurb, link columns, payment + social.',
  tags: ['footer', 'fnb'],
  fields: [
    image('logo_url', 'Logo image'),
    longtext('tagline', 'Brand blurb', 'Fresh ingredients and ready meals, delivered to your door.'),
    text('col1_title', 'Column 1 title', 'Shop'),
    { ...list('col1_links', 'Column 1 links', [text('label', 'Label'), { name: 'href', kind: 'text', label: 'Link', default: '#' }],
      [{ label: 'All products', href: '/store' }, { label: 'Best sellers', href: '/store' }, { label: 'Sets', href: '/store' }]), editor: 'modal' as const },
    text('col2_title', 'Column 2 title', 'Help'),
    { ...list('col2_links', 'Column 2 links', [text('label', 'Label'), { name: 'href', kind: 'text', label: 'Link', default: '#' }],
      [{ label: 'How to order', href: '#' }, { label: 'Delivery', href: '#' }, { label: 'Track order', href: '#' }, { label: 'FAQ', href: '#' }]), editor: 'modal' as const },
    text('col3_title', 'Column 3 title', 'About'),
    { ...list('col3_links', 'Column 3 links', [text('label', 'Label'), { name: 'href', kind: 'text', label: 'Link', default: '#' }],
      [{ label: 'Our story', href: '/about' }, { label: 'Contact', href: '#' }, { label: 'Terms', href: '/terms' }, { label: 'Privacy', href: '#' }]), editor: 'modal' as const },
    { ...list('payment_labels', 'Payment labels', [text('label', 'Label')],
      [{ label: 'PromptPay' }, { label: 'TrueMoney' }, { label: 'VISA' }, { label: 'Mastercard' }]), editor: 'modal' as const },
    { ...list('socials', 'Social links', [text('label', 'Label'), { name: 'href', kind: 'text', label: 'Link', default: '#' }],
      [{ label: 'LINE', href: '#' }, { label: 'Facebook', href: '#' }, { label: 'Instagram', href: '#' }]), editor: 'modal' as const },
    text('copyright', 'Copyright', '© FnB Store. All rights reserved.'),
  ],
};

// ── hero (renders via shared canonical Hero) ─────────────────────────────────
export const FnbHeroSchema: SectionSchema = {
  id: 'fnb-hero', name: 'Hero', category: 'Hero', theme: 'gen-y-food',
  description: 'Split hero with food photo and floating stat cards.',
  tags: ['hero', 'fnb'],
  fields: [
    richline('eyebrow', 'Eyebrow', 'Authentic Japanese taste'),
    // Headline + emphasised word MERGED: emphasis is a colored span inside the
    // richline value (legacyEmphasis folds un-migrated pages on read).
    { ...richline('headline', 'Headline', 'Fresh sushi ingredients, <span style="color: hsl(var(--primary))">delivered home</span>'), legacyEmphasis: ['headline_emphasis', 'emphasis'] },
    // Semantic level kept for SEO/render but hidden from the panel (the
    // floating chip read as clutter — user feedback 2026-07-09).
    { ...sel('headline_level', 'Tag', [
      { value: 'h1', label: 'H1 (page title)' },
      { value: 'h2', label: 'H2 (section)' },
      { value: 'h3', label: 'H3 (sub-section)' },
    ], 'h1'), internal: true },
    richtext('subline', 'Subtext', 'Ready-to-serve Japanese ingredients and instant sushi seasonings. Order in a few taps.'),
    { ...image('image', 'Hero image'), modalGroup: 'media' },
    { ...text('image_alt', 'Image alt text', 'Fresh salmon sashimi'), modalGroup: 'media' },
    { ...link('cta', 'Primary CTA', 'Shop now', '/store'), modalGroup: 'buttons' },
    { ...link('cta2', 'Secondary CTA', 'View menu', '/store'), modalGroup: 'buttons' },
    bool('show_secondary_cta', 'Show secondary CTA', true),
    list('metrics', 'Floating stat cards', [text('value', 'Value'), text('label', 'Label')],
      [{ value: 'Free $30+', label: 'Nationwide delivery' }, { value: '4.9 / 5', label: '2,400+ reviews' }], 2),
    bool('dark_variant', 'Dark background', false),
    bool('image_left', 'Image on the left', false),
    // Contact-form mode: replaces the CTA buttons with an inline email-capture pill.
    bool('contact_form', 'Show email form (replaces CTAs)', false),
    { ...text('form_email_placeholder', 'Email field placeholder', 'กรอกอีเมลของคุณ…'), modalGroup: 'form' },
    { ...link('form_submit', 'Form submit button', 'รับสิทธิ์', '#'), modalGroup: 'form' },
    { ...text('form_hint', 'Micro-trust line under the form', 'ไม่มีสแปม — ยกเลิกได้ทุกเมื่อ'), modalGroup: 'form' },
    { ...text('form_email', 'Form recipient email', ''), modalGroup: 'form' },
    bool('motion_background', 'Animated motion background', false),
  ],
};

// ── hero — full-bleed image background variant ────────────────────────────────
export const FnbHeroBgSchema: SectionSchema = {
  id: 'fnb-hero-bg', name: 'Hero — Image Background', category: 'Hero', theme: 'gen-y-food',
  description: 'Full-bleed image-background hero with dark overlay and white text.',
  tags: ['hero', 'fnb', 'background'],
  fields: [
    richline('eyebrow', 'Eyebrow', 'Authentic Japanese taste'),
    { ...richline('headline', 'Headline', 'Fresh sushi ingredients, <span style="color: var(--color-primary, #F07038)">delivered home</span>'), legacyEmphasis: ['headline_emphasis', 'emphasis'] },
    { ...sel('headline_level', 'Tag', [
      { value: 'h1', label: 'H1 (page title)' },
      { value: 'h2', label: 'H2 (section)' },
      { value: 'h3', label: 'H3 (sub-section)' },
    ], 'h1'), internal: true },
    richtext('subline', 'Subtext', 'Ready-to-serve Japanese ingredients and instant sushi seasonings. Order in a few taps.'),
    { ...image('image', 'Hero image (background)'), modalGroup: 'media' },
    { ...text('image_alt', 'Image alt text', 'Fresh salmon sashimi'), modalGroup: 'media' },
    { ...link('cta', 'Primary CTA', 'Shop now', '/store'), modalGroup: 'buttons' },
    { ...link('cta2', 'Secondary CTA', 'View menu', '/store'), modalGroup: 'buttons' },
    bool('show_secondary_cta', 'Show secondary CTA', false),
    list('metrics', 'Stat pills', [text('value', 'Value'), text('label', 'Label')],
      [{ value: 'Free ฿1,000+', label: 'Nationwide delivery' }, { value: '4.9 / 5', label: '2,400+ reviews' }], 4),
    sel('text_align', 'Text alignment', [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }], 'left'),
  ],
};

// ── hero — full-viewport image background variant (img-bg) ───────────────────
export const FnbHeroImgBgSchema: SectionSchema = {
  id: 'fnb-hero-img-bg', name: 'Hero — Full-viewport Image BG', category: 'Hero', theme: 'gen-y-food',
  description: 'Full-viewport-height hero where the product image becomes a full-bleed CSS background with dark overlay and white text.',
  tags: ['hero', 'fnb', 'background', 'full-viewport'],
  fields: [
    richline('eyebrow', 'Eyebrow', 'Authentic Japanese taste'),
    { ...richline('headline', 'Headline', 'Fresh sushi ingredients, <span style="color: var(--color-primary, #F07038)">delivered home</span>'), legacyEmphasis: ['headline_emphasis', 'emphasis'] },
    { ...sel('headline_level', 'Tag', [
      { value: 'h1', label: 'H1 (page title)' },
      { value: 'h2', label: 'H2 (section)' },
      { value: 'h3', label: 'H3 (sub-section)' },
    ], 'h1'), internal: true },
    richtext('subline', 'Subtext', 'Ready-to-serve Japanese ingredients and instant sushi seasonings. Order in a few taps.'),
    { ...image('image', 'Hero image (background)'), modalGroup: 'media' },
    { ...text('image_alt', 'Image alt text', 'Fresh salmon sashimi'), modalGroup: 'media' },
    { ...link('cta', 'Primary CTA', 'Shop now', '/store'), modalGroup: 'buttons' },
    { ...link('cta2', 'Secondary CTA', 'View menu', '/store'), modalGroup: 'buttons' },
    bool('show_secondary_cta', 'Show secondary CTA', false),
    list('metrics', 'Stat pills', [text('value', 'Value'), text('label', 'Label')],
      [{ value: 'Free ฿1,000+', label: 'Nationwide delivery' }, { value: '4.9 / 5', label: '2,400+ reviews' }], 4),
    sel('text_align', 'Text alignment', [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ], 'left'),
  ],
};

// ── USP strip ────────────────────────────────────────────────────────────────
export const FnbUspSchema: SectionSchema = {
  id: 'fnb-usp', name: 'USP Strip', category: 'Content', theme: 'gen-y-food',
  description: 'Row of trust / benefit items with icons.',
  tags: ['usp', 'trust', 'fnb'],
  fields: [
    list('items', 'USP items', [
      { ...sel('icon', 'Icon', ICONS, 'truck'), editor: 'icon' },
      text('title', 'Title', ''),
      text('subtitle', 'Subtitle', ''),
    ], [
      { icon: 'truck', title: 'Free over $30', subtitle: 'Nationwide delivery' },
      { icon: 'leaf', title: 'Hand-picked fresh', subtitle: 'Restaurant quality' },
      { icon: 'card', title: 'Secure payment', subtitle: 'PromptPay · cards' },
      { icon: 'chat', title: 'Order updates', subtitle: 'On every step' },
    ], 6),
  ],
};

// ── how it works ─────────────────────────────────────────────────────────────
export const FnbStepsSchema: SectionSchema = {
  id: 'fnb-steps', name: 'How It Works', category: 'Content', theme: 'gen-y-food',
  description: 'Three-step ordering explainer.',
  tags: ['steps', 'process', 'fnb'],
  fields: [
    text('eyebrow', 'Eyebrow', 'Easy in 3 steps'),
    text('title', 'Title', 'Order easy, get it fresh'),
    list('steps', 'Steps', [
      { ...sel('icon', 'Icon', ICONS, 'basket'), editor: 'icon' },
      text('title', 'Title', ''),
      longtext('body', 'Body', ''),
    ], [
      { icon: 'basket', title: 'Choose ingredients', body: 'Pick sushi, sashimi and seasonings from the curated menu.' },
      { icon: 'card', title: 'Order online', body: 'Pay easily with PromptPay, e-wallet or card.' },
      { icon: 'home', title: 'Get it home', body: 'We deliver to your door with updates on every step.' },
    ], 4),
  ],
};

// ── category grid ────────────────────────────────────────────────────────────
export const FnbCategoriesSchema: SectionSchema = {
  id: 'fnb-categories', name: 'Category Grid', category: 'Commerce', theme: 'gen-y-food',
  description: 'Bento grid of shoppable categories (first tile is featured).',
  tags: ['categories', 'commerce', 'fnb'],
  fields: [
    text('eyebrow', 'Eyebrow', 'Shop by category'),
    text('title', 'Title', 'Everything Japanese'),
    link('view_all', 'View-all link', 'View all', '/store'),
    list('items', 'Categories', [
      image('image', 'Image'),
      text('label', 'Label', ''),
      text('caption', 'Caption (Latin label)', ''),
      text('count', 'Item count', ''),
      { name: 'href', kind: 'text', label: 'Link', default: '/store' },
    ], [
      { image: '', label: 'ปลาแซลม่อน', caption: 'SALMON', count: '15 รายการ', href: '/store/salmon-ปลาแซลม-อน' },
      { image: '', label: 'อาหารทะเลปรุงรส', caption: 'SEASONED SEAFOODS', count: '29 รายการ', href: '/store/seasoned-seafoods-อาหารทะเลปร-งรส' },
      { image: '', label: 'สาหร่ายญี่ปุ่น', caption: 'NORI', count: '15 รายการ', href: '/store/nori-สาหร-าย' },
      { image: '', label: 'เมนูทานเล่น', caption: 'APPETIZERS', count: '39 รายการ', href: '/store/appetizers-เมน-ทานเล-น' },
    ], 8),
  ],
};

// ── live product grid ────────────────────────────────────────────────────────
export const FnbProductGridSchema: SectionSchema = {
  id: 'fnb-product-grid', name: 'Product Grid', category: 'Commerce', theme: 'gen-y-food',
  description: 'Live product grid from the brand catalog with add-to-cart cards.',
  tags: ['products', 'commerce', 'fnb'],
  fields: [
    text('title', 'Title', 'Best sellers'),
    text('subtitle', 'Subtitle', ''),
    link('view_all', 'View-all link', 'View all', '/store'),
    sel('columns', 'Columns (desktop)', [
      { value: '3', label: '3' }, { value: '4', label: '4' },
    ], '4'),
    // Replaces the old `limit` number + `featured` fallback list. Legacy pages
    // that still carry those items keep working — the renderer reads them as
    // fallbacks (see FnbProductGrid).
    {
      name: 'display', kind: 'product_display', label: 'Product display',
      default: { mode: 'auto', source: '', source_id: '', sort: 'best_selling', window_days: 7, limit: 8, picked: [] },
      help: 'Choose which products this grid shows — an automatic rule or a hand-picked list.',
    },
  ],
};

// ── shop browser (category sidebar + product grid) ───────────────────────────
export const FnbShopBrowserSchema: SectionSchema = {
  id: 'fnb-shop-browser', name: 'Shop Browser', category: 'Commerce', theme: 'gen-y-food',
  description: 'Full store — dynamic category sidebar (mobile category sheet) + live product grid. Categories come from the live catalog; nothing to author.',
  tags: ['products', 'categories', 'commerce', 'fnb'],
  ai: { exclude: true },
  fields: [
    num('limit', 'Products per scroll batch', 24),
    sel('columns', 'Columns (desktop)', [
      { value: '3', label: '3' }, { value: '4', label: '4' },
    ], '4'),
  ],
};

// ── feature banner (dark) ────────────────────────────────────────────────────
export const FnbFeatureSchema: SectionSchema = {
  id: 'fnb-feature', name: 'Feature Banner', category: 'Content', theme: 'gen-y-food',
  description: 'Dark product-feature banner with image and CTA.',
  tags: ['feature', 'fnb'],
  fields: [
    image('logo_image', 'Sub-brand logo'),
    text('eyebrow', 'Eyebrow', ''),
    text('headline', 'Headline', 'Instant sushi seasoning, ready to serve'),
    longtext('body', 'Body', 'Tear, mix, serve — restaurant sushi flavour at home, easy and delicious.'),
    image('image', 'Product image'),
    text('image_alt', 'Image alt', ''),
    link('cta', 'CTA', 'Shop the range', '/store'),
  ],
};

// ── story ────────────────────────────────────────────────────────────────────
export const FnbStorySchema: SectionSchema = {
  id: 'fnb-story', name: 'Brand Story', category: 'Content', theme: 'gen-y-food',
  description: 'Story block with image, badge and stat row.',
  tags: ['story', 'about', 'fnb'],
  fields: [
    image('image', 'Image'),
    image('badge_image', 'Badge / seal image'),
    text('eyebrow', 'Eyebrow', 'Our story'),
    text('title', 'Title', 'We start by sourcing the very best'),
    richtext('body', 'Body', '<p>We hand-pick authentic Japanese ingredients and control freshness at every step, so you can cook restaurant-grade Japanese food at home.</p>'),
    list('stats', 'Stats', [text('value', 'Value'), text('label', 'Label')],
      [{ value: '20+', label: 'Provinces served' }, { value: '2,400+', label: 'Customer reviews' }, { value: '100%', label: 'Hand-picked fresh' }], 4),
  ],
};

// ── delivery teaser ──────────────────────────────────────────────────────────
export const FnbDeliverySchema: SectionSchema = {
  id: 'fnb-delivery', name: 'Delivery Teaser', category: 'Content', theme: 'gen-y-food',
  description: 'Delivery-coverage teaser with zone chips and CTA.',
  tags: ['delivery', 'fnb'],
  fields: [
    text('eyebrow', 'Eyebrow', 'Nationwide delivery'),
    text('title', 'Title', 'We deliver to 20+ provinces'),
    longtext('body', 'Body', 'Choose your delivery day by zone. Free shipping on orders over $30, with real-time tracking.'),
    link('cta', 'CTA', 'Check your delivery day', '/store'),
    list('zones', 'Zone chips', [text('label', 'Label')],
      [{ label: 'Bangkok' }, { label: 'Nonthaburi' }, { label: 'Samut Prakan' }, { label: 'Chonburi' }, { label: 'Rayong' }, { label: '+ more' }], 16),
  ],
};

// ── CTA band ─────────────────────────────────────────────────────────────────
export const FnbCtaSchema: SectionSchema = {
  id: 'fnb-cta', name: 'CTA Band', category: 'Content', theme: 'gen-y-food',
  description: 'Full-width gradient call-to-action band.',
  tags: ['cta', 'fnb'],
  fields: [
    text('title', 'Title', 'Get offers first on LINE'),
    longtext('body', 'Body', 'Add us as a friend for member discounts and fresh-arrival alerts every week.'),
    link('cta', 'CTA', 'Add on LINE', '#'),
  ],
};

// ── Product detail (PDP) ─────────────────────────────────────────────────────
export const FnbProductDetailSchema: SectionSchema = {
  id: 'fnb-product-detail', name: 'Product Detail', category: 'Commerce', theme: 'gen-y-food',
  description:
    'Product detail page bound to live product data. Resolves from the URL handle or a fixed Product ID. Product fields (title, description, price/variants, gallery, status, meta) are editable inline and write back on save.',
  tags: ['pdp', 'product', 'commerce', 'fnb'],
  fields: [
    text('title', 'Fallback title', 'สินค้า'),
    image('image', 'Fallback image'),
    ...PRODUCT_DETAIL_SETTINGS_FIELDS,
    ...PRODUCT_COMMERCE_FIELDS,
  ],
};

// ── Blog list ─────────────────────────────────────────────────────────────────
export const FnbBlogListSchema: SectionSchema = {
  id: 'fnb-blog-list', name: 'Blog Archive', category: 'Content', theme: 'gen-y-food',
  description: 'Article grid — fetches published posts for the brand.',
  tags: ['blog', 'articles', 'fnb'],
  fields: [
    text('eyebrow', 'Eyebrow', 'บทความ'),
    text('title', 'Title', 'บทความและสูตรอาหาร'),
    longtext('subtitle', 'Subtitle', 'เทคนิค สูตรอาหาร และข่าวสารล่าสุดจากทีมเชฟ'),
    { name: 'landing_slug', kind: 'text', label: 'Landing slug (optional)', help: 'Filter posts by this blog landing, e.g. "recipes". Leave empty to show all posts.', default: '' },
    ...BLOG_POST_DISPLAY_FIELDS,
  ],
};

// ── Blog post (detail template) ───────────────────────────────────────────────
export const FnbBlogPostSchema: SectionSchema = {
  id: 'fnb-blog-post', name: 'Blog Post', category: 'Content', theme: 'gen-y-food',
  description: 'Full-width hero image + meta + rich body for a single editorial post.',
  tags: ['blog', 'post', 'article', 'fnb'],
  fields: [
    text('eyebrow', 'Category tag', 'สูตรอาหาร', true),
    text('title', 'Post title', 'ชื่อบทความ', true),
    image('image', 'Cover image'),
    text('author', 'Author', 'ทีม Gen Y Food', true),
    text('date', 'Date (display)', '', true),
    bool('show_meta', 'Show author & date', true),
    richtext('body', 'Body', ''),
    ...BLOG_POST_DISPLAY_FIELDS,
  ],
};

export const FNB_STORE_SECTION_SCHEMAS: Record<string, SectionSchema> = {
  'fnb-header': FnbHeaderSchema,
  'fnb-product-detail': FnbProductDetailSchema,
  'fnb-footer': FnbFooterSchema,
  'fnb-hero': FnbHeroSchema,
  'fnb-usp': FnbUspSchema,
  'fnb-steps': FnbStepsSchema,
  'fnb-categories': FnbCategoriesSchema,
  'fnb-product-grid': FnbProductGridSchema,
  'fnb-shop-browser': FnbShopBrowserSchema,
  'fnb-feature': FnbFeatureSchema,
  'fnb-story': FnbStorySchema,
  'fnb-delivery': FnbDeliverySchema,
  'fnb-cta': FnbCtaSchema,
  'fnb-blog-list': FnbBlogListSchema,
  'fnb-blog-post': FnbBlogPostSchema,
};
