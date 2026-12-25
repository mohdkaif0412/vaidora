-- Search, checkout quote and prescription reuse.

-- Matches brand names, product names and salts, and forgives typos through trigram similarity.
create function public.search_products(
  p_q text default null, p_category text default null, p_brands text[] default null, p_forms text[] default null,
  p_min int default null, p_max int default null, p_in_stock boolean default false,
  p_sort text default 'relevance', p_limit int default 24, p_offset int default 0
) returns table (id uuid, slug text, name text, brand text, composition text, form text, pack_size text,
  schedule public.drug_schedule, mrp int, price int, pack_type_3d public.pack_type, label_colour text,
  is_demo boolean, image_path text, available int, total bigint)
language sql stable security definer set search_path = '' as $$
  with input as (select nullif(lower(trim(regexp_replace(p_q, '\s+', ' ', 'g'))), '') as q),
  hits as (
    select p.*, b.name as brand_name, s.available as avail,
      case when i.q is null then 0
        when p.search_text like '%' || replace(replace(replace(i.q, '\', '\\'), '%', '\%'), '_', '\_') || '%' then 2
        else extensions.word_similarity(i.q, p.search_text) end as score
    from public.products p
    cross join input i
    join public.brands b on b.id = p.brand_id
    join public.categories c on c.id = p.category_id and c.active
    join public.product_stock s on s.product_id = p.id
    where p.archived_at is null
      and (p_category is null or c.slug = p_category)
      and (p_brands is null or b.slug = any (p_brands))
      and (p_forms is null or p.form = any (p_forms))
      and (p_min is null or p.price >= p_min) and (p_max is null or p.price <= p_max)
      and (not p_in_stock or s.available > 0)
  )
  select h.id, h.slug, h.name, h.brand_name, h.composition, h.form, h.pack_size, h.schedule, h.mrp, h.price,
    h.pack_type_3d, h.label_colour, h.is_demo,
    (select path from public.product_images im where im.product_id = h.id order by sort, im.id limit 1),
    h.avail, count(*) over ()
  from hits h, input i
  where i.q is null or h.score >= 0.42
  order by
    case when p_sort = 'price-asc' then h.price end asc,
    case when p_sort = 'price-desc' then h.price end desc,
    case when p_sort = 'name' then h.name end asc,
    h.score desc, (h.avail > 0) desc, h.name
  limit least(greatest(p_limit, 1), 60) offset greatest(p_offset, 0)
$$;

-- Price the cart by really placing the order, then undoing it. One set of rules, so quote and order can't differ.
create function public.quote_order(p_user uuid, p_fulfilment public.fulfilment_type, p_payment_method public.payment_method,
  p_address_id uuid default null, p_coupon text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v jsonb; v_id uuid;
begin
  begin
    -- Two statements: a query can't see rows inserted by a function it calls itself.
    select r.order_id into v_id from public.place_order(p_user, p_fulfilment, p_payment_method, gen_random_uuid(), p_address_id, p_coupon) r;
    select jsonb_build_object('subtotal', o.subtotal, 'discount', o.discount, 'delivery_fee', o.delivery_fee, 'tax', o.tax,
      'total', o.total, 'needs_rx', o.status = 'rx_review') into v from public.orders o where o.id = v_id;
    raise exception 'undo' using errcode = 'VQ001';
  exception when sqlstate 'VQ001' then null;
  end;
  return v;
end $$;

-- place_order, but refuses if the total is not the one the customer agreed to.
create function public.checkout(p_user uuid, p_fulfilment public.fulfilment_type, p_payment_method public.payment_method,
  p_idempotency_key uuid, p_expected_total int, p_address_id uuid default null, p_coupon text default null,
  p_prescription_ids uuid[] default '{}') returns table (order_id uuid, order_no text, status public.order_status, total int)
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from public.place_order(p_user, p_fulfilment, p_payment_method, p_idempotency_key, p_address_id, p_coupon, p_prescription_ids);
  if r.total <> p_expected_total then raise exception 'TOTAL_CHANGED' using errcode = 'P0001'; end if;
  return query select r.order_id, r.order_no, r.status, r.total;
end $$;

create function private.settle_rx_orders(p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare o record;
begin
  for o in select distinct ord.id, ord.payment_method, ord.payment_status from public.orders ord
      join public.order_items oi on oi.order_id = ord.id
      join jsonb_to_recordset(p_items) as x(order_item_id uuid) on x.order_item_id = oi.id
      where ord.status = 'rx_review' loop
    if private.order_rx_cleared(o.id) then
      update public.orders set rx_cleared_at = now() where id = o.id;
      if o.payment_method = 'cod' or o.payment_status = 'paid' then
        update public.orders set status = 'confirmed' where id = o.id;
      else
        update public.stock_reservations set expires_at = now() + interval '48 hours'
          where status = 'active' and order_item_id in (select id from public.order_items where order_id = o.id);
      end if;
    end if;
  end loop;
end $$;

create or replace function public.review_prescription(
  p_prescription_id uuid, p_approve boolean,
  p_doctor_name text default null, p_patient_name text default null,
  p_prescribed_on date default null, p_valid_until date default null,
  p_reject_reason text default null, p_items jsonb default '[]'
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_rx public.prescriptions;
begin
  if v_uid is null or not private.is_registered_pharmacist(v_uid) then
    raise exception 'NOT_A_PHARMACIST' using errcode = '42501';
  end if;
  select * into v_rx from public.prescriptions where id = p_prescription_id for update;
  if v_rx.id is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  if v_rx.status = 'rejected' or (v_rx.status = 'approved' and not p_approve) then
    raise exception 'ALREADY_REVIEWED' using errcode = 'P0001';
  end if;
  if not p_approve then
    update public.prescriptions set status = 'rejected', reject_reason = p_reject_reason,
      reviewed_by = v_uid, reviewed_at = now() where id = p_prescription_id;
    return;
  end if;
  if v_rx.status = 'pending' then
    if p_prescribed_on > private.today() then raise exception 'BAD_DATE' using errcode = 'P0001'; end if;
    update public.prescriptions set status = 'approved', doctor_name = p_doctor_name, patient_name = p_patient_name,
      prescribed_on = p_prescribed_on, valid_until = p_valid_until, reviewed_by = v_uid, reviewed_at = now()
      where id = p_prescription_id;
  elsif jsonb_array_length(p_items) = 0 or exists (
      select 1 from public.prescription_approvals a
      join jsonb_to_recordset(p_items) as x(order_item_id uuid) on x.order_item_id = a.order_item_id) then
    raise exception 'ALREADY_REVIEWED' using errcode = 'P0001';
  end if;
  -- An approved, in-date prescription may clear items on a later order; each item is still a pharmacist's decision.
  insert into public.prescription_approvals (order_item_id, prescription_id, approved_qty, pharmacist_id, pharmacist_reg_no)
    select x.order_item_id, p_prescription_id, x.qty, v_uid, ''
    from jsonb_to_recordset(p_items) as x(order_item_id uuid, qty int);
  perform private.settle_rx_orders(p_items);
end $$;

-- Reorder: puts what is still for sale back in the cart.
create function public.reorder(p_order_id uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.cart_items (user_id, product_id, qty)
    select o.user_id, p.id, least(oi.qty, p.max_per_order, s.available)
    from public.orders o join public.order_items oi on oi.order_id = o.id
    join public.products p on p.id = oi.product_id and p.archived_at is null and p.schedule <> 'X'
    join public.product_stock s on s.product_id = p.id and s.available > 0
    where o.id = p_order_id and o.user_id = (select auth.uid())
  on conflict (user_id, product_id) do update set qty = excluded.qty;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on all functions in schema private from public;
revoke execute on function public.search_products, public.quote_order, public.checkout, public.reorder from public, anon, authenticated;
grant execute on function public.search_products to anon, authenticated;
grant execute on function public.reorder to authenticated;
grant execute on all functions in schema public to service_role;
