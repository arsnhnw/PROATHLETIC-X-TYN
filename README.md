# TYN × PROATHLETIC

One platform, two separate brands, one shared bag and checkout:

- **TYN**: modern Kazakh streetwear (Almaty). Uses the official TYN wordmark and the AW26 concept book (line sheets, graphic language and characters). Its look is built from cream and steppe neutrals, deep turquoise, a little gold, and Kazakh ornament (қошқар мүйіз, шаңырақ, тұмарша) used as the actual design system. Instagram: [@pro.tyn.kz](https://www.instagram.com/pro.tyn.kz).
- **PROATHLETIC**: performance sportswear. Black base, neon lime for emphasis, orange only for limited drops and promotions, condensed italic type.

The shopping structure follows the BOXRAW pattern: announcement bar, mega menu, editorial hero, product rails, quick add, cart drawer, gallery PDP with sticky buy box, and a rich footer. No BOXRAW assets, copy or branding are used.

📘 **Русские инструкции:** [подключение Supabase и публикация](docs/SUPABASE_SETUP_RU.md) · [руководство по админ-панели](docs/ADMIN_GUIDE_RU.md)

**Languages:** Russian (default), Kazakh and English — interface, catalogue content and admin. See *Languages* below.

**Stack:** Next.js 15 (App Router, static export), React 19, TypeScript, CSS Modules, Supabase (Postgres + RLS, Auth, Storage, Edge Functions).

---

## Architecture

```
app/
  page.tsx                 landing: two brand entry points
  tyn/…                    TYN storefront (own layout, fonts, theme)
  proathletic/…            PROATHLETIC storefront (own layout, fonts, theme)
  (platform)/              shared cart, checkout, confirmation, search, shipping, returns, faq
  admin/login, admin/(panel)/…   private admin
components/
  tyn/  proathletic/       brand-specific presentation (header, footer, cards, home, PDP, shop…)
  shared/                  behaviour only (cart drawer, filters, search, size guide); each brand passes its own CSS module
  platform/  admin/
styles/
  shared/base.css          reset only, no brand decisions
  tyn/*  proathletic/*     two independent design systems, scoped by [data-brand]
  admin/
lib/                       types, data access, cart, checkout and payments layer, admin API
supabase/
  migrations/              schema, RLS, business functions, storage
  seed.sql                 demo catalogue (generated)
  functions/               Stripe create-checkout and verified webhook
  tests/                   SQL test suite (RLS, pricing, stock, admin)
scripts/                   seed source, seed/SQL generator, product-art generator, concept-deck cropper
```

### How security works

The site is static HTML, so it can be hosted on GitHub Pages. Everything dynamic talks to Supabase with the **public anon key only**.

- **Row Level Security** is on for every table. The public can only read published products, visible collections and active banners. Every write is limited to admins (`is_admin()`, which checks `user_roles`).
- **Orders can only be created through `place_order()`**, a Postgres function that runs with elevated rights inside the database. It:
  - re-reads all prices (the browser sends only variant ids and quantities),
  - checks each product is published and each variant is active,
  - locks the inventory rows and rejects anything that would oversell,
  - decrements stock and computes shipping.
- **Cancelling an order returns its stock exactly once** (via a trigger).
- **Guests can view their order** only with both the order number and the checkout email (`get_order_summary`).
- **There is no admin registration.** Roles are granted with SQL, and public sign-ups are disabled in `supabase/config.toml`.
- **The service-role key is never used in the app.** It exists only inside the Edge Functions.

## Languages

- **Interface.** All interface text lives in `lib/i18n/`: `ru.ts`, `kk.ts`, `en.ts`, plus `admin-ru.ts` and `admin-en.ts`.
- **Switching.** Visitors switch with RU / KZ / EN in the header. The choice is remembered, and `?lang=kk` in a URL also works.
- **Fallback.** Kazakh falls back to Russian, then English.
- **Catalogue content.** Products, collections, categories, banners and store settings have a `translations` column, `{ "ru": {…}, "kk": {…} }`. It is edited in the admin's **Translations** block, and the demo catalogue ships with RU/KZ translations (`scripts/seed-translations.mjs`).
- **Check.** `node scripts/check-i18n.mjs` (also run in CI) fails if any key used in the code is missing from the English or Russian dictionaries.

## Connect Supabase (go live)

1. Create a project, or use your existing one. In the SQL editor, run `supabase/migrations/*.sql` in order (5 files), then `supabase/seed.sql` once (it loads the demo catalogue). Or use `supabase db push`.
2. In **Auth → Providers → Email**, disable sign-ups. Then create your own user under **Auth → Users** and grant it the owner role:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'owner' from auth.users where email = 'you@example.com';
   ```
3. In **GitHub → Settings → Secrets and variables → Actions → Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Both are public values.
4. In **GitHub → Settings → Pages**, set Source to **GitHub Actions**. Each push then runs the DB tests, builds and deploys to `https://<user>.github.io/<repo>/`.
5. In **Supabase → Auth → URL configuration**, add the Pages URL so admin magic links work.

For local development, copy `.env.example` to `.env.local`, then run `npm i` and `npm run dev`.

Without the two env vars, the site runs in **demo mode**. It shows the seed catalogue with a visible "Demo mode" bar, and checkout, newsletter, contact and admin are disabled. It never fakes an order.

### Card payments (needs API credentials)

Card payment is implemented as a separate integration layer:

- `supabase/functions/create-checkout` creates a Stripe Checkout session. It reads the amount from the database, never from the browser.
- `supabase/functions/stripe-webhook` verifies the Stripe signature and only then marks the order `paid`.

To enable it:

```
supabase functions deploy create-checkout
supabase functions deploy stripe-webhook --no-verify-jwt
supabase secrets set STRIPE_SECRET_KEY=sk_... STRIPE_WEBHOOK_SECRET=whsec_... ALLOWED_ORIGINS=https://<your-site>
```

Then add the webhook endpoint in Stripe and set the repo variable `NEXT_PUBLIC_PAYMENT_PROVIDER=stripe`. Until then, checkout offers **pay on delivery** and **bank transfer**, and those orders stay `unpaid` until an admin marks them paid. To use a Kazakh acquirer such as Kaspi Pay or Freedom Pay instead, replace these two functions; the order flow stays the same.

## Admin (`/admin`)

- **Dashboard:** revenue, orders, products, low stock, sales chart, order status, brand split, recent orders.
- **Products:** create, edit and delete. Multiple image uploads with preview, ordering, per-colour tagging and alt text. Prices and sale prices, colour × size variant generator with per-variant SKU, stock, price override and active flag. Category, collections, featured / bestseller / new / limited / published flags, and SEO fields. Saves are atomic (`admin_save_product`).
- **Inventory:** stock per variant, with low and sold-out filters and bulk save.
- **Collections and categories:** CRUD, image upload, assign products, reorder, show/hide.
- **Orders:** search, filters, CSV export, detail view, status, payment status, tracking and internal notes. Cancelling returns stock.
- **Homepage:** hero, campaign, promo and story banners per brand (upload, schedule, reorder, enable). Section toggles and featured-product picker.
- **Customers:** buyers including guests, newsletter subscribers (CSV export), contact messages.
- **Settings:** per brand. Store info, rotating announcements, contact details, shipping, currency and VAT.

The storefront re-reads Supabase on page load, so admin changes appear immediately. Products created after the last build open through a client-rendered fallback route, and a nightly rebuild also pre-renders them for SEO.

## Tests

- `npm run test:db`: applies all migrations and the seed to a throwaway Postgres, checks the migrations can be re-run, and runs `supabase/tests/tests.sql`. **11 suites, all passing** (the 11th checks translations):
  - anonymous visitors see only published data and can't write or read orders,
  - server-side pricing and free-shipping rule,
  - overselling, unpublished items and bad input are rejected,
  - guest order lookup,
  - non-admins have no admin powers, including storage uploads and self-granting roles,
  - admin CRUD and validation,
  - cancellation restores stock once.
- An end-to-end Playwright run against PostgREST and this schema covered 28 checks, all passing (the last 5 cover Russian default, Kazakh, and admin translation edits showing live):
  - cart across both brands,
  - checkout validation and order creation,
  - inventory decrement and the sold-out guard,
  - admin login redirect and non-admin refusal,
  - order status and tracking updates,
  - price edit showing live on the storefront,
  - product creation with variants,
  - unpublish blocking purchase,
  - homepage section toggle,
  - no console errors.

## Content notes

- **TYN product photos are seed images** cropped from the AW26 concept book (`scripts/prepare_tyn_assets.py`). They are low resolution, so replace them with real photography in the admin.
- **PROATHLETIC has no photography yet.** Its catalogue uses generated technical garment flats and campaign art (`scripts/generate-product-art.mjs`) as seed images.
- **The moodboard pages of the concept deck are not published.** They are third-party photos, used for reference only.
- **All seed data is generated from `scripts/seed-source.mjs`.** Run `npm run seed` after editing it.
