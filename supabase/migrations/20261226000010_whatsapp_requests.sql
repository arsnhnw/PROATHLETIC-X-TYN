-- Opening WhatsApp from the bag is a request, not an order. It becomes an order
-- only when the shop confirms it. Delivery is agreed in the chat, so the site
-- charges and promises nothing for it. Safe to run more than once.

-- ---------- requests and orders are told apart ----------
alter table public.orders add column if not exists is_request boolean not null default false;
create index if not exists orders_is_request_idx on public.orders (is_request, created_at desc);

create or replace function public.mark_whatsapp_request() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.is_request := new.client_token is not null;
  elsif new.status not in ('pending', 'cancelled') or new.payment_status = 'paid' then
    new.is_request := false; -- confirmed by the shop: an order from now on, even if cancelled later
  end if;
  return new;
end $$;
drop trigger if exists orders_mark_request on public.orders;
create trigger orders_mark_request before insert or update on public.orders
  for each row execute function public.mark_whatsapp_request();

-- requests saved before this migration
update public.orders set is_request = true
where client_token is not null and status = 'pending' and payment_status = 'unpaid' and not is_request;

-- ---------- delivery is agreed in WhatsApp ----------
alter table public.store_settings alter column shipping_flat set default 0;
update public.store_settings set shipping_flat = 0 where shipping_flat <> 0;

-- ---------- dashboard: requests are counted on their own ----------
create or replace function public.admin_dashboard(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  with sales as (
    select * from orders where not is_request and status not in ('cancelled', 'refunded')
  )
  select jsonb_build_object(
    'orders_total', (select count(*) from orders where not is_request),
    'orders_period', (select count(*) from orders where not is_request and created_at > now() - make_interval(days => p_days)),
    'requests_open', (select count(*) from orders where is_request and status = 'pending'),
    'revenue_total', (select coalesce(sum(total), 0) from sales),
    'revenue_period', (select coalesce(sum(total), 0) from sales where created_at > now() - make_interval(days => p_days)),
    'revenue_paid', (select coalesce(sum(total), 0) from orders where payment_status = 'paid'),
    'products_total', (select count(*) from products),
    'products_published', (select count(*) from products where is_published),
    'low_stock', (select count(*) from inventory i join product_variants pv on pv.id = i.variant_id where pv.is_active and i.quantity <= i.low_stock_threshold),
    'status_counts', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from orders where not is_request group by status) s),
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

-- ---------- customers: only people with an order ----------
create or replace function public.admin_customers() returns table (email text, name text, phone text, orders bigint, spent numeric, last_order timestamptz, is_subscriber boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  return query
    with src as (
      select o.*, coalesce(lower(o.email), 'tel:' || nullif(regexp_replace(coalesce(o.phone, ''), '\D', '', 'g'), '')) as k from public.orders o where not o.is_request
    ), agg as (
      select max(lower(o.email)) as em, (array_agg(o.customer_name order by o.created_at desc))[1] as nm, (array_agg(o.phone order by o.created_at desc))[1] as ph,
             count(*) as n, coalesce(sum(o.total) filter (where o.status not in ('cancelled', 'refunded')), 0) as spent_sum, max(o.created_at) as last_at
      from src o where o.k is not null group by o.k
    )
    select a.em, a.nm, a.ph, a.n, a.spent_sum, a.last_at, exists (select 1 from public.newsletter_subscribers ns where ns.email = a.em)
    from agg a order by a.last_at desc;
end $$;
revoke all on function public.admin_customers() from public;
grant execute on function public.admin_customers() to authenticated;
