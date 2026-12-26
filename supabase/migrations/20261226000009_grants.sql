-- =====================================================================
-- Table privileges, written out.
-- New Supabase projects no longer give the API roles access to new tables, so
-- without this file the store cannot read its own catalogue there. Which ROWS a
-- person may see or change is still decided by the RLS policies.
-- Re-runnable; changes no data.
-- =====================================================================
grant usage on schema public to anon, authenticated, service_role;

-- start from nothing (this also takes away TRUNCATE, which RLS does not cover)
revoke all on all tables in schema public from anon, authenticated;

-- visitors: read the storefront, nothing else (orders and forms go through functions)
grant select on
  public.brands, public.categories, public.collections, public.collection_products,
  public.products, public.product_images, public.product_variants, public.inventory,
  public.banners, public.partners, public.store_settings, public.site_settings
to anon, authenticated;

-- signed in: every one of these is limited to is_admin() (or to the person's own rows) by RLS
grant insert, update, delete on
  public.categories, public.collections, public.collection_products,
  public.products, public.product_images, public.product_variants, public.inventory,
  public.banners, public.partners, public.store_settings, public.site_settings, public.addresses
to authenticated;
grant select on
  public.addresses, public.profiles, public.user_roles, public.orders, public.order_items,
  public.newsletter_subscribers, public.contact_messages
to authenticated;
grant update on public.orders, public.profiles to authenticated;
grant update, delete on public.contact_messages to authenticated;
grant delete on public.newsletter_subscribers to authenticated;

-- server only: the payment webhook
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
