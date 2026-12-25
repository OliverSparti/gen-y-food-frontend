# Gen Y Food storefront (frontend only)

Source code of the Gen Y Food storefront theme: React/TypeScript blocks and sections for the home page, shop, product page, cart and checkout screens, in Thai and English.

## What is here

- `theme/blocks/`: page blocks (hero, categories, product detail, checkout steps, footer, header)
- `theme/sections/`: larger storefront sections (shop browser, product grid, modals, blog)
- `theme/lib/`: helpers (translations, Thai province search, LINE link)
- `theme/pages.json`, `theme/registry.ts`, `theme/theme.json`: page list and block registry

## What is not here

- No database, no product, order or customer data
- No back office or admin code
- No keys, passwords or environment files
- No server or payment backend

The files import shared helpers from `@sparti/site-engine`, which is not part of this repository. To run the storefront on another stack, replace those imports with your own data, cart and payment code.

## Database

The folder `database/` holds the table definitions and an import script, so the shop data can be loaded into your own PostgreSQL or Supabase database. See `database/README.md`. The data itself (customers, orders) is not in this repository.
