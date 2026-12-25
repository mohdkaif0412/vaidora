-- Row Level Security. Default is no access; every grant and policy below is deliberate.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant execute on function private.has_role(variadic public.staff_role[]), private.current_staff_role(), private.today() to anon, authenticated, service_role;
grant execute on function public.review_prescription, public.advance_order, public.assign_delivery, public.cancel_my_order to authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Public catalogue and content -------------------------------------------------
grant select on public.categories, public.brands, public.salts, public.products, public.product_salts,
  public.product_images, public.product_stock, public.banners, public.faqs, public.store_settings, public.delivery_pincodes
  to anon, authenticated;

create policy "read active" on public.categories for select using (active or (select private.current_staff_role()) is not null);
create policy "read active" on public.brands for select using (active or (select private.current_staff_role()) is not null);
create policy "read all" on public.salts for select using (true);
create policy "read live" on public.products for select using (archived_at is null or (select private.current_staff_role()) is not null);
create policy "read live" on public.product_salts for select using (exists (select 1 from public.products p where p.id = product_id));
create policy "read live" on public.product_images for select using (exists (select 1 from public.products p where p.id = product_id));
create policy "read live" on public.banners for select
  using ((active and starts_at <= now() and (ends_at is null or ends_at > now())) or (select private.has_role('owner', 'staff')));
create policy "read active" on public.faqs for select using (active or (select private.has_role('owner', 'staff')));
create policy "read all" on public.store_settings for select using (true);
create policy "read active" on public.delivery_pincodes for select using (active or (select private.has_role('owner', 'staff')));

-- Catalogue is managed by owner, pharmacist and staff; products are archived, not deleted.
grant insert, update on public.categories, public.brands, public.salts, public.products to authenticated;
grant insert, update, delete on public.product_salts, public.product_images to authenticated;
do $$ declare t text; begin
  foreach t in array array['categories', 'brands', 'salts', 'products', 'product_salts', 'product_images'] loop
    execute format($p$create policy "staff insert" on public.%I for insert to authenticated with check ((select private.has_role('owner', 'pharmacist', 'staff')))$p$, t);
    execute format($p$create policy "staff update" on public.%I for update to authenticated using ((select private.has_role('owner', 'pharmacist', 'staff'))) with check ((select private.has_role('owner', 'pharmacist', 'staff')))$p$, t);
  end loop;
  foreach t in array array['product_salts', 'product_images'] loop
    execute format($p$create policy "staff delete" on public.%I for delete to authenticated using ((select private.has_role('owner', 'pharmacist', 'staff')))$p$, t);
  end loop;
end $$;

-- Content, coupons and delivery areas: owner and staff.
grant insert, update, delete on public.banners, public.faqs, public.delivery_pincodes to authenticated;
grant select, insert, update on public.coupons to authenticated;
do $$ declare t text; begin
  foreach t in array array['banners', 'faqs', 'delivery_pincodes', 'coupons'] loop
    execute format($p$create policy "content staff manage" on public.%I for all to authenticated using ((select private.has_role('owner', 'staff'))) with check ((select private.has_role('owner', 'staff')))$p$, t);
  end loop;
end $$;
grant update on public.store_settings to authenticated;
create policy "owner updates" on public.store_settings for update to authenticated
  using ((select private.has_role('owner'))) with check ((select private.has_role('owner')));

-- Customer's own data ------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (full_name, phone, locale) on public.profiles to authenticated;
create policy "own or shop staff" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('owner', 'pharmacist', 'staff')));
create policy "own update" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.addresses, public.cart_items, public.refill_reminders to authenticated;
do $$ declare t text; begin
  foreach t in array array['addresses', 'cart_items', 'refill_reminders'] loop
    execute format($p$create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))$p$, t);
  end loop;
end $$;

-- Orders: read only here. All changes go through functions.
grant select (id, order_id, status, created_at) on public.order_events to authenticated;
grant select on public.orders, public.order_items, public.order_notes, public.invoices, public.payments, public.refunds to authenticated;
create policy "own, shop staff, or assigned rider" on public.orders for select to authenticated using (
  user_id = (select auth.uid())
  or (select private.has_role('owner', 'pharmacist', 'staff'))
  or (delivery_staff_id = (select auth.uid()) and (select private.has_role('delivery'))));
create policy "follows order" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "follows order" on public.order_events for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "follows order" on public.invoices for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "own or owner and staff" on public.payments for select to authenticated using (
  (select private.has_role('owner', 'staff')) or exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy "follows payment" on public.refunds for select to authenticated using (exists (select 1 from public.payments p where p.id = payment_id));
create policy "staff on visible orders" on public.order_notes for select to authenticated using (
  (select private.current_staff_role()) is not null and exists (select 1 from public.orders o where o.id = order_id));
grant insert (order_id, body) on public.order_notes to authenticated;
create policy "staff add" on public.order_notes for insert to authenticated with check (
  author = (select auth.uid()) and (select private.current_staff_role()) is not null
  and exists (select 1 from public.orders o where o.id = order_id));

-- Prescriptions: the customer, pharmacists and owners. Staff and Delivery never.
grant select on public.prescriptions, public.prescription_approvals, public.h1_register to authenticated;
create policy "own or clinical" on public.prescriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('owner', 'pharmacist')));
create policy "clinical" on public.prescription_approvals for select to authenticated using ((select private.has_role('owner', 'pharmacist')));

-- Stock
grant select on public.batches, public.stock_movements, public.stock_reservations, public.batch_costs to authenticated;
create policy "shop staff" on public.batches for select to authenticated using ((select private.has_role('owner', 'pharmacist', 'staff')));
create policy "shop staff" on public.stock_movements for select to authenticated using ((select private.has_role('owner', 'pharmacist', 'staff')));
create policy "shop staff" on public.stock_reservations for select to authenticated using ((select private.has_role('owner', 'pharmacist', 'staff')));
create policy "owner and pharmacist" on public.batch_costs for select to authenticated using ((select private.has_role('owner', 'pharmacist')));

-- Staff and audit: owner only (everyone may read their own staff row).
grant select, insert, update on public.staff_members to authenticated;
create policy "self or owner reads" on public.staff_members for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('owner')));
create policy "owner adds" on public.staff_members for insert to authenticated with check ((select private.has_role('owner')));
create policy "owner edits" on public.staff_members for update to authenticated
  using ((select private.has_role('owner'))) with check ((select private.has_role('owner')));
grant select on public.audit_log, public.coupon_redemptions to authenticated;
create policy "owner reads" on public.audit_log for select to authenticated using ((select private.has_role('owner')));
create policy "owner and staff read" on public.coupon_redemptions for select to authenticated using ((select private.has_role('owner', 'staff')));
-- payment_events, rate_limits, notifications, invoice_counters: no policies, so server only.

-- Storage -------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('prescriptions', 'prescriptions', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf']),
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Prescription files are stored as <user id>/<random>. Uploads go through our server, which checks the bytes.
create policy "rx read own or clinical" on storage.objects for select to authenticated using (
  bucket_id = 'prescriptions' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or (select private.has_role('owner', 'pharmacist'))));
create policy "product images staff insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select private.has_role('owner', 'pharmacist', 'staff')));
create policy "product images staff read" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select private.has_role('owner', 'pharmacist', 'staff')));
create policy "product images staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select private.has_role('owner', 'pharmacist', 'staff')));
