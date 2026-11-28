-- =====================================================================
-- TYN × PROATHLETIC — core schema
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- helpers ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------- brands ----------
create table if not exists public.brands (
  slug text primary key check (slug in ('tyn', 'proathletic')),
  name text not null,
  created_at timestamptz not null default now()
);
insert into public.brands (slug, name) values ('tyn', 'TYN'), ('proathletic', 'PROATHLETIC') on conflict do nothing;

-- ---------- users ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- catalog ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  brand text not null references public.brands (slug),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 80),
  description text,
  image_url text,
  position int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand, slug)
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  brand text not null references public.brands (slug),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 80),
  subtitle text,
  description text,
  image_url text,
  image_path text,
  position int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand, slug)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  brand text not null references public.brands (slug),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 120),
  category_id uuid references public.categories (id) on delete set null,
  short_description text,
  description text,
  details text[] not null default '{}',
  specs jsonb not null default '{}'::jsonb check (jsonb_typeof(specs) = 'object'),
  price numeric(12, 2) not null check (price >= 0),
  sale_price numeric(12, 2) check (sale_price is null or sale_price >= 0),
  currency text not null default 'KZT' check (currency ~ '^[A-Z]{3}$'),
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new boolean not null default false,
  is_limited boolean not null default false,
  is_published boolean not null default false,
  position int not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand, slug),
  constraint sale_below_price check (sale_price is null or sale_price < price)
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  storage_path text,
  alt text,
  color text,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique check (length(sku) between 2 and 64),
  color text not null default 'Default',
  color_hex text check (color_hex is null or color_hex ~ '^#[0-9a-fA-F]{6}$'),
  size text not null default 'ONE SIZE',
  price_override numeric(12, 2) check (price_override is null or price_override >= 0),
  position int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, color, size)
);

-- Stock is tracked per variant.
create table if not exists public.inventory (
  variant_id uuid primary key references public.product_variants (id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  low_stock_threshold int not null default 3 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.collection_products (
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  position int not null default 0,
  primary key (collection_id, product_id)
);

-- Keep a product and its collections within the same brand.
create or replace function public.check_collection_brand() returns trigger
language plpgsql as $$
begin
  if (select brand from public.collections where id = new.collection_id) is distinct from (select brand from public.products where id = new.product_id) then
    raise exception 'Product and collection must belong to the same brand';
  end if;
  return new;
end $$;
drop trigger if exists collection_products_brand on public.collection_products;
create trigger collection_products_brand before insert or update on public.collection_products for each row execute function public.check_collection_brand();

create or replace function public.check_category_brand() returns trigger
language plpgsql as $$
begin
  if new.category_id is not null and (select brand from public.categories where id = new.category_id) is distinct from new.brand then
    raise exception 'Category must belong to the product brand';
  end if;
  return new;
end $$;
drop trigger if exists products_category_brand on public.products;
create trigger products_category_brand before insert or update on public.products for each row execute function public.check_category_brand();

-- ---------- content ----------
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  brand text not null references public.brands (slug),
  placement text not null check (placement in ('hero', 'campaign', 'promo', 'story')),
  title text not null check (length(title) between 1 and 120),
  subtitle text,
  cta_label text,
  cta_href text check (cta_href is null or cta_href ~ '^(/|https://)'),
  secondary_label text,
  secondary_href text check (secondary_href is null or secondary_href ~ '^(/|https://)'),
  image_url text,
  image_path text,
  mobile_image_url text,
  position int not null default 0,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.store_settings (
  brand text primary key references public.brands (slug),
  store_name text not null,
  tagline text,
  announcements text[] not null default '{}',
  contact_email text,
  phone text,
  address text,
  instagram text,
  currency text not null default 'KZT' check (currency ~ '^[A-Z]{3}$'),
  shipping_flat numeric(12, 2) not null default 2000 check (shipping_flat >= 0),
  free_shipping_threshold numeric(12, 2) not null default 30000 check (free_shipping_threshold >= 0),
  tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  tax_included boolean not null default true,
  sections jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  brand text references public.brands (slug),
  created_at timestamptz not null default now(),
  unique (email, brand)
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  brand text not null references public.brands (slug),
  name text not null check (length(name) between 2 and 120),
  email text not null check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  subject text,
  message text not null check (length(message) between 10 and 5000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- orders ----------
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  full_name text not null,
  phone text,
  line1 text not null,
  line2 text,
  city text not null,
  region text,
  postal_code text,
  country text not null default 'KZ',
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('TP-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  phone text,
  customer_name text not null,
  shipping_address jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  payment_method text not null check (payment_method in ('card', 'cash_on_delivery', 'bank_transfer')),
  payment_provider text,
  payment_reference text,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  shipping_total numeric(12, 2) not null default 0 check (shipping_total >= 0),
  tax_total numeric(12, 2) not null default 0 check (tax_total >= 0),
  total numeric(12, 2) not null check (total >= 0),
  currency text not null default 'KZT',
  brands text[] not null default '{}',
  tracking_number text,
  tracking_carrier text,
  tracking_url text check (tracking_url is null or tracking_url ~ '^https?://'),
  notes text,
  admin_notes text,
  inventory_released boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  brand text not null references public.brands (slug),
  product_name text not null,
  product_slug text,
  sku text not null,
  color text,
  size text,
  image_url text,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity int not null check (quantity between 1 and 100),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

-- ---------- indexes ----------
create index if not exists products_brand_pub_idx on public.products (brand, is_published, position);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_flags_idx on public.products (brand) where is_featured or is_bestseller or is_new;
create index if not exists product_images_product_idx on public.product_images (product_id, position);
create index if not exists product_variants_product_idx on public.product_variants (product_id, position);
create index if not exists collection_products_product_idx on public.collection_products (product_id);
create index if not exists categories_brand_idx on public.categories (brand, position);
create index if not exists collections_brand_idx on public.collections (brand, position);
create index if not exists banners_brand_idx on public.banners (brand, placement, position);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_email_idx on public.orders (lower(email));
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists inventory_low_idx on public.inventory (quantity);

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array['profiles', 'categories', 'collections', 'products', 'banners', 'store_settings', 'orders', 'inventory'] loop
    execute format('drop trigger if exists %I_updated_at on public.%I', t, t);
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;
