-- Medicine safety rules. These are triggers, so they hold even for the service role.

-- Schedule X and archived products can't enter a cart.
create function private.guard_cart_item() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p record;
begin
  select schedule, archived_at, max_per_order into p from public.products where id = new.product_id;
  if p.schedule = 'X' then raise exception 'SCHEDULE_X' using errcode = 'P0001'; end if;
  if p.archived_at is not null then raise exception 'PRODUCT_UNAVAILABLE' using errcode = 'P0001'; end if;
  if new.qty > p.max_per_order then raise exception 'MAX_PER_ORDER' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger cart_guard before insert or update on public.cart_items
  for each row execute function private.guard_cart_item();

-- The schedule on an order line always comes from the product, never from the caller.
create function private.guard_order_item() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then raise exception 'ORDER_ITEM_LOCKED' using errcode = 'P0001'; end if;
  if (select status from public.orders where id = new.order_id) is distinct from 'placed' then
    raise exception 'ORDER_LOCKED' using errcode = 'P0001';
  end if;
  select schedule into new.schedule from public.products where id = new.product_id;
  if new.schedule = 'X' then raise exception 'SCHEDULE_X' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger order_items_guard before insert or update on public.order_items
  for each row execute function private.guard_order_item();

-- Only a registered pharmacist can approve, and only against the same customer's valid prescription.
create function private.guard_rx_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rx record; item record;
begin
  if tg_op = 'UPDATE' then raise exception 'APPROVAL_LOCKED' using errcode = 'P0001'; end if;
  if not private.is_registered_pharmacist(new.pharmacist_id) then
    raise exception 'NOT_A_PHARMACIST' using errcode = '42501';
  end if;
  select user_id, status, valid_until into rx from public.prescriptions where id = new.prescription_id;
  select o.user_id, oi.qty into item
    from public.order_items oi join public.orders o on o.id = oi.order_id where oi.id = new.order_item_id;
  if rx.user_id is distinct from item.user_id then
    raise exception 'PRESCRIPTION_MISMATCH' using errcode = 'P0001';
  end if;
  if rx.status <> 'approved' or rx.valid_until < private.today() then
    raise exception 'PRESCRIPTION_NOT_VALID' using errcode = 'P0001';
  end if;
  if new.approved_qty < item.qty then raise exception 'QTY_NOT_COVERED' using errcode = 'P0001'; end if;
  select pharmacist_reg_no into new.pharmacist_reg_no from public.staff_members where user_id = new.pharmacist_id;
  return new;
end $$;
create trigger rx_approval_guard before insert or update on public.prescription_approvals
  for each row execute function private.guard_rx_approval();

-- A reviewed prescription is a record: it can't be reopened or edited.
create function private.guard_prescription() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending' then raise exception 'RX_MUST_START_PENDING' using errcode = 'P0001'; end if;
    return new;
  end if;
  if (new.user_id, new.file_path, new.mime, new.size_bytes) is distinct from
     (old.user_id, old.file_path, old.mime, old.size_bytes) then
    raise exception 'PRESCRIPTION_LOCKED' using errcode = 'P0001';
  end if;
  if old.status <> 'pending' and
     (new.status, new.doctor_name, new.patient_name, new.prescribed_on, new.valid_until, new.reviewed_by, new.reject_reason)
     is distinct from
     (old.status, old.doctor_name, old.patient_name, old.prescribed_on, old.valid_until, old.reviewed_by, old.reject_reason) then
    raise exception 'ALREADY_REVIEWED' using errcode = 'P0001';
  end if;
  if old.status = 'pending' and new.status <> 'pending'
     and not private.is_registered_pharmacist(new.reviewed_by) then
    raise exception 'NOT_A_PHARMACIST' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger prescriptions_guard before insert or update on public.prescriptions
  for each row execute function private.guard_prescription();

-- Uses the stricter of the schedule at purchase and the schedule today.
create function private.order_needs_rx(p_order uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.order_items oi join public.products p on p.id = oi.product_id
    where oi.order_id = p_order and (oi.schedule <> 'OTC' or p.schedule <> 'OTC'))
$$;
create function private.order_rx_cleared(p_order uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from public.order_items oi
    join public.products p on p.id = oi.product_id
    left join public.prescription_approvals a on a.order_item_id = oi.id and a.approved_qty >= oi.qty
    left join public.prescriptions rx on rx.id = a.prescription_id and rx.status = 'approved'
    where oi.order_id = p_order
      and (oi.schedule <> 'OTC' or p.schedule <> 'OTC')
      and (rx.id is null or p.schedule = 'X'))
$$;

create function private.guard_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'placed' then raise exception 'ORDER_MUST_START_PLACED' using errcode = 'P0001'; end if;
    return new;
  end if;
  if (new.user_id, new.subtotal, new.discount, new.delivery_fee, new.tax, new.total, new.payment_method, new.order_no)
     is distinct from
     (old.user_id, old.subtotal, old.discount, old.delivery_fee, old.tax, old.total, old.payment_method, old.order_no) then
    raise exception 'ORDER_LOCKED' using errcode = 'P0001';
  end if;
  if new.status = old.status then return new; end if;

  if not (new.status = any (case old.status
      when 'placed' then array['rx_review', 'confirmed', 'cancelled']
      when 'rx_review' then array['confirmed', 'cancelled']
      when 'confirmed' then array['packed', 'cancelled']
      when 'packed' then array['out_for_delivery', 'cancelled']
      when 'out_for_delivery' then array['delivered', 'cancelled']
      when 'delivered' then array['refunded']
      when 'cancelled' then array['refunded']
      else array[]::text[] end::public.order_status[])) then
    raise exception 'BAD_TRANSITION' using errcode = 'P0001', detail = old.status || ' -> ' || new.status;
  end if;

  if new.status in ('confirmed', 'packed', 'out_for_delivery', 'delivered') then
    if not private.order_rx_cleared(new.id) then
      raise exception 'RX_NOT_APPROVED' using errcode = 'P0001';
    end if;
    if new.payment_method = 'razorpay' and new.payment_status <> 'paid' then
      raise exception 'PAYMENT_PENDING' using errcode = 'P0001';
    end if;
  end if;
  if new.status = 'confirmed' and exists (
      select 1 from public.prescription_approvals a
      join public.order_items oi on oi.id = a.order_item_id
      join public.prescriptions rx on rx.id = a.prescription_id
      where oi.order_id = new.id and rx.valid_until < private.today()) then
    raise exception 'PRESCRIPTION_NOT_VALID' using errcode = 'P0001';
  end if;
  if new.status in ('confirmed', 'packed') then
    -- Every unit must still be held, and none may have expired since it was reserved.
    if exists (
      select 1 from public.order_items oi
      left join public.stock_reservations r on r.order_item_id = oi.id and r.status = 'active'
      left join public.batches b on b.id = r.batch_id and b.expiry > private.today()
      where oi.order_id = new.id
      group by oi.id, oi.qty having coalesce(sum(r.qty) filter (where b.id is not null), 0) <> oi.qty) then
      raise exception 'STOCK_NOT_HELD' using errcode = 'P0001';
    end if;
  end if;
  if new.status = 'cancelled' and old.payment_status = 'paid' then new.payment_status := 'refund_due'; end if;
  if new.status = 'delivered' and new.payment_method = 'cod' then new.payment_status := 'paid'; end if;
  return new;
end $$;
create trigger orders_guard before insert or update on public.orders
  for each row execute function private.guard_order();

-- Side effects of a status change: history and stock.
create function private.after_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if tg_op = 'UPDATE' and new.status = old.status then return null; end if;
  insert into public.order_events (order_id, status, actor) values (new.id, new.status, (select auth.uid()));
  if tg_op = 'INSERT' then return null; end if;

  if new.status = 'confirmed' then
    update public.stock_reservations set expires_at = null
      where status = 'active' and order_item_id in (select id from public.order_items where order_id = new.id);
  elsif new.status = 'packed' then
    perform set_config('app.stock_reason', 'sale ' || new.order_no, true);
    for r in select sr.id, sr.batch_id, sr.qty from public.stock_reservations sr
        join public.order_items oi on oi.id = sr.order_item_id
        where oi.order_id = new.id and sr.status = 'active' order by sr.batch_id for update of sr loop
      update public.batches set qty_on_hand = qty_on_hand - r.qty, qty_reserved = qty_reserved - r.qty where id = r.batch_id;
      update public.stock_reservations set status = 'consumed' where id = r.id;
    end loop;
    perform set_config('app.stock_reason', '', true);
  elsif new.status = 'cancelled' then
    perform set_config('app.stock_reason', 'cancelled ' || new.order_no, true);
    for r in select sr.id, sr.batch_id, sr.qty, sr.status from public.stock_reservations sr
        join public.order_items oi on oi.id = sr.order_item_id
        where oi.order_id = new.id and sr.status <> 'released' order by sr.batch_id for update of sr loop
      if r.status = 'active' then
        update public.batches set qty_reserved = qty_reserved - r.qty where id = r.batch_id;
      elsif old.status = 'packed' then
        -- Never left the shop, so it can go back on the shelf.
        update public.batches set qty_on_hand = qty_on_hand + r.qty where id = r.batch_id;
      else
        continue; -- Already out with a rider: staff must inspect and adjust stock by hand.
      end if;
      update public.stock_reservations set status = 'released' where id = r.id;
    end loop;
    perform set_config('app.stock_reason', '', true);
    delete from public.coupon_redemptions where order_id = new.id;
  end if;
  return null;
end $$;
create trigger orders_after_status after insert or update of status on public.orders
  for each row execute function private.after_order_status();

-- Prescription medicines can't be promoted, now or by a later schedule change.
create function private.guard_banner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.product_id is not null and
     (select schedule from public.products where id = new.product_id for share) <> 'OTC' then
    raise exception 'RX_PROMOTION_FORBIDDEN' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger banners_guard before insert or update on public.banners
  for each row execute function private.guard_banner();
create function private.unpromote_rx() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.schedule <> 'OTC' then
    delete from public.banners where product_id = new.id;
    if new.schedule = 'X' then delete from public.cart_items where product_id = new.id; end if;
  end if;
  return null;
end $$;
create trigger products_unpromote after update of schedule on public.products
  for each row when (new.schedule is distinct from old.schedule) execute function private.unpromote_rx();

-- Audit: stores only the columns that changed.
create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  n jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  watched text[] := tg_argv[1]::text[];
  b jsonb; a jsonb;
begin
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, o -> k), jsonb_object_agg(k, n -> k) into b, a
      from jsonb_object_keys(n) k
      where o -> k is distinct from n -> k and k not in ('updated_at', 'search_text')
        and (watched is null or k = any (watched));
    if a is null then return null; end if;
  else
    b := o; a := n;
  end if;
  insert into public.audit_log (actor, action, entity, entity_id, before, after)
  values ((select auth.uid()), lower(tg_op), tg_table_name, coalesce(n, o) ->> tg_argv[0], b, a);
  return null;
end $$;
create trigger products_audit after insert or update or delete on public.products
  for each row execute function private.audit('id', '{price,mrp,gst_rate,schedule,archived_at,is_featured,max_per_order}');
create trigger batches_audit after insert or update or delete on public.batches
  for each row execute function private.audit('id', '{batch_no,expiry,mrp,qty_on_hand}');
create trigger batch_costs_audit after insert or update or delete on public.batch_costs
  for each row execute function private.audit('batch_id');
create trigger prescriptions_audit after insert or update or delete on public.prescriptions
  for each row execute function private.audit('id');
create trigger rx_approvals_audit after insert or update or delete on public.prescription_approvals
  for each row execute function private.audit('order_item_id');
create trigger staff_audit after insert or update or delete on public.staff_members
  for each row execute function private.audit('user_id');
create trigger coupons_audit after insert or update or delete on public.coupons
  for each row execute function private.audit('id');
create trigger pincodes_audit after insert or update or delete on public.delivery_pincodes
  for each row execute function private.audit('pincode');
create trigger settings_audit after insert or update on public.store_settings
  for each row execute function private.audit('id');
