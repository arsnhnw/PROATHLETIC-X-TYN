-- =====================================================================
-- Video sections, partners and WhatsApp checkout.
--   * banners: optional video (desktop + mobile) and a new 'video' placement
--   * partners: logos shown on the homepage, per brand, managed in /admin
--   * store_settings.whatsapp_number: business number for WhatsApp checkout
--   * orders: new payment method 'whatsapp' (payment agreed in the chat)
--   * storage: the media bucket also accepts MP4 / WebM video and GIF logos
-- Re-runnable.
-- =====================================================================

-- ---------- video on banners ----------
alter table public.banners add column if not exists video_url text;
alter table public.banners add column if not exists video_path text;
alter table public.banners add column if not exists mobile_video_url text;
alter table public.banners add column if not exists mobile_video_path text;

alter table public.banners drop constraint if exists banners_placement_check;
alter table public.banners add constraint banners_placement_check check (placement in ('hero', 'campaign', 'promo', 'story', 'video', 'partners'));
alter table public.banners drop constraint if exists banners_video_url_check;
alter table public.banners add constraint banners_video_url_check check (video_url is null or video_url ~ '^(/|https://)');
alter table public.banners drop constraint if exists banners_mobile_video_url_check;
alter table public.banners add constraint banners_mobile_video_url_check check (mobile_video_url is null or mobile_video_url ~ '^(/|https://)');

-- ---------- partners ----------
create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  logo_url text,
  logo_path text,
  website_url text check (website_url is null or website_url ~ '^https?://'),
  description text check (description is null or length(description) <= 600),
  brands text[] not null default array['tyn', 'proathletic']
    check (cardinality(brands) between 1 and 2 and brands <@ array['tyn', 'proathletic']),
  position int not null default 0,
  is_active boolean not null default true,
  -- true for demo entries; the storefront labels them "placeholder" so they are never mistaken for real partnerships
  is_placeholder boolean not null default false,
  translations jsonb not null default '{}'::jsonb check (jsonb_typeof(translations) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists partners_order_idx on public.partners (position, created_at);
create index if not exists partners_brands_idx on public.partners using gin (brands);

drop trigger if exists partners_updated_at on public.partners;
create trigger partners_updated_at before update on public.partners for each row execute function public.set_updated_at();

alter table public.partners enable row level security;
drop policy if exists "partners readable" on public.partners;
drop policy if exists "admin writes partners" on public.partners;
create policy "partners readable" on public.partners for select using (is_active or public.is_admin());
create policy "admin writes partners" on public.partners for all using (public.is_admin()) with check (public.is_admin());

-- ---------- WhatsApp business number (digits only, international format, no "+") ----------
alter table public.store_settings add column if not exists whatsapp_number text;
alter table public.store_settings drop constraint if exists store_settings_whatsapp_number_check;
alter table public.store_settings add constraint store_settings_whatsapp_number_check check (whatsapp_number is null or whatsapp_number ~ '^[0-9]{8,15}$');

-- ---------- payment method: arranged over WhatsApp ----------
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('card', 'cash_on_delivery', 'bank_transfer', 'whatsapp'));

-- place_order: unchanged except that 'whatsapp' is an accepted payment method.
create or replace function public.place_order(
  p_items jsonb,
  p_customer jsonb,
  p_shipping jsonb,
  p_payment_method text,
  p_notes text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(coalesce(p_customer ->> 'email', '')));
  v_name text := trim(coalesce(p_customer ->> 'name', ''));
  v_phone text := trim(coalesce(p_customer ->> 'phone', ''));
  v_line1 text := trim(coalesce(p_shipping ->> 'line1', ''));
  v_city text := trim(coalesce(p_shipping ->> 'city', ''));
  r record;
  v_requested int;
  v_found int := 0;
  v_unit numeric(12, 2);
  v_subtotal numeric(12, 2) := 0;
  v_shipping numeric(12, 2);
  v_flat numeric(12, 2);
  v_threshold numeric(12, 2);
  v_brands text[] := '{}';
  v_lines jsonb := '[]'::jsonb;
  v_order public.orders;
begin
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then raise exception 'Please enter a valid email address.' using errcode = '22023'; end if;
  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'Please enter your full name.' using errcode = '22023'; end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 10 then raise exception 'Please enter a valid phone number.' using errcode = '22023'; end if;
  if length(v_line1) < 4 or length(v_city) < 2 then raise exception 'Please enter a complete delivery address.' using errcode = '22023'; end if;
  if p_payment_method not in ('card', 'cash_on_delivery', 'bank_transfer', 'whatsapp') then raise exception 'Unsupported payment method.' using errcode = '22023'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your bag is empty.' using errcode = '22023'; end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many lines in one order.' using errcode = '22023'; end if;
  if length(coalesce(p_notes, '')) > 1000 then raise exception 'Order notes are too long.' using errcode = '22023'; end if;

  select count(distinct e ->> 'variant_id') into v_requested from jsonb_array_elements(p_items) e;

  for r in
    select v.id as variant_id, v.sku, v.color, v.size, v.price_override, v.is_active,
           p.id as product_id, p.brand, p.name, p.slug, p.price, p.sale_price, p.is_published,
           i.quantity as stock, q.qty,
           (select pi.url from public.product_images pi where pi.product_id = p.id
              order by (pi.color is not distinct from v.color) desc, pi.position limit 1) as image_url
    from (
      select (e ->> 'variant_id')::uuid as vid, sum((e ->> 'quantity')::int) as qty
      from jsonb_array_elements(p_items) e group by 1
    ) q
    join public.product_variants v on v.id = q.vid
    join public.products p on p.id = v.product_id
    join public.inventory i on i.variant_id = v.id
    order by v.id
    for update of i
  loop
    v_found := v_found + 1;
    if r.qty is null or r.qty < 1 or r.qty > 10 then
      raise exception 'Invalid quantity for %.', r.name using errcode = '22023';
    end if;
    if not r.is_published or not r.is_active then
      raise exception '% (% / %) is no longer available.', r.name, r.color, r.size using errcode = 'P0001';
    end if;
    if r.stock < r.qty then
      raise exception 'Only % left of % (% / %).', r.stock, r.name, r.color, r.size using errcode = 'P0001';
    end if;
    v_unit := coalesce(r.price_override, case when r.sale_price is not null and r.sale_price < r.price then r.sale_price else r.price end);
    v_subtotal := v_subtotal + v_unit * r.qty;
    if not (r.brand = any (v_brands)) then v_brands := v_brands || r.brand; end if;
    v_lines := v_lines || jsonb_build_object(
      'product_id', r.product_id, 'variant_id', r.variant_id, 'brand', r.brand, 'product_name', r.name,
      'product_slug', r.slug, 'sku', r.sku, 'color', r.color, 'size', r.size, 'image_url', r.image_url,
      'unit_price', v_unit, 'quantity', r.qty, 'line_total', v_unit * r.qty);
  end loop;

  if v_found <> v_requested then
    raise exception 'Some items in your bag are no longer available. Please review your bag.' using errcode = 'P0001';
  end if;

  select min(shipping_flat), min(free_shipping_threshold) into v_flat, v_threshold
  from public.store_settings where brand = any (v_brands);
  v_flat := coalesce(v_flat, 2000);
  v_threshold := coalesce(v_threshold, 30000);
  v_shipping := case when v_subtotal >= v_threshold then 0 else v_flat end;

  insert into public.orders (user_id, email, phone, customer_name, shipping_address, payment_method, subtotal, shipping_total, tax_total, total, brands, notes)
  values (
    auth.uid(), v_email, v_phone, v_name,
    jsonb_build_object('full_name', v_name, 'phone', v_phone, 'line1', v_line1, 'line2', nullif(trim(coalesce(p_shipping ->> 'line2', '')), ''),
                       'city', v_city, 'region', nullif(trim(coalesce(p_shipping ->> 'region', '')), ''),
                       'postal_code', nullif(trim(coalesce(p_shipping ->> 'postal_code', '')), ''), 'country', 'KZ'),
    p_payment_method, v_subtotal, v_shipping, 0, v_subtotal + v_shipping, v_brands, nullif(trim(coalesce(p_notes, '')), '')
  ) returning * into v_order;

  insert into public.order_items (order_id, product_id, variant_id, brand, product_name, product_slug, sku, color, size, image_url, unit_price, quantity, line_total)
  select v_order.id, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid, l ->> 'brand', l ->> 'product_name', l ->> 'product_slug',
         l ->> 'sku', l ->> 'color', l ->> 'size', l ->> 'image_url', (l ->> 'unit_price')::numeric, (l ->> 'quantity')::int, (l ->> 'line_total')::numeric
  from jsonb_array_elements(v_lines) l;

  update public.inventory i set quantity = i.quantity - (l ->> 'quantity')::int
  from jsonb_array_elements(v_lines) l where i.variant_id = (l ->> 'variant_id')::uuid;

  return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number, 'total', v_order.total, 'currency', v_order.currency);
end $$;
revoke all on function public.place_order(jsonb, jsonb, jsonb, text, text) from public;
grant execute on function public.place_order(jsonb, jsonb, jsonb, text, text) to anon, authenticated;

-- Guest order lookup now also returns the SKU and order notes (used in the WhatsApp message).
create or replace function public.get_order_summary(p_order_number text, p_email text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'status', o.status, 'payment_status', o.payment_status, 'payment_method', o.payment_method,
    'customer_name', o.customer_name, 'email', o.email, 'phone', o.phone, 'notes', o.notes, 'brands', o.brands,
    'subtotal', o.subtotal, 'shipping_total', o.shipping_total,
    'tax_total', o.tax_total, 'total', o.total, 'currency', o.currency, 'created_at', o.created_at,
    'tracking_number', o.tracking_number, 'tracking_url', o.tracking_url, 'shipping_address', o.shipping_address,
    'items', coalesce((select jsonb_agg(jsonb_build_object('product_name', i.product_name, 'brand', i.brand, 'sku', i.sku, 'color', i.color, 'size', i.size,
                       'quantity', i.quantity, 'unit_price', i.unit_price, 'line_total', i.line_total, 'image_url', i.image_url) order by i.product_name)
                       from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o
  where o.order_number = upper(trim(p_order_number)) and lower(o.email) = lower(trim(p_email));
$$;
revoke all on function public.get_order_summary(text, text) from public;
grant execute on function public.get_order_summary(text, text) to anon, authenticated;

-- ---------- storage: video + GIF ----------
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml', 'image/gif', 'video/mp4', 'video/webm']
where id = 'media';
