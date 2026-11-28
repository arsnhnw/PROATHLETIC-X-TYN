-- =====================================================================
-- Multilingual content (RU / KZ / EN).
-- Base text columns hold English; `translations` holds per-language
-- overrides: { "ru": { "name": "...", "description": "..." }, "kk": { ... } }.
-- The storefront falls back kk → ru → base.
-- =====================================================================
alter table public.products add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.categories add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.collections add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.banners add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.store_settings add column if not exists translations jsonb not null default '{}'::jsonb;

do $$
declare t text;
begin
  foreach t in array array['products', 'categories', 'collections', 'banners', 'store_settings'] loop
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_translations_object');
    execute format('alter table public.%I add constraint %I check (jsonb_typeof(translations) = ''object'')', t, t || '_translations_object');
  end loop;
end $$;

-- admin_save_product now also stores translations (same function, one extra column)
create or replace function public.admin_save_product(p jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v jsonb;
  v_vid uuid;
  v_keep uuid[] := '{}';
  v_img_keep uuid[] := '{}';
  v_iid uuid;
  v_tr jsonb := coalesce(p -> 'translations', '{}'::jsonb);
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  if jsonb_array_length(coalesce(p -> 'variants', '[]'::jsonb)) = 0 then raise exception 'A product needs at least one variant (colour/size).'; end if;
  if jsonb_typeof(v_tr) <> 'object' then v_tr := '{}'::jsonb; end if;

  if v_id is null then
    insert into public.products (brand, slug, name, category_id, short_description, description, details, specs, price, sale_price,
      is_featured, is_bestseller, is_new, is_limited, is_published, position, seo_title, seo_description, translations)
    values (p ->> 'brand', p ->> 'slug', p ->> 'name', nullif(p ->> 'category_id', '')::uuid, p ->> 'short_description', p ->> 'description',
      coalesce(array(select jsonb_array_elements_text(p -> 'details')), '{}'), coalesce(p -> 'specs', '{}'::jsonb),
      (p ->> 'price')::numeric, nullif(p ->> 'sale_price', '')::numeric,
      coalesce((p ->> 'is_featured')::boolean, false), coalesce((p ->> 'is_bestseller')::boolean, false), coalesce((p ->> 'is_new')::boolean, false),
      coalesce((p ->> 'is_limited')::boolean, false), coalesce((p ->> 'is_published')::boolean, false), coalesce((p ->> 'position')::int, 0),
      p ->> 'seo_title', p ->> 'seo_description', v_tr)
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
      seo_title = p ->> 'seo_title', seo_description = p ->> 'seo_description', translations = v_tr
    where id = v_id;
    if not found then raise exception 'Product not found'; end if;
  end if;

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

  delete from public.collection_products where product_id = v_id;
  insert into public.collection_products (collection_id, product_id, position)
  select (c)::uuid, v_id, coalesce((p ->> 'position')::int, 0) from jsonb_array_elements_text(coalesce(p -> 'collection_ids', '[]'::jsonb)) c;

  return v_id;
end $$;
revoke all on function public.admin_save_product(jsonb) from public;
grant execute on function public.admin_save_product(jsonb) to authenticated;
