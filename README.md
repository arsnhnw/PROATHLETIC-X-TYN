# TYN × PROATHLETIC

One store for two brands, with one catalogue, one search and one bag:

- **TYN**: modern Kazakh streetwear (Almaty): cream, deep turquoise, the official wordmark. Instagram: [@pro.tyn.kz](https://www.instagram.com/pro.tyn.kz).
- **PROATHLETIC**: performance sportswear: black, neon lime, condensed italic type.

The home page is the whole store: full-screen video → catalogue → partners → contacts. One page of the catalogue fills one screen, so there is nothing to scroll: pages turn with the arrows or a swipe. The switches ALL / COLLECTION / BESTSELLERS / TYN / PROATHLETIC filter the same grid; brand is also a filter. Product pages keep each brand's own design.

📘 **Русские инструкции:** [подключение Supabase и публикация](docs/SUPABASE_SETUP_RU.md) · [руководство по админ-панели](ADMIN_GUIDE.md)

**Languages:** Russian (default), Kazakh and English — interface, catalogue content and admin. See *Languages* below.

**Stack:** Next.js 15 (App Router, static export), React 19, TypeScript, CSS Modules, Supabase (Postgres + RLS, Auth, Storage, Edge Functions).

---

## Architecture

```
app/
  (platform)/page.tsx      the store: video, catalogue, partners
  (platform)/(pages)/…     bag, checkout, search, shipping, returns, faq
  (platform)/tyn/…, proathletic/…   product, about and contact pages in the brand's design;
                           the old shop / collection / category addresses redirect to the catalogue
  admin/login, admin/reset, admin/(panel)/…   private admin
components/
  catalog/                 store home, catalogue, filters, card
  platform/                header, footer, bag, WhatsApp order, checkout
  tyn/  proathletic/       brand-specific product pages
  shared/  admin/
styles/                    store, shared, tyn, proathletic, admin
lib/                       types, data access, catalogue logic, cart, WhatsApp, admin API
supabase/                  migrations, seed (generated), Stripe functions, SQL tests
scripts/                   seed source and generator, i18n check, art and film generators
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

## Main video

- Set in **/admin → Главная страница** (`site_settings`): desktop file, optional vertical cut for phones and upright tablets, poster.
- Muted, looping, `playsInline`. It plays only while on screen. The poster stays if the file fails, and with reduced motion or Data Saver on nothing autoplays (`components/shared/BrandVideo.tsx`).
- The current film is a placeholder: an original animated runner rendered by `scripts/render-brand-films.mjs`. Product photos and the five partners are placeholders too, and are labelled as such.

## Orders through WhatsApp

1. The bag builds a message with every line and the total. **ORDER VIA WHATSAPP** is a plain link to `https://wa.me/<number>?text=<encoded message>`; the customer presses Send in WhatsApp. The bag is kept.
2. The click also stores the request with `request_whatsapp_order()`: status `pending`, prices taken from the database, number `WA-…` (the same as in the message). Changing the bag and pressing again updates that request.
3. Stock is taken when the admin sets the order to **confirmed**, because a click is not yet an order. Cancelling returns it once.

The number lives in one place, `site_settings.whatsapp_number` (/admin → Главная страница). `NEXT_PUBLIC_WHATSAPP_NUMBER` is an optional fallback. With no number the button is disabled and the on-site checkout stays available.

## Connect Supabase (go live)

1. Create a project, or use your existing one. In the SQL editor, run `supabase/migrations/*.sql` in order (10 files), then `supabase/seed.sql` once (it loads the demo catalogue). Or use `supabase db push`. **Upgrading a live project:** run only the migrations you have not run yet, usually `20261226000010_whatsapp_requests.sql`. It does not change products or prices; it sets the site delivery fee to 0, because delivery is agreed in WhatsApp.
2. In **Auth → Providers → Email**, disable sign-ups. Then create your own user under **Auth → Users** and grant it the owner role:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'owner' from auth.users where email = 'you@example.com';
   ```
3. In **GitHub → Settings → Secrets and variables → Actions → Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Both are public values.
4. In **GitHub → Settings → Pages**, set Source to **GitHub Actions**. Each push then runs the DB tests, builds and deploys to `https://<user>.github.io/<repo>/`.
5. In **Supabase → Auth → URL configuration**, add `<Pages URL>/admin/**` so magic links and password recovery work.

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

Then add the webhook endpoint in Stripe and set the repo variable `NEXT_PUBLIC_PAYMENT_PROVIDER=stripe`. Until then the on-site checkout is closed (`/checkout/` leads back to the bag) and customers order through WhatsApp. To use a Kazakh acquirer such as Kaspi Pay or Freedom Pay instead, replace these two functions; the order flow stays the same.

## Admin (`/admin`)

- **Dashboard:** revenue, orders, products, low stock, sales chart, order status, brand split, recent orders.
- **Products:** create, edit and delete. Multiple image uploads with preview, ordering, per-colour tagging and alt text. Prices and sale prices, colour × size variant generator with per-variant SKU, stock, price override and active flag. Category, collections, COLLECTION / BESTSELLERS / first in catalogue / limited / published flags, and SEO fields. Saves are atomic (`admin_save_product`).
- **Inventory:** stock per variant, with low and sold-out filters and bulk save.
- **Collections and categories:** CRUD, image upload, assign products, reorder, show/hide.
- **Orders:** opening WhatsApp from the bag saves a request on its own tab; it becomes an order once confirmed. Search, filters, CSV export, detail view, status, payment status, tracking and internal notes. Cancelling returns stock.
- **Homepage:** main video (desktop, phone, poster), WhatsApp number, contacts, social links.
- **Partners:** logo, website, order, active and placeholder flags.
- **Customers:** buyers including guests, newsletter subscribers (CSV export), contact messages.
- **Currency and tax:** used by the on-site card checkout. Delivery is agreed in WhatsApp.
- **Access:** email and password or magic link, password recovery by email (`/admin/reset/`). Every permission is checked in Postgres by RLS.

The storefront re-reads Supabase on page load, so admin changes appear immediately. Products created after the last build open through a client-rendered fallback route, and a nightly rebuild also pre-renders them for SEO.

## Tests

- `npm run test:db`: applies all migrations and the seed to a throwaway Postgres, checks the migrations can be re-run, and runs `supabase/tests/tests.sql`. 17 suites. They cover:
  - anonymous visitors see only published data and can't write or read orders,
  - server-side pricing and free-shipping rule,
  - overselling, unpublished items and bad input are rejected,
  - guest order lookup,
  - non-admins have no admin powers, including storage uploads and self-granting roles,
  - admin CRUD and validation,
  - cancellation restores stock once.

## Content notes

- **Product photos are placeholders** ("Тут может быть ваша фотография", `scripts/make-photo-placeholders.mjs`). Replace them in the admin.
- **The moodboard pages of the concept deck are not published.** They are third-party photos, used for reference only.
- **All seed data is generated from `scripts/seed-source.mjs`.** Run `npm run seed` after editing it.
