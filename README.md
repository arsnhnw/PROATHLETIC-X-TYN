# TYN × PROATHLETIC

One platform, two separate brands, one shared bag and checkout:

- **TYN**: modern Kazakh streetwear (Almaty). Uses the official TYN wordmark and the AW26 concept book (line sheets, graphic language and characters). Its look is built from cream and steppe neutrals, deep turquoise, a little gold, and Kazakh ornament (қошқар мүйіз, шаңырақ, тұмарша) used as the actual design system. Instagram: [@pro.tyn.kz](https://www.instagram.com/pro.tyn.kz).
- **PROATHLETIC**: performance sportswear. Black base, neon lime for emphasis, orange only for limited drops and promotions, condensed italic type.

The shopping structure follows the BOXRAW pattern: announcement bar, mega menu, editorial hero, product rails, quick add, cart drawer, gallery PDP with sticky buy box, and a rich footer. No BOXRAW assets, copy or branding are used.

**New in this iteration:**

- **Cinematic brand films:** full-bleed looping video in each hero, plus stacked film sections. Each film slides over the previous one as you scroll. They are built in each brand's own visual language.
- **Partners:** a partners section on both homepages, managed in `/admin/partners`.
- **WhatsApp checkout:** the order is saved, then WhatsApp opens with the full order pre-filled.

All three are described below.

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
  migrations/              schema, RLS, business functions, storage, translations, video/partners/WhatsApp
  seed.sql                 demo catalogue (generated)
  functions/               Stripe create-checkout and verified webhook
  tests/                   SQL test suite (RLS, pricing, stock, admin)
scripts/                   seed source, seed/SQL generator, product-art generator, concept-deck cropper,
                           brand-film renderer (render-brand-films.mjs + films/films.html)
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

## Brand films (video)

- **Where.** A hero banner can carry a video. A new banner placement, **Brand films** (`video`), renders full-width cinematic sections. They sit after "New in" on both homepages. The panels are `position: sticky`, so each film slides over the previous one.
- **Behaviour.** This lives in `components/shared/BrandVideo.tsx`. Each brand styles it through `styles/<brand>/video.module.css`.
  - **Autoplay:** muted, `playsInline`, looping. A video plays only while on screen, and in a stack only the panel on top plays.
  - **Loading:** files load lazily (only the hero loads up front).
  - **Sound and pause:** visitors can turn sound on (one video speaks at a time) and pause any film.
  - **Reduced motion / Data Saver:** if either is on, nothing autoplays; the poster shows with a play button.
  - **Mobile:** below 768 px the optional vertical `mobile_video_url` cut is used.
  - **Fallback:** the poster `<img>` sits underneath and stays visible if the video can't load.
- **Replacing footage.** In **/admin → Homepage**, upload an MP4 or WebM (up to 50 MB) or paste a URL, then set a poster image. No code changes are needed.
- **BOXRAW-style first screen.** When the hero banner has a video, the TYN hero becomes a full-screen film with the headline and buttons over it, and the PROATHLETIC hero carousel fills the screen.
- **Partners background.** A banner placement `partners` (migration 007) puts a quiet looping film behind the partner logos.
- **Seed films.** `public/media/video/*` holds eight loops (1080p plus a 720×1280 mobile cut each).
  - **TYN:** a person walking at golden hour past the mountains and poplars (hero), a walk through Almaty at night, and Kazakh ornament with brand words.
  - **PROATHLETIC:** a sprinter on a night track (hero), shadowboxing under a spotlight, and a sprint on neon lime.
  - **Partners backgrounds:** one per brand.
  - They are rendered by `node scripts/render-brand-films.mjs` from `scripts/films/people.html`: original motion graphics with stylised human silhouettes driven by procedural walk, run and boxing cycles. **No stock footage and no photos are used.**
  - Each scene is a pure function of time, so every film loops seamlessly. They are placeholders until real campaign footage is shot.
- **Photos.** All product, collection and banner photos are currently "Тут может быть ваша фотография" placeholders (`scripts/make-photo-placeholders.mjs`), at the original paths and sizes.

## Partners

- **Data.** Partners live in their own `partners` table. Each row has a name, logo, website, description (+ RU/KZ), brands (`tyn`, `proathletic` or both), position, active and placeholder flags.
- **Access.** RLS lets the public read only active rows; only admins write.
- **Storefront.** Both homepages read partners live, so admin changes show on the next page load.
- **Admin.** `/admin/partners` handles add, edit, logo upload (SVG/PNG/JPG/WebP/GIF), website link, reorder, activate/deactivate and brand assignment.
- **Layout.** Logos sit in identical boxes (`object-fit: contain`): greyscale until hovered, a grid for up to 6 partners and a slow, pausable carousel from 7.
- **Seed partners.** The five seed partners are **placeholders**. They are flagged `is_placeholder` and visibly labelled on the site, and no real partnership is implied.

## WhatsApp checkout

The flow:

1. The customer fills in contact and delivery details, reviews the order and clicks **Place order**.
2. `place_order()` creates the order exactly as before: server-side prices, stock locked and decremented. The payment method is `whatsapp`.
3. The confirmation page loads the order **from the database** (`get_order_summary`) and builds the message from it, so the numbers in the chat are the authoritative ones. The message includes the order number, brand(s), each product with size, colour, quantity, unit price and SKU, the customer's name, phone, city, address and notes, and the subtotal, delivery and total. It is in the customer's language.
4. The page redirects once to `https://wa.me/<number>?text=<encoded message>`. On a return visit it does not open WhatsApp again, and a **Send order on WhatsApp** button and **Copy order text** remain as fallbacks.

**The number.** Set it per brand in **/admin → Settings → WhatsApp checkout** (stored in `store_settings.whatsapp_number`, digits only, validated in the browser and in Postgres). Alternatively, set a default with `NEXT_PUBLIC_WHATSAPP_NUMBER` (a GitHub Actions variable). A number from admin wins over the variable. Mixed bags use the number of the brand with the larger share. With no number anywhere, checkout keeps its previous payment options. The logic is in `lib/whatsapp.ts`.

## Connect Supabase (go live)

1. Create a project, or use your existing one. In the SQL editor, run `supabase/migrations/*.sql` in order (7 files), then `supabase/seed.sql` once (it loads the demo catalogue). Or use `supabase db push`. **Upgrading a live project:** run only migrations `…006_video_partners_whatsapp.sql` and `…007_partners_background.sql`, then `supabase/seed-media.sql` (adds the demo films and placeholder partners without touching products).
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
- **Homepage:** hero, campaign, promo, story and brand-film (video) banners per brand (upload images and MP4/WebM video with mobile cut and poster, schedule, reorder, enable). Section toggles and featured-product picker.
- **Partners:** logos per brand (TYN / PROATHLETIC / both), website link, description, order, active/placeholder flags.
- **Customers:** buyers including guests, newsletter subscribers (CSV export), contact messages.
- **Settings:** per brand. Store info, rotating announcements, contact details, WhatsApp checkout number, shipping, currency and VAT.

The storefront re-reads Supabase on page load, so admin changes appear immediately. Products created after the last build open through a client-rendered fallback route, and a nightly rebuild also pre-renders them for SEO.

## Tests

- `npm run test:db`: applies all migrations and the seed to a throwaway Postgres, checks the migrations can be re-run, and runs `supabase/tests/tests.sql`. **13 suites, all passing**. The 11th checks translations; the 12th covers partners (RLS, brand assignment, URL safety), video banners and WhatsApp-number validation; the 13th covers a WhatsApp order end to end in SQL:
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
- **Brand films are placeholders** (original motion graphics with stylised people); swap in real campaign footage from /admin.
- **Partners are placeholders** and are labelled as such on the site.
- **PROATHLETIC has no photography yet.** Its catalogue uses generated technical garment flats and campaign art (`scripts/generate-product-art.mjs`) as seed images.
- **The moodboard pages of the concept deck are not published.** They are third-party photos, used for reference only.
- **All seed data is generated from `scripts/seed-source.mjs`.** Run `npm run seed` after editing it.
