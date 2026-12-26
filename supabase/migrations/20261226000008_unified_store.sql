-- =====================================================================
-- One store for both brands.
--   * site_settings: ONE row with everything that belongs to the whole site:
--     main video, WhatsApp number, contacts, social links
--   * products.in_collection: product is shown in the COLLECTION tab
--     (BESTSELLERS keeps using products.is_bestseller)
--   * request_whatsapp_order(): records a bag sent to WhatsApp as an order the
--     admin can see. Stock is taken when the admin CONFIRMS it, not on click:
--     the customer may never press "send" in WhatsApp.
-- Existing products, prices, orders and settings are not changed.
-- Re-runnable.
-- =====================================================================

-- ---------- site settings (single row) ----------
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  hero_video_url text check (hero_video_url is null or hero_video_url ~ '^(/|https?://)'),
  hero_video_path text,
  hero_mobile_video_url text check (hero_mobile_video_url is null or hero_mobile_video_url ~ '^(/|https?://)'),
  hero_mobile_video_path text,
  hero_poster_url text check (hero_poster_url is null or hero_poster_url ~ '^(/|https?://)'),
  hero_poster_path text,
  whatsapp_number text check (whatsapp_number is null or whatsapp_number ~ '^[0-9]{8,15}$'),
  contact_email text,
  phone text,
  address text,
  instagram text check (instagram is null or instagram ~ '^https://'),
  tiktok text check (tiktok is null or tiktok ~ '^https://'),
  youtube text check (youtube is null or youtube ~ '^https://'),
  updated_at timestamptz not null default now()
);
drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;
drop policy if exists "site settings readable" on public.site_settings;
drop policy if exists "admin writes site settings" on public.site_settings;
create policy "site settings readable" on public.site_settings for select using (true);
create policy "admin writes site settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- Existing project: carry over what the store already uses. (On a new project
-- these tables are still empty and supabase/seed.sql creates the row instead.)
insert into public.site_settings (id, hero_video_url, hero_mobile_video_url, hero_poster_url, whatsapp_number, contact_email, phone, address, instagram)
select 1, b.video_url, b.mobile_video_url, case when b.image_url ~ '^(/|https?://)' then b.image_url end,
       (select whatsapp_number from public.store_settings where whatsapp_number is not null order by brand desc limit 1),
       s.contact_email, s.phone, s.address, case when s.instagram ~ '^https://' then s.instagram end
from public.store_settings s
left join lateral (
  select * from public.banners where placement = 'hero' and is_active and video_url is not null
  order by (brand = 'proathletic') desc, position limit 1
) b on true
where s.brand = 'tyn'
on conflict (id) do nothing;

-- ---------- COLLECTION tab ----------
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'products' and column_name = 'in_collection') then
    alter table public.products add column in_collection boolean not null default false;
    -- start with the current drops: everything already marked "new" or "limited"
    update public.products set in_collection = true where is_new or is_limited;
  end if;
end $$;

-- admin_save_product: the function from migration 005 keeps doing the work (it
-- becomes admin_save_product_base); this wrapper stores the new flag in the same
-- transaction. The rename happens once, so this file can be re-run on its own.
do $$
begin
  if to_regprocedure('public.admin_save_product_base(jsonb)') is null then
    alter function public.admin_save_product(jsonb) rename to admin_save_product_base;
  end if;
end $$;
revoke all on function public.admin_save_product_base(jsonb) from public, anon;
grant execute on function public.admin_save_product_base(jsonb) to authenticated;

create or replace function public.admin_save_product(p jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare v_id uuid;
begin
  v_id := public.admin_save_product_base(p);
  if p ? 'in_collection' then
    update public.products set in_collection = coalesce((p ->> 'in_collection')::boolean, false) where id = v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.admin_save_product(jsonb) from public, anon;
grant execute on function public.admin_save_product(jsonb) to authenticated;

-- ---------- orders sent from the bag to WhatsApp ----------
-- The customer gives no email in this flow; name and phone are optional.
alter table public.orders alter column email drop not null;
-- Random id kept in the customer's browser: pressing the button again updates
-- the same request instead of creating a duplicate.
alter table public.orders add column if not exists client_token uuid;
create unique index if not exists orders_client_token_idx on public.orders (client_token) where client_token is not null;

create or replace function public.request_whatsapp_order(p_token uuid, p_items jsonb, p_customer jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_name text := left(trim(coalesce(p_customer ->> 'name', '')), 120);
  v_phone text := nullif(left(trim(coalesce(p_customer ->> 'phone', '')), 40), '');
  v_number text;
  v_requested int;
  v_found int := 0;
  r record;
  v_unit numeric(12, 2);
  v_total numeric(12, 2) := 0;
  v_brands text[] := '{}';
  v_lines jsonb := '[]'::jsonb;
  v_order public.orders;
begin
  if p_token is null then raise exception 'Missing request id.' using errcode = '22023'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your bag is empty.' using errcode = '22023'; end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many lines in one order.' using errcode = '22023'; end if;
  -- flood guard: this function is public (WhatsApp itself keeps working when it refuses)
  if (select count(*) from public.orders where client_token is not null and created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Too many requests. Please try again later.' using errcode = 'P0001';
  end if;

  select count(distinct e ->> 'variant_id') into v_requested from jsonb_array_elements(p_items) e;
  -- prices, names and availability come from the database, never from the browser
  for r in
    select v.id as variant_id, v.sku, v.color, v.size, v.price_override, v.is_active,
           p.id as product_id, p.brand, p.name, p.slug, p.price, p.sale_price, p.is_published, q.qty,
           (select pi.url from public.product_images pi where pi.product_id = p.id
              order by (pi.color is not distinct from v.color) desc, pi.position limit 1) as image_url
    from (
      select (e ->> 'variant_id')::uuid as vid, sum((e ->> 'quantity')::int) as qty
      from jsonb_array_elements(p_items) e group by 1
    ) q
    join public.product_variants v on v.id = q.vid
    join public.products p on p.id = v.product_id
    order by p.brand desc, p.name, v.id
  loop
    v_found := v_found + 1;
    if r.qty is null or r.qty < 1 or r.qty > 10 then raise exception 'Invalid quantity for %.', r.name using errcode = '22023'; end if;
    if not r.is_published or not r.is_active then raise exception '% (% / %) is no longer available.', r.name, r.color, r.size using errcode = 'P0001'; end if;
    v_unit := coalesce(r.price_override, case when r.sale_price is not null and r.sale_price < r.price then r.sale_price else r.price end);
    v_total := v_total + v_unit * r.qty;
    if not (r.brand = any (v_brands)) then v_brands := v_brands || r.brand; end if;
    v_lines := v_lines || jsonb_build_object(
      'product_id', r.product_id, 'variant_id', r.variant_id, 'brand', r.brand, 'product_name', r.name,
      'product_slug', r.slug, 'sku', r.sku, 'color', r.color, 'size', r.size, 'image_url', r.image_url,
      'unit_price', v_unit, 'quantity', r.qty, 'line_total', v_unit * r.qty);
  end loop;
  if v_found <> v_requested then raise exception 'Some items in your bag are no longer available. Please review your bag.' using errcode = 'P0001'; end if;

  -- the same number is printed in the WhatsApp message (lib/whatsapp.ts)
  v_number := 'WA-' || upper(left(replace(p_token::text, '-', ''), 8));

  select * into v_order from public.orders where client_token = p_token for update;
  if found and v_order.status = 'pending' and v_order.payment_status = 'unpaid' then
    -- not handled by the shop yet: the customer edited the bag and sent it again
    update public.orders set
      customer_name = coalesce(nullif(v_name, ''), customer_name), phone = coalesce(v_phone, phone),
      subtotal = v_total, total = v_total, brands = v_brands
    where id = v_order.id returning * into v_order;
    delete from public.order_items where order_id = v_order.id;
  else
    if v_order.id is not null then
      -- already confirmed or closed: keep it untouched and start a new request
      update public.orders set client_token = null where id = v_order.id;
      v_number := v_number || '-' || ((select count(*) from public.orders where order_number like v_number || '%') + 1);
    end if;
    -- inventory_released = true: no stock is held until the admin confirms
    insert into public.orders (order_number, client_token, user_id, email, phone, customer_name, shipping_address, payment_method, subtotal, shipping_total, tax_total, total, brands, inventory_released)
    values (v_number, p_token, auth.uid(), null, v_phone, v_name, '{}'::jsonb, 'whatsapp', v_total, 0, 0, v_total, v_brands, true)
    returning * into v_order;
  end if;

  insert into public.order_items (order_id, product_id, variant_id, brand, product_name, product_slug, sku, color, size, image_url, unit_price, quantity, line_total)
  select v_order.id, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid, l ->> 'brand', l ->> 'product_name', l ->> 'product_slug',
         l ->> 'sku', l ->> 'color', l ->> 'size', l ->> 'image_url', (l ->> 'unit_price')::numeric, (l ->> 'quantity')::int, (l ->> 'line_total')::numeric
  from jsonb_array_elements(v_lines) l;

  return jsonb_build_object('order_number', v_order.order_number, 'total', v_order.total);
end $$;
revoke all on function public.request_whatsapp_order(uuid, jsonb, jsonb) from public;
grant execute on function public.request_whatsapp_order(uuid, jsonb, jsonb) to anon, authenticated;

-- ---------- stock follows the order status ----------
-- Cancelling returns stock once (as before). New: an order that holds no stock
-- (a WhatsApp request, or a cancelled order that is re-opened) takes it when it
-- moves to confirmed / processing / shipped / delivered.
create or replace function public.release_inventory_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' and not old.inventory_released then
    update public.inventory i set quantity = i.quantity + oi.quantity
    from public.order_items oi where oi.order_id = new.id and oi.variant_id = i.variant_id;
    new.inventory_released := true;
  elsif new.status in ('confirmed', 'processing', 'shipped', 'delivered') and old.inventory_released then
    for r in
      select oi.product_name, oi.color, oi.size, oi.quantity, i.variant_id, i.quantity as stock
      from public.order_items oi join public.inventory i on i.variant_id = oi.variant_id
      where oi.order_id = new.id order by i.variant_id for update of i
    loop
      if r.stock < r.quantity then
        raise exception 'Not enough stock: % (% / %) — % left, % needed.', r.product_name, r.color, r.size, r.stock, r.quantity using errcode = 'P0001';
      end if;
      update public.inventory set quantity = quantity - r.quantity where variant_id = r.variant_id;
    end loop;
    new.inventory_released := false;
  end if;
  return new;
end $$;

-- ---------- dashboard: WhatsApp requests count as sales only once confirmed ----------
create or replace function public.admin_dashboard(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  with sales as (
    select * from orders where status not in ('cancelled', 'refunded') and not (payment_method = 'whatsapp' and status = 'pending')
  )
  select jsonb_build_object(
    'orders_total', (select count(*) from orders),
    'orders_period', (select count(*) from orders where created_at > now() - make_interval(days => p_days)),
    'revenue_total', (select coalesce(sum(total), 0) from sales),
    'revenue_period', (select coalesce(sum(total), 0) from sales where created_at > now() - make_interval(days => p_days)),
    'revenue_paid', (select coalesce(sum(total), 0) from orders where payment_status = 'paid'),
    'products_total', (select count(*) from products),
    'products_published', (select count(*) from products where is_published),
    'low_stock', (select count(*) from inventory i join product_variants pv on pv.id = i.variant_id where pv.is_active and i.quantity <= i.low_stock_threshold),
    'status_counts', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from orders group by status) s),
    'brand_revenue', (select coalesce(jsonb_object_agg(brand, amount), '{}'::jsonb) from (
        select oi.brand, sum(oi.line_total) amount from order_items oi join sales o on o.id = oi.order_id group by oi.brand) b),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'revenue', coalesce(x.rev, 0), 'orders', coalesce(x.n, 0)) order by d), '[]'::jsonb)
        from generate_series(current_date - (p_days - 1), current_date, interval '1 day') d
        left join (select created_at::date as day, sum(total) as rev, count(*) as n from sales group by 1) x on x.day = d::date),
    'subscribers', (select count(*) from newsletter_subscribers),
    'unread_messages', (select count(*) from contact_messages where not is_read)
  ) into v;
  return v;
end $$;
revoke all on function public.admin_dashboard(int) from public;
grant execute on function public.admin_dashboard(int) to authenticated;

-- ---------- customers: WhatsApp orders have a phone but no email ----------
create or replace function public.admin_customers() returns table (email text, name text, phone text, orders bigint, spent numeric, last_order timestamptz, is_subscriber boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  return query
    with src as (
      select o.*, coalesce(lower(o.email), 'tel:' || nullif(regexp_replace(coalesce(o.phone, ''), '\D', '', 'g'), '')) as k from public.orders o
    ), agg as (
      select max(lower(o.email)) as em, (array_agg(o.customer_name order by o.created_at desc))[1] as nm, (array_agg(o.phone order by o.created_at desc))[1] as ph,
             count(*) as n, coalesce(sum(o.total) filter (where o.status not in ('cancelled', 'refunded') and not (o.payment_method = 'whatsapp' and o.status = 'pending')), 0) as spent_sum, max(o.created_at) as last_at
      from src o where o.k is not null group by o.k
    )
    select a.em, a.nm, a.ph, a.n, a.spent_sum, a.last_at, exists (select 1 from public.newsletter_subscribers ns where ns.email = a.em)
    from agg a order by a.last_at desc;
end $$;
revoke all on function public.admin_customers() from public;
grant execute on function public.admin_customers() to authenticated;
