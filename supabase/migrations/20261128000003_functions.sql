-- =====================================================================
-- Server-side business logic (Postgres functions)
-- =====================================================================

-- ---------------------------------------------------------------------
-- place_order: the ONLY way to create an order.
-- Prices, availability and shipping are computed here from the database;
-- the client sends variant ids + quantities only. Inventory rows are locked
-- (FOR UPDATE) and decremented in the same transaction, so two shoppers
-- cannot buy the last unit twice.
-- ---------------------------------------------------------------------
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
  -- ---- input validation ----
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then raise exception 'Please enter a valid email address.' using errcode = '22023'; end if;
  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'Please enter your full name.' using errcode = '22023'; end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 10 then raise exception 'Please enter a valid phone number.' using errcode = '22023'; end if;
  if length(v_line1) < 4 or length(v_city) < 2 then raise exception 'Please enter a complete delivery address.' using errcode = '22023'; end if;
  if p_payment_method not in ('card', 'cash_on_delivery', 'bank_transfer') then raise exception 'Unsupported payment method.' using errcode = '22023'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your bag is empty.' using errcode = '22023'; end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many lines in one order.' using errcode = '22023'; end if;
  if length(coalesce(p_notes, '')) > 1000 then raise exception 'Order notes are too long.' using errcode = '22023'; end if;

  select count(distinct e ->> 'variant_id') into v_requested from jsonb_array_elements(p_items) e;

  -- ---- price + stock check with row locks ----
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

  -- ---- shipping: cheapest flat rate of the brands involved; free above the lowest threshold ----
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

-- ---------------------------------------------------------------------
-- Return stock when an order is cancelled (once).
-- ---------------------------------------------------------------------
create or replace function public.release_inventory_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' and not old.inventory_released then
    update public.inventory i set quantity = i.quantity + oi.quantity
    from public.order_items oi where oi.order_id = new.id and oi.variant_id = i.variant_id;
    new.inventory_released := true;
  end if;
  return new;
end $$;
drop trigger if exists orders_release_inventory on public.orders;
create trigger orders_release_inventory before update of status on public.orders for each row execute function public.release_inventory_on_cancel();

-- ---------------------------------------------------------------------
-- Guest order lookup (order number + email must both match).
-- ---------------------------------------------------------------------
create or replace function public.get_order_summary(p_order_number text, p_email text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'status', o.status, 'payment_status', o.payment_status, 'payment_method', o.payment_method,
    'customer_name', o.customer_name, 'email', o.email, 'subtotal', o.subtotal, 'shipping_total', o.shipping_total,
    'tax_total', o.tax_total, 'total', o.total, 'currency', o.currency, 'created_at', o.created_at,
    'tracking_number', o.tracking_number, 'tracking_url', o.tracking_url, 'shipping_address', o.shipping_address,
    'items', coalesce((select jsonb_agg(jsonb_build_object('product_name', i.product_name, 'brand', i.brand, 'color', i.color, 'size', i.size,
                       'quantity', i.quantity, 'unit_price', i.unit_price, 'line_total', i.line_total, 'image_url', i.image_url) order by i.product_name)
                       from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o
  where o.order_number = upper(trim(p_order_number)) and lower(o.email) = lower(trim(p_email));
$$;
revoke all on function public.get_order_summary(text, text) from public;
grant execute on function public.get_order_summary(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------
create or replace function public.subscribe_newsletter(p_email text, p_brand text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if lower(trim(p_email)) !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then raise exception 'Please enter a valid email address.'; end if;
  if p_brand is not null and p_brand not in ('tyn', 'proathletic') then raise exception 'Unknown brand.'; end if;
  insert into public.newsletter_subscribers (email, brand) values (lower(trim(p_email)), p_brand) on conflict do nothing;
end $$;
revoke all on function public.subscribe_newsletter(text, text) from public;
grant execute on function public.subscribe_newsletter(text, text) to anon, authenticated;

create or replace function public.submit_contact_message(p_brand text, p_name text, p_email text, p_subject text, p_message text) returns void
language plpgsql security definer set search_path = public as $$
begin
  -- naive flood protection: max 5 messages per email per hour
  if (select count(*) from public.contact_messages where lower(email) = lower(trim(p_email)) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages — please try again later.';
  end if;
  insert into public.contact_messages (brand, name, email, subject, message)
  values (p_brand, trim(p_name), lower(trim(p_email)), nullif(trim(coalesce(p_subject, '')), ''), trim(p_message));
end $$;
revoke all on function public.submit_contact_message(text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Admin: atomic product save (product + images + variants + stock + collections).
-- SECURITY INVOKER: every statement is still checked by RLS (admin only).
-- ---------------------------------------------------------------------
create or replace function public.admin_save_product(p jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v jsonb;
  v_vid uuid;
  v_keep uuid[] := '{}';
  v_img_keep uuid[] := '{}';
  v_iid uuid;
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  if jsonb_array_length(coalesce(p -> 'variants', '[]'::jsonb)) = 0 then raise exception 'A product needs at least one variant (colour/size).'; end if;

  if v_id is null then
    insert into public.products (brand, slug, name, category_id, short_description, description, details, specs, price, sale_price,
      is_featured, is_bestseller, is_new, is_limited, is_published, position, seo_title, seo_description)
    values (p ->> 'brand', p ->> 'slug', p ->> 'name', nullif(p ->> 'category_id', '')::uuid, p ->> 'short_description', p ->> 'description',
      coalesce(array(select jsonb_array_elements_text(p -> 'details')), '{}'), coalesce(p -> 'specs', '{}'::jsonb),
      (p ->> 'price')::numeric, nullif(p ->> 'sale_price', '')::numeric,
      coalesce((p ->> 'is_featured')::boolean, false), coalesce((p ->> 'is_bestseller')::boolean, false), coalesce((p ->> 'is_new')::boolean, false),
      coalesce((p ->> 'is_limited')::boolean, false), coalesce((p ->> 'is_published')::boolean, false), coalesce((p ->> 'position')::int, 0),
      p ->> 'seo_title', p ->> 'seo_description')
    returning id into v_id;
  else
    update public.products set
      brand = p ->> 'brand', slug = p ->> 'slug', name = p ->> 'name', category_id = nullif(p ->> 'category_id', '')::uuid,
      short_description = p ->> 'short_description', description = p ->> 'description',
      details = coalesce(array(select jsonb_array_elements_text(p -> 'details')), '{}'), specs = coalesce(p -> 'specs', '{}'::jsonb),
      price = (p ->> 'price')::numeric, sale_price = nullif(p ->> 'sale_price', '')::numeric,
      is_featured = coalesce((p ->> 'is_featured')::boolean, false), is_bestseller = coalesce((p ->> 'is_bestseller')::boolean, false),
      is_new = coalesce((p ->> 'is_new')::boolean, false), is_limited = coalesce((p ->> 'is_limited')::boolean, false),
      is_published = coalesce((p ->> 'is_published')::boolean, false), position = coalesce((p ->> 'position')::int, 0),
      seo_title = p ->> 'seo_title', seo_description = p ->> 'seo_description'
    where id = v_id;
    if not found then raise exception 'Product not found'; end if;
  end if;

  -- images (ordered list replaces the previous one)
  for v in select * from jsonb_array_elements(coalesce(p -> 'images', '[]'::jsonb)) loop
    v_iid := nullif(v ->> 'id', '')::uuid;
    if v_iid is not null and exists (select 1 from public.product_images where id = v_iid and product_id = v_id) then
      update public.product_images set url = v ->> 'url', storage_path = v ->> 'storage_path', alt = v ->> 'alt', color = nullif(v ->> 'color', ''), position = (v ->> 'position')::int where id = v_iid;
    else
      insert into public.product_images (product_id, url, storage_path, alt, color, position)
      values (v_id, v ->> 'url', v ->> 'storage_path', v ->> 'alt', nullif(v ->> 'color', ''), coalesce((v ->> 'position')::int, 0)) returning id into v_iid;
    end if;
    v_img_keep := v_img_keep || v_iid;
  end loop;
  delete from public.product_images where product_id = v_id and not (id = any (v_img_keep));

  -- variants + per-variant stock
  for v in select * from jsonb_array_elements(p -> 'variants') loop
    v_vid := nullif(v ->> 'id', '')::uuid;
    if v_vid is not null and exists (select 1 from public.product_variants where id = v_vid and product_id = v_id) then
      update public.product_variants set sku = v ->> 'sku', color = v ->> 'color', color_hex = nullif(v ->> 'color_hex', ''), size = v ->> 'size',
        price_override = nullif(v ->> 'price_override', '')::numeric, position = coalesce((v ->> 'position')::int, 0), is_active = coalesce((v ->> 'is_active')::boolean, true)
      where id = v_vid;
    else
      insert into public.product_variants (product_id, sku, color, color_hex, size, price_override, position, is_active)
      values (v_id, v ->> 'sku', v ->> 'color', nullif(v ->> 'color_hex', ''), v ->> 'size', nullif(v ->> 'price_override', '')::numeric,
        coalesce((v ->> 'position')::int, 0), coalesce((v ->> 'is_active')::boolean, true))
      returning id into v_vid;
    end if;
    insert into public.inventory (variant_id, quantity) values (v_vid, greatest(0, coalesce((v ->> 'stock')::int, 0)))
    on conflict (variant_id) do update set quantity = excluded.quantity;
    v_keep := v_keep || v_vid;
  end loop;
  delete from public.product_variants where product_id = v_id and not (id = any (v_keep));

  -- collections
  delete from public.collection_products where product_id = v_id;
  insert into public.collection_products (collection_id, product_id, position)
  select (c)::uuid, v_id, coalesce((p ->> 'position')::int, 0) from jsonb_array_elements_text(coalesce(p -> 'collection_ids', '[]'::jsonb)) c;

  return v_id;
end $$;
revoke all on function public.admin_save_product(jsonb) from public;
grant execute on function public.admin_save_product(jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- Admin dashboard figures.
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  select jsonb_build_object(
    'orders_total', (select count(*) from orders),
    'orders_period', (select count(*) from orders where created_at > now() - make_interval(days => p_days)),
    'revenue_total', (select coalesce(sum(total), 0) from orders where status not in ('cancelled', 'refunded')),
    'revenue_period', (select coalesce(sum(total), 0) from orders where status not in ('cancelled', 'refunded') and created_at > now() - make_interval(days => p_days)),
    'revenue_paid', (select coalesce(sum(total), 0) from orders where payment_status = 'paid'),
    'products_total', (select count(*) from products),
    'products_published', (select count(*) from products where is_published),
    'low_stock', (select count(*) from inventory i join product_variants pv on pv.id = i.variant_id where pv.is_active and i.quantity <= i.low_stock_threshold),
    'status_counts', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from orders group by status) s),
    'brand_revenue', (select coalesce(jsonb_object_agg(brand, amount), '{}'::jsonb) from (
        select oi.brand, sum(oi.line_total) amount from order_items oi join orders o on o.id = oi.order_id
        where o.status not in ('cancelled', 'refunded') group by oi.brand) b),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'revenue', coalesce(x.rev, 0), 'orders', coalesce(x.n, 0)) order by d), '[]'::jsonb)
        from generate_series(current_date - (p_days - 1), current_date, interval '1 day') d
        left join (select created_at::date as day, sum(total) as rev, count(*) as n from orders where status not in ('cancelled', 'refunded') group by 1) x on x.day = d::date),
    'subscribers', (select count(*) from newsletter_subscribers),
    'unread_messages', (select count(*) from contact_messages where not is_read)
  ) into v;
  return v;
end $$;
revoke all on function public.admin_dashboard(int) from public;
grant execute on function public.admin_dashboard(int) to authenticated;

-- Customers = everyone who ordered (guests included), aggregated by email.
create or replace function public.admin_customers() returns table (email text, name text, phone text, orders bigint, spent numeric, last_order timestamptz, is_subscriber boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  return query
    with agg as (
      select lower(o.email) as em, (array_agg(o.customer_name order by o.created_at desc))[1] as nm, (array_agg(o.phone order by o.created_at desc))[1] as ph,
             count(*) as n, coalesce(sum(o.total) filter (where o.status not in ('cancelled', 'refunded')), 0) as spent_sum, max(o.created_at) as last_at
      from public.orders o group by lower(o.email)
    )
    select a.em, a.nm, a.ph, a.n, a.spent_sum, a.last_at, exists (select 1 from public.newsletter_subscribers ns where ns.email = a.em)
    from agg a order by a.last_at desc;
end $$;
revoke all on function public.admin_customers() from public;
grant execute on function public.admin_customers() to authenticated;
