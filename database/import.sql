-- Gen Y Food: load the exported CSV files into the tables of schema.sql.
-- The CSV files hold customer data, so they are NOT in this repository: you received them separately.
--
--   psql "$DATABASE_URL" -f database/schema.sql
--   psql "$DATABASE_URL" -v dir=/path/to/gen-y-food -f database/import.sql
--
-- `dir` is the folder that holds products.csv, shop_orders.csv and the other files.
-- Safe to run again: every table is filled with "on conflict do nothing", so a second run adds nothing.
\set ON_ERROR_STOP on
\cd :dir
begin;

-- 1. Staging tables: one text column per CSV column, in the file's own order.
create temp table s_categories (id text, name text, handle text, description text, parent_category_id text, rank text, is_active text, is_internal text, created_at text) on commit drop;
create temp table s_products (product_id text, handle text, title text, description text, status text, thumbnail text, weight text, created_at text, updated_at text, product_metadata text, categories text, variant_id text, variant_title text, sku text, barcode text, manage_inventory text, variant_metadata text, prices text) on commit drop;
create temp table s_images (id text, product_id text, handle text, url text, rank text) on commit drop;
create temp table s_customers (email text, first_name text, last_name text, company text, phone text, city text, postal_code text, orders text, first_order_at text, last_order_at text) on commit drop;
create temp table s_orders (display_id text, order_id text, status text, is_draft_order text, created_at text, canceled_at text, email text, currency_code text, ship_first_name text, ship_last_name text, ship_company text, ship_phone text, ship_address_1 text, ship_address_2 text, ship_city text, ship_province text, ship_postal_code text, ship_country text, bill_first_name text, bill_last_name text, bill_company text, bill_address_1 text, bill_city text, bill_postal_code text, shipping text, payments text, totals text, metadata text) on commit drop;
create temp table s_items (display_id text, order_created_at text, order_status text, title text, product_title text, variant_title text, variant_sku text, product_handle text, product_id text, variant_id text, quantity text, unit_price text, line_total text, currency_code text, metadata text) on commit drop;
create temp table s_pages (id text, user_id text, brand_id text, template_id text, title text, slug text, prompt text, logo_url text, design_system text, content text, status text, error_message text, created_at text, updated_at text, meta_title text, meta_description text, seo_index text, theme text, layout_json text, visibility_scope text, locale text, translations text, page_category text, layout_json_pre_chrome_inline text, chrome_inlined_at text, is_locked text, theme_id text, website_id text, system_page_id text, location_id text, parent_page_id text, og_image_url text, page_type text, sort_order text, page_group text, country_codes text, revision text, protected text, lead_block_removal_allowed text) on commit drop;
create temp table s_posts (id text, title text, content text, meta_description text, status text, scheduled_date text, published_date text, author text, user_id text, brand_id text, cms_published text, cms_url text, created_at text, updated_at text, keywords text, featured_image text, featured_image_alt text, wordpress_post_id text, wp_sync_status text, last_wp_sync_at text, wp_modified_date text, slug text, excerpt text, published_at text, meta_title text, meta_keywords text, wordpress_settings text, workspace_id text, shopify_settings text, topic_id text, campaign_id text, campaign_creation_date text, seo_campaign_id text, wordpress_sync_status text, wordpress_sync_error text, last_wordpress_sync_at text, shopify_article_id text, shopify_sync_status text, shopify_sync_error text, last_shopify_sync_at text, shopify_url text, preview_slug text, is_backlink_article text, internal_link_id text, backlink_anchor_text text, sparti_post_id text, sparti_settings text, sparti_sync_error text, sparti_sync_status text, sparti_url text, last_sparti_sync_at text, translations text, website_id text, location_id text, parent_post_id text, intent text, layout_id text, layout_json text, og_image_url text, seo_index text, event_category text, event_price_label text, post_template_page_id text, layout_override text, saved_at text, is_recurrent text, recurrence_day_of_week text, recurrence_time text, job_id text, is_locked text, agent_source text, event_date text, rewrite_of_post_id text, last_rewritten_at text, rewrite_rule text, sync_origin text, indexnow_submitted_at text, article_type text, wix_post_id text, wix_sync_status text, wix_sync_error text, last_wix_sync_at text, country_codes text, revision text, review_status text) on commit drop;

-- 2. Read the files (UTF-8, with a header row).
\copy s_categories from 'product_categories.csv' with (format csv, header true, encoding 'UTF8')
\copy s_products   from 'products.csv'           with (format csv, header true, encoding 'UTF8')
\copy s_images     from 'product_images.csv'     with (format csv, header true, encoding 'UTF8')
\copy s_customers  from 'shop_customers.csv'     with (format csv, header true, encoding 'UTF8')
\copy s_orders     from 'shop_orders.csv'        with (format csv, header true, encoding 'UTF8')
\copy s_items      from 'shop_order_items.csv'   with (format csv, header true, encoding 'UTF8')
\copy s_pages      from 'website_pages.csv'      with (format csv, header true, encoding 'UTF8')
\copy s_posts      from 'blog_posts.csv'         with (format csv, header true, encoding 'UTF8')

-- Helpers for this run only: an empty cell is "no value", and a cell that is not valid JSON must not stop the import.
create function pg_temp.t(v text) returns text language sql immutable as $$ select nullif(btrim(v), '') $$;
create function pg_temp.j(v text) returns jsonb language plpgsql immutable as $$
begin
  if nullif(btrim(v), '') is null then return null; end if;
  return v::jsonb;
exception when others then return null;
end $$;
create function pg_temp.b(v text) returns boolean language sql immutable as $$ select lower(btrim(coalesce(v, ''))) in ('true', 't', '1', 'yes') $$;

-- 3. Categories: parents first, so the link to the parent always finds its row.
insert into categories (id, name, handle, description, rank, is_active, created_at)
select id, name, pg_temp.t(handle), pg_temp.t(description), coalesce(pg_temp.t(rank)::integer, 0), pg_temp.b(is_active), pg_temp.t(created_at)::timestamptz
from s_categories on conflict (id) do nothing;
update categories c set parent_id = s.parent_category_id
from s_categories s where s.id = c.id and pg_temp.t(s.parent_category_id) is not null
  and exists (select 1 from categories p where p.id = s.parent_category_id);

-- 4. Products: products.csv has one row per variant, so the product columns repeat.
insert into products (id, handle, title, description, status, thumbnail, category_id, metadata, created_at, updated_at)
select distinct on (p.product_id)
  p.product_id, pg_temp.t(p.handle), p.title, pg_temp.t(p.description), coalesce(pg_temp.t(p.status), 'draft'), pg_temp.t(p.thumbnail),
  (select c.id from categories c where c.name = pg_temp.t(p.categories) limit 1),
  coalesce(pg_temp.j(p.product_metadata), '{}'::jsonb), pg_temp.t(p.created_at)::timestamptz, pg_temp.t(p.updated_at)::timestamptz
from s_products p order by p.product_id on conflict (id) do nothing;

-- The price cell reads "thb 150": currency, then the amount in baht.
insert into product_variants (id, product_id, title, sku, barcode, manage_inventory, price, currency, metadata)
select p.variant_id, p.product_id, pg_temp.t(p.variant_title), pg_temp.t(p.sku), pg_temp.t(p.barcode), pg_temp.b(p.manage_inventory),
  nullif(substring(p.prices from '([0-9]+(\.[0-9]+)?)'), '')::numeric,
  coalesce(lower(substring(p.prices from '^\s*([A-Za-z]{3})')), 'thb'),
  coalesce(pg_temp.j(p.variant_metadata), '{}'::jsonb)
from s_products p where pg_temp.t(p.variant_id) is not null on conflict (id) do nothing;

insert into product_images (id, product_id, url, rank)
select i.id, i.product_id, i.url, coalesce(pg_temp.t(i.rank)::integer, 0)
from s_images i where exists (select 1 from products p where p.id = i.product_id) on conflict (id) do nothing;

-- 5. Customers.
insert into customers (email, first_name, last_name, company, phone, city, postal_code, orders_count, first_order_at, last_order_at)
select lower(btrim(email)), pg_temp.t(first_name), pg_temp.t(last_name), pg_temp.t(company), pg_temp.t(phone), pg_temp.t(city), pg_temp.t(postal_code),
  coalesce(pg_temp.t(orders)::integer, 0), pg_temp.t(first_order_at)::timestamptz, pg_temp.t(last_order_at)::timestamptz
from s_customers where pg_temp.t(email) is not null on conflict (email) do nothing;

-- 6. Orders. In the file, "totals" holds total and subtotal in satang (45000 = 450.00 THB); the tables keep baht.
--    "shipping" reads "<method> <amount>", "payments" reads "<provider> <amount> <status> <date>".
insert into orders (id, display_id, status, is_draft, is_test, created_at, canceled_at, email, currency,
  ship_first_name, ship_last_name, ship_company, ship_phone, ship_address_1, ship_address_2, ship_city, ship_province, ship_postal_code, ship_country,
  bill_first_name, bill_last_name, bill_company, bill_address_1, bill_city, bill_postal_code,
  shipping_method, shipping_total, payment_provider, payment_status, paid_amount, subtotal, discount_total, total, metadata)
select o.order_id, o.display_id::integer, o.status, pg_temp.b(o.is_draft_order), coalesce(o.metadata, '') like '%\_test\_%',
  pg_temp.t(o.created_at)::timestamptz, pg_temp.t(o.canceled_at)::timestamptz, lower(pg_temp.t(o.email)), coalesce(lower(pg_temp.t(o.currency_code)), 'thb'),
  pg_temp.t(o.ship_first_name), pg_temp.t(o.ship_last_name), pg_temp.t(o.ship_company), pg_temp.t(o.ship_phone), pg_temp.t(o.ship_address_1), pg_temp.t(o.ship_address_2),
  pg_temp.t(o.ship_city), pg_temp.t(o.ship_province), pg_temp.t(o.ship_postal_code), pg_temp.t(o.ship_country),
  pg_temp.t(o.bill_first_name), pg_temp.t(o.bill_last_name), pg_temp.t(o.bill_company), pg_temp.t(o.bill_address_1), pg_temp.t(o.bill_city), pg_temp.t(o.bill_postal_code),
  pg_temp.t(regexp_replace(o.shipping, '\s+[0-9]+(\.[0-9]+)?\s*$', '')),
  coalesce(nullif(substring(o.shipping from '([0-9]+(\.[0-9]+)?)\s*$'), '')::numeric, 0),
  pg_temp.t(split_part(btrim(o.payments), ' ', 1)),
  pg_temp.t(split_part(btrim(o.payments), ' ', 3)),
  nullif(split_part(btrim(o.payments), ' ', 2), '')::numeric,
  (pg_temp.j(o.totals) ->> 'subtotal')::numeric / 100,
  (pg_temp.j(o.totals) ->> 'discount_total')::numeric / 100,
  (pg_temp.j(o.totals) ->> 'total')::numeric / 100,
  coalesce(pg_temp.j(o.metadata), '{}'::jsonb)
from s_orders o on conflict (id) do nothing;

-- Order lines carry the order number, not the order id. Loaded once: a second run finds the order already has its lines.
insert into order_items (order_id, title, product_title, variant_title, sku, product_id, variant_id, quantity, unit_price, line_total, currency, metadata)
select o.id, pg_temp.t(i.title), pg_temp.t(i.product_title), pg_temp.t(i.variant_title), pg_temp.t(i.variant_sku), pg_temp.t(i.product_id), pg_temp.t(i.variant_id),
  coalesce(pg_temp.t(i.quantity)::numeric, 1), pg_temp.t(i.unit_price)::numeric, pg_temp.t(i.line_total)::numeric, coalesce(lower(pg_temp.t(i.currency_code)), 'thb'), pg_temp.j(i.metadata)
from s_items i join orders o on o.display_id = i.display_id::integer
where not exists (select 1 from order_items x where x.order_id = o.id);

-- 7. Website pages and articles.
insert into pages (id, slug, title, status, meta_title, meta_description, seo_index, locale, layout, translations, created_at, updated_at)
select id, slug, pg_temp.t(title), pg_temp.t(status), pg_temp.t(meta_title), pg_temp.t(meta_description), pg_temp.b(seo_index), pg_temp.t(locale),
  pg_temp.j(layout_json), pg_temp.j(translations), pg_temp.t(created_at)::timestamptz, pg_temp.t(updated_at)::timestamptz
from s_pages on conflict (id) do nothing;

insert into blog_posts (id, slug, title, excerpt, content, status, meta_title, meta_description, featured_image, translations, published_at, created_at, updated_at)
select id, pg_temp.t(slug), pg_temp.t(title), pg_temp.t(excerpt), pg_temp.t(content), pg_temp.t(status), pg_temp.t(meta_title), pg_temp.t(meta_description), pg_temp.t(featured_image),
  pg_temp.j(translations), coalesce(pg_temp.t(published_at), pg_temp.t(published_date))::timestamptz, pg_temp.t(created_at)::timestamptz, pg_temp.t(updated_at)::timestamptz
from s_posts on conflict (id) do nothing;

commit;

-- 8. What is in the database now. Compare with the README.txt that came with the CSV files.
select 'categories' as "table", count(*) as rows from categories
union all select 'products', count(*) from products
union all select 'product_variants', count(*) from product_variants
union all select 'product_images', count(*) from product_images
union all select 'customers', count(*) from customers
union all select 'orders', count(*) from orders
union all select 'order_items', count(*) from order_items
union all select 'pages', count(*) from pages
union all select 'blog_posts', count(*) from blog_posts;
