-- Payments, GST invoices and the notification queue.

-- Applies one Razorpay event. The event id is stored first, so a repeat does nothing.
create function public.record_payment(p_event_id text, p_type text, p_payload jsonb, p_provider_order_id text,
  p_provider_payment_id text, p_amount int) returns text
language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments; v_order public.orders;
begin
  insert into public.payment_events (provider_event_id, event_type, payload, processed_at)
    values (p_event_id, p_type, p_payload, now()) on conflict do nothing;
  if not found then return 'duplicate'; end if;
  select * into v_pay from public.payments where provider_order_id = p_provider_order_id for update;
  if v_pay.id is null then return 'unknown'; end if;

  if p_type = 'payment.failed' then
    if v_pay.status in ('created', 'failed') then
      update public.payments set status = 'failed' where id = v_pay.id;
      update public.orders set payment_status = 'failed' where id = v_pay.order_id and payment_status = 'pending';
    end if;
    return 'failed';
  end if;
  if p_type <> 'payment.captured' then return 'ignored'; end if;
  if p_amount <> v_pay.amount then return 'amount_mismatch'; end if;
  if v_pay.status = 'captured' then return 'already_paid'; end if;

  update public.payments set status = 'captured', provider_payment_id = p_provider_payment_id where id = v_pay.id;
  select * into v_order from public.orders where id = v_pay.order_id for update;
  -- Money that arrives after the order lapsed, or a second payment, must go back.
  if v_order.status in ('cancelled', 'refunded') then
    update public.orders set payment_status = 'refund_due' where id = v_order.id;
    return 'refund_due';
  end if;
  update public.orders set payment_status = 'paid' where id = v_order.id;
  if private.order_rx_cleared(v_order.id) and v_order.status in ('placed', 'rx_review') then
    begin
      update public.orders set status = 'confirmed' where id = v_order.id;
    exception when raise_exception then
      return 'paid_needs_attention'; -- stays paid and visible to staff
    end;
  end if;
  return 'paid';
end $$;

create function public.record_refund(p_event_id text, p_payload jsonb, p_provider_refund_id text, p_status text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_order uuid;
begin
  insert into public.payment_events (provider_event_id, event_type, payload, processed_at)
    values (p_event_id, 'refund.' || p_status, p_payload, now()) on conflict do nothing;
  if not found then return 'duplicate'; end if;
  update public.refunds r set status = p_status from public.payments p
    where r.provider_refund_id = p_provider_refund_id and p.id = r.payment_id returning p.order_id into v_order;
  if v_order is null then return 'unknown'; end if;
  if p_status = 'processed' then
    update public.orders set payment_status = 'refunded',
      status = case when status in ('cancelled', 'delivered') then 'refunded'::public.order_status else status end where id = v_order;
  end if;
  return p_status;
end $$;

-- Invoices are numbered without gaps per financial year, and issued when goods are packed.
create function private.issue_invoice(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_o public.orders; s public.store_settings; fy text; d date := private.today(); n int; same_state boolean; half int;
begin
  if exists (select 1 from public.invoices where order_id = p_order) then return; end if;
  select * into v_o from public.orders where id = p_order;
  select * into s from public.store_settings;
  if s.id is null then return; end if;
  fy := case when extract(month from d) >= 4
    then to_char(d, 'YY') || '-' || to_char(d + interval '1 year', 'YY')
    else to_char(d - interval '1 year', 'YY') || '-' || to_char(d, 'YY') end;
  insert into public.invoice_counters as c (fiscal_year, last_no) values (fy, 1)
    on conflict (fiscal_year) do update set last_no = c.last_no + 1 returning last_no into n;
  same_state := v_o.fulfilment = 'pickup' or lower(v_o.address ->> 'state') = lower(s.state);
  half := v_o.tax / 2;
  insert into public.invoices (order_id, invoice_no, fiscal_year, taxable, cgst, sgst, igst, total, seller)
    values (p_order, 'VD/' || fy || '/' || lpad(n::text, 6, '0'), fy, v_o.total - v_o.tax,
      case when same_state then half else 0 end, case when same_state then v_o.tax - half else 0 end,
      case when same_state then 0 else v_o.tax end, v_o.total,
      jsonb_build_object('name', s.store_name, 'address', s.address, 'state', s.state, 'state_code', s.state_code, 'phone', s.phone,
        'gstin', s.gstin, 'drug_licence_no', s.drug_licence_no, 'pharmacist_name', s.pharmacist_name, 'pharmacist_reg_no', s.pharmacist_reg_no));
end $$;

alter table public.notifications add column next_try_at timestamptz not null default now();

create function private.order_followups() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status = old.status then
    if new.rx_cleared_at is distinct from old.rx_cleared_at and new.payment_method = 'razorpay' and new.payment_status <> 'paid' then
      insert into public.notifications (user_id, order_id, channel, template, payload)
        values (new.user_id, new.id, 'email', 'rx_cleared', jsonb_build_object('order_no', new.order_no, 'total', new.total));
    end if;
    return null;
  end if;
  if new.status = 'packed' then perform private.issue_invoice(new.id); end if;
  insert into public.notifications (user_id, order_id, channel, template, payload)
    values (new.user_id, new.id, 'email', 'order_' || new.status,
      jsonb_build_object('order_no', new.order_no, 'total', new.total, 'pickup', new.fulfilment = 'pickup'));
  return null;
end $$;
create trigger orders_followups after insert or update on public.orders for each row execute function private.order_followups();

create function private.prescription_followups() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, order_id, channel, template, payload)
    values (new.user_id, new.order_id, 'email', 'rx_' || new.status, jsonb_build_object('reason', new.reject_reason));
  return null;
end $$;
create trigger prescriptions_followups after update of status on public.prescriptions
  for each row when (new.status is distinct from old.status) execute function private.prescription_followups();

-- Hands a few messages to one sender at a time. A crash simply means a retry five minutes later.
create function public.claim_notifications(p_limit int default 20)
returns table (id uuid, email text, locale text, template text, payload jsonb)
language sql security definer set search_path = '' as $$
  with due as (
    select n.id from public.notifications n
    where n.status = 'queued' and n.next_try_at <= now() and n.attempts < 5 and n.channel = 'email'
    order by n.created_at limit p_limit for update skip locked
  ), taken as (
    update public.notifications n set attempts = n.attempts + 1, next_try_at = now() + interval '5 minutes'
    from due where n.id = due.id returning n.*
  )
  select t.id, u.email::text, coalesce(p.locale, 'en'), t.template, t.payload
  from taken t join auth.users u on u.id = t.user_id left join public.profiles p on p.user_id = t.user_id
$$;

create function public.queue_refill_reminders() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  with due as (
    update public.refill_reminders r set next_due = private.today() + r.interval_days
    from public.products p where p.id = r.product_id and r.active and r.next_due <= private.today() and p.archived_at is null
    returning r.user_id, p.name, p.slug
  )
  insert into public.notifications (user_id, channel, template, payload)
    select user_id, 'email', 'refill', jsonb_build_object('name', name, 'slug', slug) from due;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on all functions in schema private from public;
revoke execute on function public.record_payment, public.record_refund, public.claim_notifications, public.queue_refill_reminders from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
