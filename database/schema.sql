-- Gen Y Food: database schema for PostgreSQL 14 or later (also runs on Supabase).
-- Plain tables, no extension needed. Run once on an empty database:
--   psql "$DATABASE_URL" -f database/schema.sql
-- Money is in THB, as decimal numbers (450.00 = 450 baht).

create table if not exists categories (
  id          text primary key,
  name        text not null,
  handle      text,
  description text,
  parent_id   text references categories (id) on delete set null,
  rank        integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz
);

create table if not exists products (
  id          text primary key,
  handle      text unique,
  title       text not null,
  description text,
  status      text not null default 'draft',   -- published | draft | proposed | rejected
  thumbnail   text,
  category_id text references categories (id) on delete set null,
  metadata    jsonb not null default '{}'::jsonb,  -- catalogue code, unit, case quantity and case price
  created_at  timestamptz,
  updated_at  timestamptz
);

create table if not exists product_variants (
  id               text primary key,
  product_id       text not null references products (id) on delete cascade,
  title            text,
  sku              text,
  barcode          text,
  manage_inventory boolean not null default false,
  price            numeric(12, 2),
  currency         text not null default 'thb',
  metadata         jsonb not null default '{}'::jsonb   -- quantity_bundles = carton packs (units and pack price)
);
create index if not exists product_variants_product_idx on product_variants (product_id);
create index if not exists product_variants_sku_idx on product_variants (sku);

create table if not exists product_images (
  id         text primary key,
  product_id text not null references products (id) on delete cascade,
  url        text not null,
  rank       integer not null default 0
);
create index if not exists product_images_product_idx on product_images (product_id);

create table if not exists customers (
  id             bigint generated always as identity primary key,
  email          text not null unique,
  first_name     text,
  last_name      text,
  company        text,
  phone          text,
  city           text,
  postal_code    text,
  orders_count   integer not null default 0,
  first_order_at timestamptz,
  last_order_at  timestamptz
);

create table if not exists orders (
  id               text primary key,
  display_id       integer not null unique,          -- the order number shown to the customer
  status           text not null,
  is_draft         boolean not null default false,
  is_test          boolean not null default false,   -- paid with a payment provider test charge
  created_at       timestamptz,
  canceled_at      timestamptz,
  email            text,
  currency         text not null default 'thb',
  ship_first_name  text, ship_last_name text, ship_company text, ship_phone text,
  ship_address_1   text, ship_address_2 text, ship_city text, ship_province text,
  ship_postal_code text, ship_country text,
  bill_first_name  text, bill_last_name text, bill_company text,
  bill_address_1   text, bill_city text, bill_postal_code text,
  shipping_method  text,
  shipping_total   numeric(12, 2) not null default 0,
  payment_provider text,
  payment_status   text,
  paid_amount      numeric(12, 2),
  subtotal         numeric(12, 2),
  discount_total   numeric(12, 2),
  total            numeric(12, 2),
  metadata         jsonb not null default '{}'::jsonb
);
create index if not exists orders_email_idx on orders (email);
create index if not exists orders_created_idx on orders (created_at);

create table if not exists order_items (
  id            bigint generated always as identity primary key,
  order_id      text not null references orders (id) on delete cascade,
  title         text,
  product_title text,
  variant_title text,
  sku           text,
  product_id    text,   -- no foreign key: an order keeps its line when a product is later removed
  variant_id    text,
  quantity      numeric(12, 3) not null default 1,
  unit_price    numeric(12, 2),
  line_total    numeric(12, 2),
  currency      text not null default 'thb',
  metadata      jsonb
);
create index if not exists order_items_order_idx on order_items (order_id);

create table if not exists pages (
  id               text primary key,
  slug             text not null,
  title            text,
  status           text,
  meta_title       text,
  meta_description text,
  seo_index        boolean,
  locale           text,
  layout           jsonb,   -- the page content as a tree of sections
  translations     jsonb,
  created_at       timestamptz,
  updated_at       timestamptz
);

create table if not exists blog_posts (
  id               text primary key,
  slug             text,
  title            text,
  excerpt          text,
  content          text,
  status           text,
  meta_title       text,
  meta_description text,
  featured_image   text,
  translations     jsonb,
  published_at     timestamptz,
  created_at       timestamptz,
  updated_at       timestamptz
);
