# Gen Y Food database

Everything needed to put the Gen Y Food shop data into your own PostgreSQL database
(a plain PostgreSQL server, or a Supabase project).

| File | What it is |
|---|---|
| `schema.sql` | The tables: categories, products, product_variants, product_images, customers, orders, order_items, pages, blog_posts |
| `import.sql` | Loads the exported CSV files into those tables |
| `sample/` | A few made-up rows in the same CSV format, to try the import without real data |

**The real data is not in this repository.** It holds customer names, addresses and phone
numbers, so it was sent to you separately as a zip of CSV files. Never commit those files here.

## What you need

- PostgreSQL 14 or later, or a Supabase project
- `psql` (it comes with PostgreSQL)
- The folder of CSV files you received (`products.csv`, `shop_orders.csv` and the others)

## Steps

1. Get your connection string.
   - PostgreSQL: `postgresql://USER:PASSWORD@HOST:5432/DATABASE`
   - Supabase: Project Settings, Database, Connection string (use the direct or session connection, not the transaction pooler)

2. Create the tables.

   ```
   psql "postgresql://USER:PASSWORD@HOST:5432/DATABASE" -f database/schema.sql
   ```

3. Load the data. `dir` is the full path of the folder that holds the CSV files.

   ```
   psql "postgresql://USER:PASSWORD@HOST:5432/DATABASE" -v dir=/full/path/to/gen-y-food -f database/import.sql
   ```

   To try it first with the made-up rows, use `-v dir=$PWD/database/sample`.

4. Check the counts printed at the end against the `README.txt` that came with the CSV files.
   The export of 24 December 2026 holds 44 categories, 494 products, 493 pictures, 50 customers,
   101 orders, 703 order lines, 28 pages and 3 articles.

The import runs in one transaction: if a file is missing or a row is refused, nothing is loaded.
It is safe to run twice; the second run adds nothing.

## Good to know

- **Money** is in THB as decimal numbers (`450.00` is 450 baht).
- **Carton packs** are on the variant: `product_variants.metadata -> 'quantity_bundles'` lists each
  pack with its number of units and its pack price.
- **Test orders**: `orders.is_test` is true for an order paid with a payment provider test charge.
  Filter them out of sales figures.
- **Pictures** are stored as web addresses. Download the picture files and host them yourself
  before the old addresses stop working.
- **Pages**: `pages.layout` holds each page as a tree of sections; the section names match the
  components in `theme/sections` and `theme/blocks` of this repository.
- **Supabase**: these tables are created without row level security. Before you expose them through
  the Supabase API, turn on row level security and add policies, or keep `customers`, `orders` and
  `order_items` reachable from your server only. They hold personal data.
- **Not included**: payment provider keys, staff accounts and passwords. Set up your own payment
  account and logins on the new system.
