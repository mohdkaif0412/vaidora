-- Admin functions. Each one checks the caller's role itself.

create function private.require_role(variadic roles public.staff_role[]) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role(variadic roles) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
end $$;

create function public.receive_batch(p_product uuid, p_batch_no text, p_expiry date, p_qty int, p_mrp int, p_purchase_price int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.require_role('owner', 'pharmacist', 'staff');
  if p_qty <= 0 then raise exception 'BAD_QTY' using errcode = 'P0001'; end if;
  if p_expiry <= private.today() then raise exception 'ALREADY_EXPIRED' using errcode = 'P0001'; end if;
  perform set_config('app.stock_reason', 'received', true);
  -- More of a batch we already hold is added to it, provided it really is the same batch.
  insert into public.batches as b (product_id, batch_no, expiry, mrp, qty_on_hand)
    values (p_product, upper(trim(p_batch_no)), p_expiry, p_mrp, p_qty)
    on conflict (product_id, batch_no) do update set qty_on_hand = b.qty_on_hand + excluded.qty_on_hand
      where b.expiry = excluded.expiry and b.mrp = excluded.mrp
    returning id into v_id;
  if v_id is null then raise exception 'BATCH_MISMATCH' using errcode = 'P0001'; end if;
  insert into public.batch_costs (batch_id, purchase_price) values (v_id, p_purchase_price)
    on conflict (batch_id) do update set purchase_price = excluded.purchase_price;
  perform set_config('app.stock_reason', '', true);
  return v_id;
end $$;

create function public.adjust_batch(p_batch uuid, p_change int, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.batches;
begin
  perform private.require_role('owner', 'pharmacist', 'staff');
  if coalesce(char_length(trim(p_reason)), 0) < 3 then raise exception 'REASON_REQUIRED' using errcode = 'P0001'; end if;
  select * into b from public.batches where id = p_batch for update;
  if b.id is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  if b.qty_on_hand + p_change < b.qty_reserved then raise exception 'BELOW_RESERVED' using errcode = 'P0001'; end if;
  perform set_config('app.stock_reason', left(trim(p_reason), 200), true);
  update public.batches set qty_on_hand = qty_on_hand + p_change where id = p_batch;
  perform set_config('app.stock_reason', '', true);
end $$;

create function public.admin_stock(p_filter text default 'all', p_q text default null)
returns table (batch_id uuid, product_id uuid, product text, schedule public.drug_schedule, batch_no text, expiry date, days_left int,
  mrp int, qty_on_hand int, qty_reserved int, purchase_price int)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_role('owner', 'pharmacist', 'staff');
  return query
    select b.id, p.id, p.name, p.schedule, b.batch_no, b.expiry, b.expiry - private.today(), b.mrp, b.qty_on_hand, b.qty_reserved,
      case when private.has_role('owner', 'pharmacist') then c.purchase_price end
    from public.batches b join public.products p on p.id = b.product_id left join public.batch_costs c on c.batch_id = b.id
    where (nullif(trim(p_q), '') is null or p.search_text ilike '%' || trim(p_q) || '%' or b.batch_no ilike '%' || trim(p_q) || '%')
      and case p_filter
        when 'expired' then b.expiry <= private.today() and b.qty_on_hand > 0
        when '30' then b.expiry - private.today() between 1 and 30 and b.qty_on_hand > 0
        when '60' then b.expiry - private.today() between 1 and 60 and b.qty_on_hand > 0
        when '90' then b.expiry - private.today() between 1 and 90 and b.qty_on_hand > 0
        else true end
    order by b.expiry, p.name limit 500;
end $$;

create function public.admin_low_stock() returns table (product_id uuid, name text, sellable int, low_stock_at int)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_role('owner', 'pharmacist', 'staff');
  return query select p.id, p.name, coalesce(sum(b.qty_on_hand - b.qty_reserved) filter (where b.expiry > private.today()), 0)::int s, p.low_stock_at
    from public.products p left join public.batches b on b.product_id = p.id where p.archived_at is null
    group by p.id having coalesce(sum(b.qty_on_hand - b.qty_reserved) filter (where b.expiry > private.today()), 0) <= p.low_stock_at order by 3, 2;
end $$;

create function public.admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare d date := private.today();
begin
  perform private.require_role('owner', 'pharmacist', 'staff');
  return jsonb_build_object(
    'sales_today', (select coalesce(sum(total), 0) from public.orders where (created_at at time zone 'Asia/Kolkata')::date = d and status not in ('cancelled', 'refunded')),
    'orders_today', (select count(*) from public.orders where (created_at at time zone 'Asia/Kolkata')::date = d and status not in ('cancelled', 'refunded')),
    'open_orders', (select count(*) from public.orders where status in ('placed', 'rx_review', 'confirmed', 'packed', 'out_for_delivery')),
    'pending_rx', (select count(*) from public.prescriptions where status = 'pending'),
    'refunds_due', (select count(*) from public.orders where payment_status = 'refund_due'),
    'low_stock', (select count(*) from public.admin_low_stock()),
    'expired', (select count(*) from public.batches where qty_on_hand > 0 and expiry <= d),
    'expiring', (select jsonb_build_object('30', count(*) filter (where expiry - d <= 30), '60', count(*) filter (where expiry - d <= 60), '90', count(*))
      from public.batches where qty_on_hand > 0 and expiry - d between 1 and 90),
    'days', (select jsonb_agg(jsonb_build_object('day', g::date, 'sales', coalesce(s.total, 0), 'orders', coalesce(s.n, 0)) order by g)
      from generate_series(d - 29, d, interval '1 day') g left join (
        select (created_at at time zone 'Asia/Kolkata')::date as day, sum(total) as total, count(*) as n from public.orders
        where status not in ('cancelled', 'refunded') and created_at > now() - interval '32 days' group by 1) s on s.day = g::date),
    'top', (select coalesce(jsonb_agg(t), '[]') from (select oi.name, sum(oi.qty)::int as qty, sum(oi.line_total)::int as sales from public.order_items oi
        join public.orders o on o.id = oi.order_id and o.status not in ('cancelled', 'refunded') and o.created_at > now() - interval '30 days'
        group by oi.product_id, oi.name order by 3 desc limit 5) t));
end $$;

create function public.admin_customers(p_q text default null) returns table (user_id uuid, full_name text, email text, phone text, joined timestamptz, orders bigint, spent bigint, last_order timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_role('owner', 'pharmacist', 'staff');
  return query select u.id, coalesce(p.full_name, (select a.recipient from public.addresses a where a.user_id = u.id order by a.is_default desc limit 1)),
      u.email::text, coalesce(p.phone, (select a.phone from public.addresses a where a.user_id = u.id order by a.is_default desc limit 1)), u.created_at,
      count(o.id), coalesce(sum(o.total) filter (where o.status not in ('cancelled', 'refunded')), 0)::bigint, max(o.created_at)
    from auth.users u left join public.profiles p on p.user_id = u.id left join public.orders o on o.user_id = u.id
    where not exists (select 1 from public.staff_members s where s.user_id = u.id)
      and (nullif(trim(p_q), '') is null or u.email ilike '%' || trim(p_q) || '%' or p.full_name ilike '%' || trim(p_q) || '%'
        or exists (select 1 from public.addresses a where a.user_id = u.id and (a.recipient ilike '%' || trim(p_q) || '%' or a.phone like '%' || trim(p_q) || '%')))
    group by u.id, p.user_id order by max(o.created_at) desc nulls last, u.created_at desc limit 200;
end $$;

-- Reports read from issued invoices, so they match what customers were billed.
create function public.report_sales(p_from date, p_to date) returns table (day date, orders bigint, items bigint, subtotal bigint, discount bigint, delivery bigint, gst bigint, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_role('owner');
  return query select (i.issued_at at time zone 'Asia/Kolkata')::date, count(*), sum(q.n)::bigint, sum(o.subtotal)::bigint, sum(o.discount)::bigint, sum(o.delivery_fee)::bigint, sum(o.tax)::bigint, sum(o.total)::bigint
    from public.invoices i join public.orders o on o.id = i.order_id and o.status not in ('cancelled', 'refunded')
    cross join lateral (select sum(qty) as n from public.order_items where order_id = o.id) q
    where (i.issued_at at time zone 'Asia/Kolkata')::date between p_from and p_to group by 1 order by 1;
end $$;
create function public.report_gst(p_from date, p_to date) returns table (hsn text, gst_rate numeric, qty bigint, taxable bigint, cgst bigint, sgst bigint, igst bigint, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_role('owner');
  return query select x.hsn, x.gst_rate, sum(x.qty)::bigint, sum(x.line_total - x.tax)::bigint,
      sum(case when i.igst > 0 then 0 else x.tax / 2 end)::bigint, sum(case when i.igst > 0 then 0 else x.tax - x.tax / 2 end)::bigint,
      sum(case when i.igst > 0 then x.tax else 0 end)::bigint, sum(x.line_total)::bigint
    from public.invoices i join public.orders o on o.id = i.order_id and o.status not in ('cancelled', 'refunded') join public.order_items x on x.order_id = o.id
    where (i.issued_at at time zone 'Asia/Kolkata')::date between p_from and p_to group by 1, 2 order by 1, 2;
end $$;

create function public.user_id_by_email(p_email text) returns uuid
language sql stable security definer set search_path = '' as $$ select id from auth.users where email = lower(trim(p_email)) $$;

revoke execute on all functions in schema private from public;
do $$ declare f text; begin
  foreach f in array array['receive_batch', 'adjust_batch', 'admin_stock', 'admin_low_stock', 'admin_dashboard', 'admin_customers', 'report_sales', 'report_gst', 'user_id_by_email'] loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    if f <> 'user_id_by_email' then execute format('grant execute on function public.%I to authenticated', f); end if;
  end loop;
end $$;
grant execute on all functions in schema public to service_role;
grant delete on public.faqs, public.banners, public.delivery_pincodes to authenticated;

-- Staff can assign riders without being able to read the whole staff table.
create function public.delivery_riders() returns table (user_id uuid, display_name text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('owner', 'pharmacist', 'staff') then return; end if;
  return query select s.user_id, s.display_name from public.staff_members s where s.role = 'delivery' and s.active order by 2;
end $$;
revoke execute on function public.delivery_riders from public, anon;
grant execute on function public.delivery_riders to authenticated, service_role;

-- A rider may see the batches on the orders they carry, because the customer's invoice lists them. So may the customer.
create policy "follows own order" on public.stock_reservations for select to authenticated using (
  exists (select 1 from public.order_items oi where oi.id = order_item_id));
create policy "batches on own orders" on public.batches for select to authenticated using (
  exists (select 1 from public.stock_reservations r where r.batch_id = batches.id));
