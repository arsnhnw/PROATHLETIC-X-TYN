-- =====================================================================
-- Row Level Security. Administrators are users listed in public.user_roles.
-- Roles can only be granted with SQL / service role — there is no
-- self-service admin registration.
-- =====================================================================

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('owner', 'admin'));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.brands enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.collection_products enable row level security;
alter table public.banners enable row level security;
alter table public.store_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- drop existing policies so this file can be re-run
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- ---- public storefront reads ----
create policy "brands readable" on public.brands for select using (true);
create policy "categories readable" on public.categories for select using (is_visible or public.is_admin());
create policy "collections readable" on public.collections for select using (is_visible or public.is_admin());
create policy "products readable" on public.products for select using (is_published or public.is_admin());
create policy "images readable" on public.product_images for select
  using (public.is_admin() or exists (select 1 from public.products p where p.id = product_id and p.is_published));
create policy "variants readable" on public.product_variants for select
  using (public.is_admin() or exists (select 1 from public.products p where p.id = product_id and p.is_published));
create policy "inventory readable" on public.inventory for select
  using (public.is_admin() or exists (select 1 from public.product_variants v join public.products p on p.id = v.product_id where v.id = variant_id and p.is_published));
create policy "collection links readable" on public.collection_products for select using (true);
create policy "banners readable" on public.banners for select using (is_active or public.is_admin());
create policy "settings readable" on public.store_settings for select using (true);

-- ---- admin writes (catalog & content) ----
create policy "admin writes categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes collections" on public.collections for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes inventory" on public.inventory for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes collection links" on public.collection_products for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes banners" on public.banners for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes settings" on public.store_settings for all using (public.is_admin()) with check (public.is_admin());

-- ---- users ----
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "own roles read" on public.user_roles for select using (user_id = auth.uid() or public.is_admin());
-- no insert/update/delete policies on user_roles: roles are granted via SQL only

create policy "own addresses" on public.addresses for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- ---- orders: created ONLY through place_order(); customers read their own ----
create policy "orders read" on public.orders for select using ((user_id is not null and user_id = auth.uid()) or public.is_admin());
create policy "orders admin update" on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "order items read" on public.order_items for select
  using (public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id is not null and o.user_id = auth.uid()));

-- ---- leads ----
create policy "admin reads subscribers" on public.newsletter_subscribers for select using (public.is_admin());
create policy "admin deletes subscribers" on public.newsletter_subscribers for delete using (public.is_admin());
create policy "admin reads messages" on public.contact_messages for select using (public.is_admin());
create policy "admin updates messages" on public.contact_messages for update using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes messages" on public.contact_messages for delete using (public.is_admin());

-- Anonymous visitors never get direct write access to orders or leads.
revoke insert, update, delete on public.orders, public.order_items, public.newsletter_subscribers, public.contact_messages from anon;
revoke insert, update, delete on public.user_roles from anon, authenticated;
