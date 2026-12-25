-- Transactions. Prices, discounts and stock are only ever computed here.

-- Hold stock for one order line: earliest expiry first, expired batches skipped.
create function private.reserve_stock(p_item uuid, p_product uuid, p_qty int, p_expires timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare b record; need int := p_qty; take int;
begin
  for b in select id, qty_on_hand - qty_reserved as free from public.batches
      where product_id = p_product and expiry > private.today() and qty_on_hand > qty_reserved
      order by expiry, id for update loop
    take := least(b.free, need);
    update public.batches set qty_reserved = qty_reserved + take where id = b.id;
    insert into public.stock_reservations (order_item_id, batch_id, qty, expires_at) values (p_item, b.id, take, p_expires);
    need := need - take;
    exit when need = 0;
  end loop;
  if need > 0 then
    raise exception 'OUT_OF_STOCK' using errcode = 'P0001', detail = p_product::text;
  end if;
end $$;

-- Called only by our server (service_role), which has already verified the session.
create function public.place_order(
  p_user uuid,
  p_fulfilment public.fulfilment_type,
  p_payment_method public.payment_method,
  p_idempotency_key uuid,
  p_address_id uuid default null,
  p_coupon text default null,
  p_prescription_ids uuid[] default '{}'
) returns table (order_id uuid, order_no text, status public.order_status, total int)
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders; v_address jsonb; v_pin public.delivery_pincodes; v_coupon public.coupons;
  v_subtotal int; v_eligible int; v_discount int := 0; v_fee int := 0; v_lines jsonb;
  v_needs_rx boolean; v_expires timestamptz; v_item uuid; l record; bad record;
begin
  perform pg_advisory_xact_lock(hashtextextended('order:' || p_user::text, 0));
  select * into v_order from public.orders o where o.user_id = p_user and o.idempotency_key = p_idempotency_key;
  if found then
    return query select v_order.id, v_order.order_no, v_order.status, v_order.total;
    return;
  end if;

  perform 1 from public.products p join public.cart_items c on c.product_id = p.id
    where c.user_id = p_user order by p.id for share of p;
  if not found then raise exception 'EMPTY_CART' using errcode = 'P0001'; end if;

  select p.id, p.schedule, p.archived_at into bad from public.cart_items c join public.products p on p.id = c.product_id
    where c.user_id = p_user and (p.schedule = 'X' or p.archived_at is not null or c.qty > p.max_per_order) limit 1;
  if found then
    raise exception '%', case when bad.schedule = 'X' then 'SCHEDULE_X'
        when bad.archived_at is not null then 'PRODUCT_UNAVAILABLE' else 'MAX_PER_ORDER' end
      using errcode = 'P0001', detail = bad.id::text;
  end if;

  select sum(p.price * c.qty), coalesce(sum(p.price * c.qty) filter (where p.schedule = 'OTC'), 0), bool_or(p.schedule <> 'OTC')
    into v_subtotal, v_eligible, v_needs_rx
    from public.cart_items c join public.products p on p.id = c.product_id where c.user_id = p_user;

  if nullif(trim(p_coupon), '') is not null then
    select * into v_coupon from public.coupons where code = upper(trim(p_coupon)) for update;
    if v_coupon.id is null or not v_coupon.active or v_coupon.starts_at > now() or v_coupon.ends_at <= now()
       or (v_coupon.usage_limit is not null and v_coupon.usage_limit <=
           (select count(*) from public.coupon_redemptions r where r.coupon_id = v_coupon.id))
       or v_coupon.per_user_limit <=
           (select count(*) from public.coupon_redemptions r where r.coupon_id = v_coupon.id and r.user_id = p_user) then
      raise exception 'COUPON_INVALID' using errcode = 'P0001';
    end if;
    -- Prescription medicines never count towards, or receive, a discount.
    if v_eligible = 0 or v_eligible < v_coupon.min_subtotal then
      raise exception 'COUPON_MINIMUM' using errcode = 'P0001';
    end if;
    v_discount := case v_coupon.type when 'percent' then (v_eligible::bigint * v_coupon.value / 100)::int else v_coupon.value end;
    v_discount := least(v_discount, v_coupon.max_discount, v_eligible);
  end if;

  if p_fulfilment = 'delivery' then
    select to_jsonb(a) - 'user_id' - 'is_default' - 'created_at' - 'updated_at' into v_address
      from public.addresses a where a.id = p_address_id and a.user_id = p_user;
    if v_address is null then raise exception 'ADDRESS_REQUIRED' using errcode = 'P0001'; end if;
    select * into v_pin from public.delivery_pincodes d where d.pincode = v_address ->> 'pincode' and d.active;
    if v_pin.pincode is null then raise exception 'PINCODE_NOT_SERVED' using errcode = 'P0001'; end if;
    if p_payment_method = 'cod' and not v_pin.cod_allowed then raise exception 'COD_NOT_ALLOWED' using errcode = 'P0001'; end if;
    v_fee := case when v_pin.free_above is not null and v_subtotal - v_discount >= v_pin.free_above then 0 else v_pin.fee end;
  end if;

  -- Spread the discount over OTC lines so each line's GST is exact and the parts sum to the whole.
  with lines as (
    select p.*, c.qty, p.price * c.qty as gross,
      case when p.schedule = 'OTC' then p.price * c.qty else 0 end as elig
    from public.cart_items c join public.products p on p.id = c.product_id where c.user_id = p_user
  ), run as (
    select *, sum(elig) over (order by id) as cum from lines
  ), disc as (
    select *, case when v_eligible = 0 then 0 else
      (v_discount::bigint * cum / v_eligible - v_discount::bigint * (cum - elig) / v_eligible)::int end as d from run
  )
  select jsonb_agg(jsonb_build_object('product_id', id, 'qty', qty, 'name', name, 'pack_size', pack_size,
      'schedule', schedule, 'mrp', mrp, 'unit_price', price, 'discount', d, 'gst_rate', gst_rate, 'hsn', hsn,
      'line_total', gross - d, 'tax', round((gross - d) * gst_rate / (100 + gst_rate))::int) order by id)
    into v_lines from disc;

  insert into public.orders (user_id, fulfilment, address, subtotal, discount, delivery_fee, tax, total,
      payment_method, coupon_id, idempotency_key)
    values (p_user, p_fulfilment, v_address, v_subtotal, v_discount, v_fee,
      (select sum((x ->> 'tax')::int) from jsonb_array_elements(v_lines) x),
      v_subtotal - v_discount + v_fee, p_payment_method, v_coupon.id, p_idempotency_key)
    returning * into v_order;

  v_expires := case when v_needs_rx then now() + interval '48 hours'
                    when p_payment_method = 'razorpay' then now() + interval '15 minutes' end;
  for l in select * from jsonb_to_recordset(v_lines) as x(product_id uuid, qty int, name text, pack_size text,
      schedule public.drug_schedule, mrp int, unit_price int, discount int, gst_rate numeric, hsn text, line_total int, tax int)
      order by product_id loop
    insert into public.order_items (order_id, product_id, qty, name, pack_size, schedule, mrp, unit_price, discount, gst_rate, hsn, line_total, tax)
      values (v_order.id, l.product_id, l.qty, l.name, l.pack_size, l.schedule, l.mrp, l.unit_price, l.discount, l.gst_rate, l.hsn, l.line_total, l.tax)
      returning id into v_item;
    perform private.reserve_stock(v_item, l.product_id, l.qty, v_expires);
  end loop;

  if v_coupon.id is not null then
    insert into public.coupon_redemptions (order_id, coupon_id, user_id) values (v_order.id, v_coupon.id, p_user);
  end if;
  update public.prescriptions rx set order_id = v_order.id
    where rx.id = any (p_prescription_ids) and rx.user_id = p_user and rx.order_id is null;
  if v_needs_rx then
    update public.orders o set status = 'rx_review' where o.id = v_order.id returning * into v_order;
  end if;
  delete from public.cart_items c where c.user_id = p_user;
  return query select v_order.id, v_order.order_no, v_order.status, v_order.total;
end $$;

-- Pharmacist decision. p_items: [{"order_item_id": "...", "qty": 2}]
create function public.review_prescription(
  p_prescription_id uuid, p_approve boolean,
  p_doctor_name text default null, p_patient_name text default null,
  p_prescribed_on date default null, p_valid_until date default null,
  p_reject_reason text default null, p_items jsonb default '[]'
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_rx public.prescriptions; o record;
begin
  if v_uid is null or not private.is_registered_pharmacist(v_uid) then
    raise exception 'NOT_A_PHARMACIST' using errcode = '42501';
  end if;
  select * into v_rx from public.prescriptions where id = p_prescription_id for update;
  if v_rx.id is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  if v_rx.status <> 'pending' then raise exception 'ALREADY_REVIEWED' using errcode = 'P0001'; end if;

  if not p_approve then
    update public.prescriptions set status = 'rejected', reject_reason = p_reject_reason,
      reviewed_by = v_uid, reviewed_at = now() where id = p_prescription_id;
    return;
  end if;
  if p_prescribed_on > private.today() then raise exception 'BAD_DATE' using errcode = 'P0001'; end if;
  update public.prescriptions set status = 'approved', doctor_name = p_doctor_name, patient_name = p_patient_name,
    prescribed_on = p_prescribed_on, valid_until = p_valid_until, reviewed_by = v_uid, reviewed_at = now()
    where id = p_prescription_id;
  insert into public.prescription_approvals (order_item_id, prescription_id, approved_qty, pharmacist_id, pharmacist_reg_no)
    select x.order_item_id, p_prescription_id, x.qty, v_uid, ''
    from jsonb_to_recordset(p_items) as x(order_item_id uuid, qty int);

  for o in select distinct ord.id, ord.payment_method, ord.payment_status from public.orders ord
      join public.order_items oi on oi.order_id = ord.id
      join jsonb_to_recordset(p_items) as x(order_item_id uuid) on x.order_item_id = oi.id
      where ord.status = 'rx_review' loop
    if private.order_rx_cleared(o.id) then
      update public.orders set rx_cleared_at = now() where id = o.id;
      if o.payment_method = 'cod' or o.payment_status = 'paid' then
        update public.orders set status = 'confirmed' where id = o.id;
      else
        -- Give the customer a fresh 48 hours to come back and pay.
        update public.stock_reservations set expires_at = now() + interval '48 hours'
          where status = 'active' and order_item_id in (select id from public.order_items where order_id = o.id);
      end if;
    end if;
  end loop;
end $$;

create function public.advance_order(p_order_id uuid, p_status public.order_status, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_role public.staff_role := private.current_staff_role(); v_order public.orders;
begin
  if v_role is null then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if v_order.id is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  if v_role = 'delivery' and (v_order.delivery_staff_id is distinct from (select auth.uid())
      or p_status not in ('out_for_delivery', 'delivered')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_status = 'refunded' and v_role <> 'owner' then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  update public.orders set status = p_status,
    cancel_reason = case when p_status = 'cancelled' then left(p_reason, 500) else cancel_reason end
    where id = p_order_id;
end $$;

create function public.assign_delivery(p_order_id uuid, p_staff_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('owner', 'pharmacist', 'staff') then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_staff_id is not null and not exists (
      select 1 from public.staff_members where user_id = p_staff_id and active and role = 'delivery') then
    raise exception 'NOT_DELIVERY_STAFF' using errcode = 'P0001';
  end if;
  update public.orders set delivery_staff_id = p_staff_id where id = p_order_id;
end $$;

create function public.cancel_my_order(p_order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'cancelled', cancel_reason = 'Cancelled by customer'
    where id = p_order_id and user_id = (select auth.uid()) and status in ('placed', 'rx_review');
  if not found then raise exception 'CANNOT_CANCEL' using errcode = 'P0001'; end if;
end $$;

-- Frees stock held by orders that were never paid for or cleared in time.
create function private.release_expired_orders() returns int
language plpgsql security definer set search_path = '' as $$
declare o record; n int := 0;
begin
  for o in select ord.id from public.orders ord
      where ord.status in ('placed', 'rx_review') and ord.payment_status <> 'paid'
        and exists (select 1 from public.stock_reservations r join public.order_items oi on oi.id = r.order_item_id
          where oi.order_id = ord.id and r.status = 'active' and r.expires_at < now())
      for update skip locked loop
    update public.orders set status = 'cancelled', cancel_reason = 'Reservation expired' where id = o.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Returns true while under the limit.
create function public.rate_limit_hit(p_bucket text, p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_hits int; v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
begin
  insert into public.rate_limits as r (bucket, key, window_start) values (p_bucket, p_key, v_start)
    on conflict (bucket, key, window_start) do update set hits = r.hits + 1 returning hits into v_hits;
  return v_hits <= p_max;
end $$;

create view public.h1_register with (security_invoker = true) as
  select a.created_at as approved_at, o.order_no, o.status as order_status, rx.patient_name, rx.doctor_name, rx.prescribed_on,
         oi.name as medicine, oi.qty, a.pharmacist_reg_no
  from public.prescription_approvals a
  join public.order_items oi on oi.id = a.order_item_id and oi.schedule = 'H1'
  join public.orders o on o.id = oi.order_id
  join public.prescriptions rx on rx.id = a.prescription_id;

create extension if not exists pg_cron;
select cron.schedule('release-expired-orders', '* * * * *', 'select private.release_expired_orders()');
select cron.schedule('prune-rate-limits', '17 * * * *', $$delete from public.rate_limits where window_start < now() - interval '1 day'$$);
