-- Security + checkout tests. Each block raises an exception on failure.
\set ON_ERROR_STOP 1
\echo '--- setup users'
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'owner@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'shopper@example.com');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000a', 'owner');
update public.products set is_published = false where slug = 'team-duffel';

-- ===================================================================== anon
begin;
set local role anon;
\echo 'T1 anon sees only published products'
do $$ begin
  if exists (select 1 from public.products where slug = 'team-duffel') then raise exception 'FAIL: unpublished product visible to anon'; end if;
  if (select count(*) from public.products) <> 48 then raise exception 'FAIL: expected 48 published products, got %', (select count(*) from public.products); end if;
  if exists (select 1 from public.product_variants v join public.products p on p.id = v.product_id where p.slug = 'team-duffel') then raise exception 'FAIL: variants of unpublished product visible'; end if;
end $$;
\echo 'T2 anon cannot write catalog'
do $$ begin
  begin
    insert into public.products (brand, slug, name, price) values ('tyn', 'hack', 'Hack', 1);
    raise exception 'FAIL: anon inserted a product';
  exception when insufficient_privilege then null; end;
  begin
    update public.products set price = 1 where slug = 'teren-tee';
  exception when insufficient_privilege then null; end;
  if (select price from public.products where slug = 'teren-tee') = 1 then raise exception 'FAIL: anon changed a price'; end if;
  begin
    update public.inventory set quantity = 999;
  exception when insufficient_privilege then null; end;
  if exists (select 1 from public.inventory where quantity = 999) then raise exception 'FAIL: anon changed stock'; end if;
end $$;
\echo 'T3 anon cannot insert or read orders directly'
do $$ begin
  begin
    insert into public.orders (email, customer_name, shipping_address, payment_method, subtotal, total) values ('a@b.cd', 'X', '{}', 'card', 0, 0);
    raise exception 'FAIL: anon inserted order directly';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000b', 'admin');
    raise exception 'FAIL: anon granted a role';
  exception when insufficient_privilege then null; end;
end $$;
commit;

-- ===================================================================== checkout
\echo 'T4 place_order computes prices server-side and decrements stock'
create temp table t_ctx as
select v.id as vid, i.quantity as stock_before, p.sale_price
from public.product_variants v join public.inventory i on i.variant_id = v.id join public.products p on p.id = v.product_id
where p.slug = 'teren-tee' and i.quantity >= 3 order by v.sku limit 1;
grant select on t_ctx to anon, authenticated;
begin;
set local role anon;
select set_config('test.result', (public.place_order(
  jsonb_build_array(jsonb_build_object('variant_id', (select vid from t_ctx), 'quantity', 2, 'price', 1)),
  '{"email":"Guest@Example.com","name":"Aigerim Test","phone":"+7 700 123 45 67"}',
  '{"line1":"Abay ave 10, apt 5","city":"Almaty"}', 'cash_on_delivery', 'Ring the bell'))::text, false);
commit;
do $$
declare r jsonb := current_setting('test.result')::jsonb; o public.orders;
begin
  select * into o from public.orders where order_number = r ->> 'order_number';
  if o.subtotal <> 15900 * 2 then raise exception 'FAIL: subtotal %, expected sale price 2x15900', o.subtotal; end if;
  if o.shipping_total <> 0 then raise exception 'FAIL: expected free shipping over 30000, got %', o.shipping_total; end if;
  if o.email <> 'guest@example.com' then raise exception 'FAIL: email not normalised'; end if;
  if o.payment_status <> 'unpaid' or o.status <> 'pending' then raise exception 'FAIL: new order must be pending/unpaid'; end if;
  if (select quantity from public.inventory where variant_id = (select vid from t_ctx)) <> (select stock_before from t_ctx) - 2 then raise exception 'FAIL: stock not decremented'; end if;
  if (select count(*) from public.order_items where order_id = o.id) <> 1 then raise exception 'FAIL: order items'; end if;
  raise notice 'order % total %', o.order_number, o.total;
end $$;

\echo 'T5 shipping is charged below the free threshold'
update public.store_settings set shipping_flat = 2000, free_shipping_threshold = 30000;
begin;
set local role anon;
select set_config('test.result2', (public.place_order(
  (select jsonb_build_array(jsonb_build_object('variant_id', v.id, 'quantity', 1)) from public.product_variants v join public.inventory i on i.variant_id = v.id join public.products p on p.id = v.product_id where p.slug = 'performance-cap' and i.quantity > 0 limit 1),
  '{"email":"cap@example.com","name":"Cap Buyer","phone":"87001234567"}', '{"line1":"Dostyk 5","city":"Astana"}', 'bank_transfer'))::text, false);
commit;
do $$ declare o public.orders; begin
  select * into o from public.orders where order_number = current_setting('test.result2')::jsonb ->> 'order_number';
  if o.shipping_total <> 2000 or o.total <> 9900 + 2000 then raise exception 'FAIL: shipping % total %', o.shipping_total, o.total; end if;
end $$;

\echo 'T6 overselling, unpublished items and bad input are rejected'
begin;
set local role anon;
do $$ declare vid uuid; begin
  select v.id into vid from public.product_variants v join public.inventory i on i.variant_id = v.id where i.quantity = 0 limit 1;
  begin
    perform public.place_order(jsonb_build_array(jsonb_build_object('variant_id', vid, 'quantity', 1)), '{"email":"a@b.cd","name":"Ab Cd","phone":"87001234567"}', '{"line1":"Street 1","city":"Almaty"}', 'cash_on_delivery');
    raise exception 'FAIL: sold-out variant was ordered';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
  begin
    perform public.place_order(jsonb_build_array(jsonb_build_object('variant_id', (select id from public.product_variants limit 1), 'quantity', 1)), '{"email":"not-an-email","name":"Ab","phone":"1"}', '{"line1":"x","city":"y"}', 'cash_on_delivery');
    raise exception 'FAIL: invalid customer accepted';
  exception when invalid_parameter_value then null; end;
end $$;
commit;
do $$ declare vid uuid; begin
  select v.id into vid from public.product_variants v join public.products p on p.id = v.product_id where p.slug = 'team-duffel' limit 1;
  perform set_config('test.duffel', vid::text, false);
end $$;
begin;
set local role anon;
do $$ begin
  perform public.place_order(jsonb_build_array(jsonb_build_object('variant_id', current_setting('test.duffel')::uuid, 'quantity', 1)), '{"email":"a@b.cd","name":"Ab Cd","phone":"87001234567"}', '{"line1":"Street 1","city":"Almaty"}', 'cash_on_delivery');
  raise exception 'FAIL: unpublished product was ordered';
exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if;
end $$;
commit;

\echo 'T7 guest order lookup needs order number AND email'
begin;
set local role anon;
do $$ declare n text := current_setting('test.result')::jsonb ->> 'order_number'; begin
  if public.get_order_summary(n, 'guest@example.com') is null then raise exception 'FAIL: lookup with correct email'; end if;
  if public.get_order_summary(n, 'someone@else.com') is not null then raise exception 'FAIL: lookup with wrong email leaked order'; end if;
  begin
    if exists (select 1 from public.orders) then raise exception 'FAIL: anon can read orders table'; end if;
  exception when insufficient_privilege then null; end;
end $$;
commit;

-- ===================================================================== non-admin user
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
\echo 'T8 signed-in non-admin has no admin powers'
do $$ begin
  if public.is_admin() then raise exception 'FAIL: shopper is admin'; end if;
  begin perform public.admin_dashboard(30); raise exception 'FAIL: shopper read dashboard';
  exception when insufficient_privilege then null; end;
  update public.products set price = 1;
  if exists (select 1 from public.products where price = 1) then raise exception 'FAIL: shopper changed prices'; end if;
  if exists (select 1 from public.orders) then raise exception 'FAIL: shopper sees other people''s orders'; end if;
  begin insert into storage.objects (bucket_id, name) values ('media', 'x.jpg'); raise exception 'FAIL: shopper uploaded a file';
  exception when insufficient_privilege then null; end;
  begin insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000b', 'admin'); raise exception 'FAIL: self-granted admin';
  exception when insufficient_privilege then null; end;
end $$;
commit;

-- ===================================================================== admin
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
\echo 'T9 admin can manage catalog, orders and uploads'
do $$ declare pid uuid; d jsonb; cat uuid; col uuid; begin
  if not public.is_admin() then raise exception 'FAIL: owner not admin'; end if;
  select id into cat from public.categories where brand = 'tyn' and slug = 't-shirts';
  select id into col from public.collections where brand = 'tyn' and slug = 'belgi';
  pid := public.admin_save_product(jsonb_build_object(
    'brand', 'tyn', 'slug', 'test-tee', 'name', 'Test Tee', 'category_id', cat, 'price', 10000, 'sale_price', 8000, 'is_published', true,
    'details', jsonb_build_array('a', 'b'), 'collection_ids', jsonb_build_array(col),
    'images', jsonb_build_array(jsonb_build_object('url', 'https://x/1.jpg', 'position', 0)),
    'variants', jsonb_build_array(jsonb_build_object('sku', 'TEST-1-M', 'color', 'Black', 'size', 'M', 'stock', 5), jsonb_build_object('sku', 'TEST-1-L', 'color', 'Black', 'size', 'L', 'stock', 0))));
  if (select count(*) from public.product_variants where product_id = pid) <> 2 then raise exception 'FAIL: variants not saved'; end if;
  if (select quantity from public.inventory i join public.product_variants v on v.id = i.variant_id where v.sku = 'TEST-1-M') <> 5 then raise exception 'FAIL: stock not saved'; end if;
  -- edit: drop one variant, change stock
  perform public.admin_save_product(jsonb_build_object('id', pid, 'brand', 'tyn', 'slug', 'test-tee', 'name', 'Test Tee 2', 'price', 12000, 'is_published', true,
    'variants', jsonb_build_array(jsonb_build_object('id', (select id from public.product_variants where sku = 'TEST-1-M'), 'sku', 'TEST-1-M', 'color', 'Black', 'size', 'M', 'stock', 7))));
  if (select count(*) from public.product_variants where product_id = pid) <> 1 then raise exception 'FAIL: variant not removed'; end if;
  if (select name from public.products where id = pid) <> 'Test Tee 2' then raise exception 'FAIL: product not updated'; end if;
  perform public.admin_save_product(jsonb_build_object('id', pid, 'brand', 'tyn', 'slug', 'test-tee', 'name', 'Test Tee 2', 'price', 12000, 'is_published', true,
    'translations', jsonb_build_object('ru', jsonb_build_object('name', 'Тестовая футболка'), 'kk', jsonb_build_object('name', 'Сынақ футболкасы')),
    'variants', jsonb_build_array(jsonb_build_object('id', (select id from public.product_variants where sku = 'TEST-1-M'), 'sku', 'TEST-1-M', 'color', 'Black', 'size', 'M', 'stock', 7))));
  if (select translations -> 'ru' ->> 'name' from public.products where id = pid) <> 'Тестовая футболка' then raise exception 'FAIL: translations not saved'; end if;
  begin
    perform public.admin_save_product(jsonb_build_object('brand', 'tyn', 'slug', 'bad-sale', 'name', 'Bad', 'price', 100, 'sale_price', 200, 'variants', jsonb_build_array(jsonb_build_object('sku', 'BAD-1', 'color', 'X', 'size', 'M'))));
    raise exception 'FAIL: sale price above price accepted';
  exception when check_violation then null; end;
  d := public.admin_dashboard(30);
  if (d ->> 'orders_total')::int < 2 then raise exception 'FAIL: dashboard orders %', d; end if;
  if (select count(*) from public.orders) < 2 then raise exception 'FAIL: admin cannot see orders'; end if;
  insert into storage.objects (bucket_id, name) values ('media', 'products/test.jpg');
  if (select count(*) from public.admin_customers()) < 2 then raise exception 'FAIL: customers'; end if;
end $$;
\echo 'T11 seed translations present'
do $$ begin
  if (select translations -> 'ru' ->> 'name' from public.categories where brand = 'tyn' and slug = 't-shirts') <> 'Футболки' then raise exception 'FAIL: category translation'; end if;
  if (select translations -> 'ru' ->> 'short_description' from public.products where slug = 'teren-tee') is null then raise exception 'FAIL: product translation'; end if;
  if jsonb_array_length(coalesce((select translations -> 'kk' -> 'announcements' from public.store_settings where brand = 'tyn'), '[]')) = 0 then raise exception 'FAIL: settings translation'; end if;
end $$;
\echo 'T10 cancelling an order returns stock exactly once'
do $$ declare before int; n text := current_setting('test.result')::jsonb ->> 'order_number'; vid uuid; begin
  select variant_id into vid from public.order_items oi join public.orders o on o.id = oi.order_id where o.order_number = n;
  select quantity into before from public.inventory where variant_id = vid;
  update public.orders set status = 'cancelled' where order_number = n;
  update public.orders set status = 'pending' where order_number = n;
  update public.orders set status = 'cancelled' where order_number = n;
  if (select quantity from public.inventory where variant_id = vid) <> before + 2 then raise exception 'FAIL: stock after cancel %', (select quantity from public.inventory where variant_id = vid); end if;
end $$;
commit;
-- ===================================================================== partners, video, WhatsApp
\echo 'T12 partners: public reads active only, only admins write, brand assignment is validated'
update public.partners set is_active = false where name = 'Placeholder Partner 05';
begin;
set local role anon;
do $$ begin
  if (select count(*) from public.partners) <> 4 then raise exception 'FAIL: anon should see 4 active partners, got %', (select count(*) from public.partners); end if;
  if exists (select 1 from public.partners where not is_active) then raise exception 'FAIL: inactive partner visible'; end if;
  if (select count(*) from public.partners where brands @> array['proathletic']) <> 3 then raise exception 'FAIL: brand filter'; end if;
  if exists (select 1 from public.partners where not is_placeholder) then raise exception 'FAIL: seed partners must be flagged as placeholders'; end if;
  begin
    insert into public.partners (name, brands) values ('Hack', array['tyn']);
    raise exception 'FAIL: anon inserted a partner';
  exception when insufficient_privilege then null; end;
  begin
    update public.partners set name = 'Hacked';
  exception when insufficient_privilege then null; end;
  if exists (select 1 from public.partners where name = 'Hacked') then raise exception 'FAIL: anon renamed a partner'; end if;
end $$;
commit;
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
do $$ begin
  insert into public.partners (name, website_url, brands, position) values ('Real Partner', 'https://example.com', array['proathletic'], 10);
  update public.partners set is_active = true where name = 'Placeholder Partner 05';
  if (select count(*) from public.partners where is_active) <> 6 then raise exception 'FAIL: admin partner writes'; end if;
  begin
    insert into public.partners (name, brands) values ('Bad brand', array['nike']);
    raise exception 'FAIL: unknown brand accepted';
  exception when check_violation then null; end;
  begin
    insert into public.partners (name, brands) values ('No brand', '{}');
    raise exception 'FAIL: partner without brand accepted';
  exception when check_violation then null; end;
  begin
    insert into public.partners (name, brands, website_url) values ('Bad url', array['tyn'], 'javascript:alert(1)');
    raise exception 'FAIL: unsafe website url accepted';
  exception when check_violation then null; end;
  -- video banners
  insert into public.banners (brand, placement, title, image_url, video_url) values ('tyn', 'video', 'Test film', '/media/video/tyn-oyu.jpg', 'https://cdn.example.com/film.mp4');
  begin
    insert into public.banners (brand, placement, title, video_url) values ('tyn', 'video', 'Bad film', 'javascript:alert(1)');
    raise exception 'FAIL: unsafe video url accepted';
  exception when check_violation then null; end;
  -- WhatsApp number format
  update public.store_settings set whatsapp_number = '77001234567' where brand = 'tyn';
  begin
    update public.store_settings set whatsapp_number = '+7 700 123' where brand = 'tyn';
    raise exception 'FAIL: malformed WhatsApp number accepted';
  exception when check_violation then null; end;
end $$;
commit;
do $$ begin
  if (select count(*) from public.banners where placement = 'video') < 4 then raise exception 'FAIL: seed video banners missing'; end if;
  if exists (select 1 from public.banners where placement = 'hero' and brand = 'tyn' and video_url is null) then raise exception 'FAIL: TYN hero film missing'; end if;
  if (select count(*) from public.banners where placement = 'partners' and video_url is not null) <> 2 then raise exception 'FAIL: partners background films missing'; end if;
end $$;

\echo 'T13 WhatsApp checkout creates a real order and the summary carries everything the message needs'
begin;
set local role anon;
select set_config('test.wa', (public.place_order(
  (select jsonb_build_array(jsonb_build_object('variant_id', v.id, 'quantity', 2)) from public.product_variants v join public.inventory i on i.variant_id = v.id join public.products p on p.id = v.product_id where p.slug = 'performance-cap' and i.quantity > 1 limit 1),
  '{"email":"wa@example.com","name":"Dana Whatsapp","phone":"+7 701 555 44 33"}', '{"line1":"Satpayev 30, apt 12","line2":"Entrance 2","city":"Almaty"}', 'whatsapp', 'Call before delivery'))::text, false);
commit;
begin;
set local role anon;
do $$ declare r jsonb := current_setting('test.wa')::jsonb; o jsonb; begin
  o := public.get_order_summary(r ->> 'order_number', 'wa@example.com');
  if o is null then raise exception 'FAIL: WhatsApp order not found'; end if;
  if o ->> 'payment_method' <> 'whatsapp' or o ->> 'payment_status' <> 'unpaid' or o ->> 'status' <> 'pending' then raise exception 'FAIL: WhatsApp order state %', o; end if;
  if o ->> 'phone' <> '+7 701 555 44 33' or o ->> 'notes' <> 'Call before delivery' then raise exception 'FAIL: summary phone/notes %', o; end if;
  if (o -> 'items' -> 0 ->> 'sku') is null or (o -> 'items' -> 0 ->> 'quantity')::int <> 2 then raise exception 'FAIL: summary items %', o -> 'items'; end if;
  if (o ->> 'total')::numeric <> (o ->> 'subtotal')::numeric + (o ->> 'shipping_total')::numeric then raise exception 'FAIL: totals'; end if;
  if o -> 'brands' <> '["proathletic"]'::jsonb then raise exception 'FAIL: brands %', o -> 'brands'; end if;
  begin
    perform public.place_order(jsonb_build_array(jsonb_build_object('variant_id', (select id from public.product_variants limit 1), 'quantity', 1)), '{"email":"a@b.cd","name":"Ab Cd","phone":"87001234567"}', '{"line1":"Street 1","city":"Almaty"}', 'telegram');
    raise exception 'FAIL: unknown payment method accepted';
  exception when invalid_parameter_value then null; end;
end $$;
commit;
\echo 'T17 table privileges are the written-out minimum'
do $$ declare bad text; begin
  select string_agg(table_name || ':' || privilege_type, ', ') into bad from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT';
  if bad is not null then raise exception 'FAIL: anon has more than read access: %', bad; end if;
  select string_agg(table_name, ', ') into bad from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon' and table_name in ('orders', 'order_items', 'user_roles', 'profiles', 'addresses', 'newsletter_subscribers', 'contact_messages');
  if bad is not null then raise exception 'FAIL: anon can read private tables: %', bad; end if;
end $$;
\echo 'T14 site settings: public read, admin-only write'
begin; set local role anon;
do $$ begin
  if (select count(*) from public.site_settings) <> 1 then raise exception 'FAIL: site settings not readable'; end if;
  begin
    update public.site_settings set whatsapp_number = '70000000000';
    if exists (select 1 from public.site_settings where whatsapp_number = '70000000000') then raise exception 'FAIL: anon changed the WhatsApp number'; end if;
  exception when insufficient_privilege then null; end;
end $$;
commit;
begin; set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
do $$ begin
  update public.site_settings set whatsapp_number = '70000000000';
  if exists (select 1 from public.site_settings where whatsapp_number = '70000000000') then raise exception 'FAIL: shopper changed the WhatsApp number'; end if;
end $$;
commit;
begin; set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
do $$ begin
  update public.site_settings set whatsapp_number = '77001234567';
  if not exists (select 1 from public.site_settings where whatsapp_number = '77001234567') then raise exception 'FAIL: admin could not save site settings'; end if;
  begin
    update public.site_settings set hero_video_url = 'javascript:alert(1)';
    raise exception 'FAIL: unsafe video URL accepted';
  exception when check_violation then null; end;
end $$;
commit;

\echo 'T15 COLLECTION flag: saved by admin_save_product, closed to others'
do $$ begin
  if not exists (select 1 from public.products where in_collection) or not exists (select 1 from public.products where not in_collection) then
    raise exception 'FAIL: COLLECTION must be a real subset of the catalogue';
  end if;
end $$;
begin; set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
do $$ declare v uuid; begin
  v := public.admin_save_product('{"brand":"tyn","slug":"test-collection","name":"Test collection","price":1000,"in_collection":true,"variants":[{"sku":"TEST-COL-1","color":"Black","size":"M","stock":3}]}');
  if not (select in_collection from public.products where id = v) then raise exception 'FAIL: in_collection not saved'; end if;
  delete from public.products where id = v;
end $$;
commit;
begin; set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
do $$ begin
  begin
    perform public.admin_save_product('{"brand":"tyn","slug":"test-hack","name":"Hack","price":1,"variants":[{"sku":"HACK","color":"Black","size":"M","stock":1}]}');
    raise exception 'FAIL: shopper saved a product';
  exception when insufficient_privilege then null; end;
  begin
    perform public.admin_save_product_base('{"brand":"tyn","slug":"test-hack","name":"Hack","price":1,"variants":[{"sku":"HACK","color":"Black","size":"M","stock":1}]}');
    raise exception 'FAIL: shopper saved a product through the base function';
  exception when insufficient_privilege then null; end;
end $$;
commit;

\echo 'T16 WhatsApp request: one order per bag, prices from the database, stock taken on confirmation'
create temp table t_wa as
select v.id as vid, i.quantity as before, coalesce(p.sale_price, p.price) as price
from public.product_variants v join public.inventory i on i.variant_id = v.id join public.products p on p.id = v.product_id
where p.slug = 'classic-tee' and i.quantity >= 5 order by v.sku limit 1;
grant select on t_wa to anon, authenticated;
begin; set local role anon;
select public.request_whatsapp_order('aaaaaaaa-0000-4000-8000-000000000001', jsonb_build_array(jsonb_build_object('variant_id', (select vid from t_wa), 'quantity', 1, 'price', 1)));
select public.request_whatsapp_order('aaaaaaaa-0000-4000-8000-000000000001', jsonb_build_array(jsonb_build_object('variant_id', (select vid from t_wa), 'quantity', 3)), '{"name":"Dana","phone":"+7 700 111 22 33"}');
do $$ begin
  begin
    if exists (select 1 from public.orders) then raise exception 'FAIL: anon can read orders'; end if;
  exception when insufficient_privilege then null; end;
  begin
    perform public.request_whatsapp_order('aaaaaaaa-0000-4000-8000-000000000002', '[]');
    raise exception 'FAIL: empty bag accepted';
  exception when invalid_parameter_value then null; end;
end $$;
commit;
do $$ declare o public.orders; w record; n int; begin
  select * into w from t_wa;
  select count(*) into n from public.orders where client_token = 'aaaaaaaa-0000-4000-8000-000000000001';
  if n <> 1 then raise exception 'FAIL: % orders for one bag', n; end if;
  select * into o from public.orders where client_token = 'aaaaaaaa-0000-4000-8000-000000000001';
  if o.order_number <> 'WA-AAAAAAAA' or o.customer_name <> 'Dana' or o.total <> w.price * 3 then raise exception 'FAIL: request %', o; end if;
  if (select sum(quantity) from public.order_items where order_id = o.id) <> 3 then raise exception 'FAIL: items not replaced'; end if;
  if (select quantity from public.inventory where variant_id = w.vid) <> w.before then raise exception 'FAIL: stock taken before confirmation'; end if;
  update public.orders set status = 'cancelled' where id = o.id;
  if (select quantity from public.inventory where variant_id = w.vid) <> w.before then raise exception 'FAIL: cancelling a request changed stock'; end if;
  update public.orders set status = 'confirmed' where id = o.id;
  update public.orders set status = 'shipped' where id = o.id;
  if (select quantity from public.inventory where variant_id = w.vid) <> w.before - 3 then raise exception 'FAIL: confirmation must take stock once'; end if;
  perform public.request_whatsapp_order('aaaaaaaa-0000-4000-8000-000000000001', jsonb_build_array(jsonb_build_object('variant_id', w.vid, 'quantity', 1)));
  if (select total from public.orders where id = o.id) <> w.price * 3 then raise exception 'FAIL: a confirmed order was changed by the customer'; end if;
  if (select count(*) from public.orders where order_number like 'WA-AAAAAAAA%') <> 2 then raise exception 'FAIL: new request not created'; end if;
  update public.orders set status = 'cancelled' where id = o.id;
  if (select quantity from public.inventory where variant_id = w.vid) <> w.before then raise exception 'FAIL: stock not returned'; end if;
  update public.inventory set quantity = 0 where variant_id = w.vid;
  begin
    update public.orders set status = 'confirmed' where id = o.id;
    raise exception 'FAIL: confirmed without stock';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
  update public.inventory set quantity = w.before where variant_id = w.vid;
end $$;
\echo 'T18 a WhatsApp request is not an order until the shop confirms it'
begin;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
do $$ declare v uuid; b jsonb; d jsonb; n bigint; tok uuid := 'bbbbbbbb-0000-4000-8000-000000000001'; o public.orders; begin
  select i.variant_id into v from public.inventory i join public.product_variants pv on pv.id = i.variant_id join public.products p on p.id = pv.product_id
    where i.quantity > 3 and pv.is_active and p.is_published limit 1;
  b := public.admin_dashboard(30);
  select count(*) into n from public.admin_customers();
  perform public.request_whatsapp_order(tok, jsonb_build_array(jsonb_build_object('variant_id', v, 'quantity', 1)), '{"phone":"+7 702 000 11 22"}');
  d := public.admin_dashboard(30);
  if (d - 'requests_open') <> (b - 'requests_open') then raise exception 'FAIL: a request changed the order figures'; end if;
  if (d ->> 'requests_open')::int <> (b ->> 'requests_open')::int + 1 then raise exception 'FAIL: request not counted'; end if;
  if (select count(*) from public.admin_customers()) <> n then raise exception 'FAIL: a request created a customer'; end if;
  update public.orders set admin_notes = 'called' where client_token = tok returning * into o;
  if not o.is_request then raise exception 'FAIL: a note turned a request into an order'; end if;
  update public.orders set status = 'cancelled' where id = o.id returning * into o;
  if not o.is_request then raise exception 'FAIL: a declined request became an order'; end if;
  update public.orders set status = 'confirmed' where id = o.id returning * into o;
  if o.is_request then raise exception 'FAIL: a confirmed request is not an order'; end if;
  d := public.admin_dashboard(30);
  if (d ->> 'orders_total')::int <> (b ->> 'orders_total')::int + 1 then raise exception 'FAIL: confirmed order not counted'; end if;
  if (d ->> 'revenue_total')::numeric <> (b ->> 'revenue_total')::numeric + o.total then raise exception 'FAIL: confirmed revenue'; end if;
  if (select count(*) from public.admin_customers()) <> n + 1 then raise exception 'FAIL: buyer missing from customers'; end if;
  update public.orders set status = 'cancelled' where id = o.id returning * into o;
  if o.is_request then raise exception 'FAIL: a cancelled order became a request'; end if;
end $$;
rollback;
\echo 'ALL TESTS PASSED'
