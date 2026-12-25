begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
-- Fixtures: two customers and one of each role.
insert into auth.users (id, email) select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'u' || n || '@test.local' from generate_series(1, 6) n;
insert into staff_members (user_id, role, display_name, pharmacist_reg_no) values
  ('00000000-0000-0000-0000-000000000003', 'owner', 'Owner', null),
  ('00000000-0000-0000-0000-000000000004', 'pharmacist', 'Pharmacist', 'REG-1'),
  ('00000000-0000-0000-0000-000000000005', 'staff', 'Staff', null),
  ('00000000-0000-0000-0000-000000000006', 'delivery', 'Rider', null);
insert into categories (id, slug, name) values ('10000000-0000-0000-0000-000000000001', 't-cat', 'T');
insert into brands (id, slug, name) values ('20000000-0000-0000-0000-000000000001', 't-brand', 'T');
insert into products (id, slug, name, brand_id, category_id, manufacturer, form, pack_size, schedule, mrp, price, gst_rate, hsn)
  select ('30000000-0000-0000-0000-00000000000' || n)::uuid, 't-' || n, 'Test ' || n, '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001', 'T', 'tablet', '10', s::drug_schedule, 11000, 10500, 5, '3004'
  from (values (1, 'OTC'), (2, 'H'), (3, 'H1'), (4, 'X'), (5, 'OTC')) v(n, s);
insert into batches (id, product_id, batch_no, expiry, mrp, qty_on_hand) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'LATE', private.today() + 300, 11000, 10),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', 'SOON', private.today() + 30, 11000, 3),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000001', 'DEAD', private.today(), 11000, 50),
  ('40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000002', 'H', private.today() + 300, 11000, 10),
  ('40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000003', 'H1', private.today() + 300, 11000, 10),
  ('40000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000004', 'X', private.today() + 300, 11000, 10),
  ('40000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000005', 'GONE', private.today() - 1, 11000, 10);
create function pg_temp.become(n int) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || n, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.system() returns void language plpgsql as $$ begin
  perform set_config('role', 'postgres', true); perform set_config('request.jwt.claims', '', true);
end $$;
grant execute on all functions in schema pg_temp to public;
create function pg_temp.cart(u int, p int, q int) returns void language sql as $$
  insert into public.cart_items values (('00000000-0000-0000-0000-00000000000' || u)::uuid, ('30000000-0000-0000-0000-00000000000' || p)::uuid, q)
$$;
create function pg_temp.buy(u int, pay text default 'cod', coupon text default null) returns uuid language sql as $$
  select order_id from public.place_order(('00000000-0000-0000-0000-00000000000' || u)::uuid, 'pickup', pay::public.payment_method, gen_random_uuid(), null, coupon)
$$;

select plan(32);
select pg_temp.cart(1, 1, 1);
create temp table o as select pg_temp.buy(1) as id; grant all on o to public;
insert into prescriptions (id, user_id, file_path, mime, size_bytes) values ('60000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a', 'image/png', 10);
insert into storage.objects (bucket_id, name) values ('prescriptions', '00000000-0000-0000-0000-000000000001/a.png');
insert into batch_costs values ('40000000-0000-0000-0000-000000000001', 5000);

select is_empty($$select relname from pg_class c join pg_namespace n on n.oid = relnamespace where nspname = 'public' and relkind = 'r' and not relrowsecurity$$, 'RLS is on for every table');
select is((select public from storage.buckets where id = 'prescriptions'), false, 'prescription bucket is private');

-- Customer
select pg_temp.become(1);
select is((select count(*)::int from orders), 1, 'customer sees own order');
select is((select count(*)::int from prescriptions), 1, 'customer sees own prescription');
select is((select count(*)::int from storage.objects where bucket_id = 'prescriptions'), 1, 'customer can sign own file');
select throws_ok($$update orders set status = 'confirmed'$$, '42501', null, 'customer cannot edit orders');
select throws_ok($$select * from place_order('00000000-0000-0000-0000-000000000002', 'pickup', 'cod', gen_random_uuid())$$, '42501', null, 'browser cannot call place_order');
select throws_ok($$select rate_limit_hit('a', 'b', 1, 1)$$, '42501', null, 'browser cannot touch rate limits');
select throws_ok($$insert into staff_members values ('00000000-0000-0000-0000-000000000001', 'owner', 'Me')$$, '42501', null, 'customer cannot become staff');
with u as (update products set price = 1 returning 1) select is((select count(*)::int from u), 0, 'customer cannot change prices');
select throws_ok($$select advance_order((select id from o), 'confirmed')$$, 'FORBIDDEN', 'customer cannot advance orders');
select throws_ok($$insert into cart_items values ('00000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', 1)$$, '42501', null, 'customer cannot fill someone else''s cart');
select pg_temp.become(2);
select is((select count(*)::int from orders), 0, 'another customer sees no orders');
select is((select count(*)::int from prescriptions), 0, 'another customer sees no prescriptions');
select is((select count(*)::int from storage.objects where bucket_id = 'prescriptions'), 0, 'or files');
select throws_ok($$select cancel_my_order((select id from o))$$, 'CANNOT_CANCEL', 'or cancel them');

-- Staff
select pg_temp.become(5);
select is((select count(*)::int from orders where id = (select id from o)), 1, 'staff see orders');
select is((select count(*)::int from prescriptions), 0, 'staff cannot see prescriptions');
select is((select count(*)::int from storage.objects where bucket_id = 'prescriptions'), 0, 'or prescription files');
select is((select count(*)::int from batch_costs), 0, 'or purchase prices');
select is((select count(*)::int from audit_log), 0, 'or the audit log');
select is((select count(*)::int from staff_members), 1, 'or other staff');
select throws_ok($$update products set schedule = 'OTC' where slug = 't-2'$$, 'SCHEDULE_CHANGE_FORBIDDEN', 'staff cannot change a schedule');
with u as (update staff_members set role = 'owner' returning 1) select is((select count(*)::int from u), 0, 'staff cannot promote themselves');

-- Delivery, pharmacist, owner
select pg_temp.become(6);
select is((select count(*)::int from orders), 0, 'rider sees nothing unassigned');
select pg_temp.become(5);
select assign_delivery((select id from o), '00000000-0000-0000-0000-000000000006');
select pg_temp.become(6);
select is((select count(*)::int from orders), 1, 'rider sees an assigned order');
select throws_ok($$select advance_order((select id from o), 'confirmed')$$, 'FORBIDDEN', 'rider cannot confirm orders');
select pg_temp.become(4);
select is((select count(*)::int from prescriptions), 1, 'pharmacist sees prescriptions');
select pg_temp.become(3);
select ok((select count(*) from audit_log where entity = 'products') > 0, 'owner reads the audit log');
select throws_ok($$update staff_members set active = false where role = 'owner'$$, 'LAST_OWNER', 'the last owner cannot be removed');
select pg_temp.system();
select throws_ok($$delete from audit_log$$, 'audit_log is append-only', 'audit log cannot be erased');

-- Anonymous
set local role anon;
select throws_ok($$select * from orders$$, '42501', null, 'anonymous visitors cannot read orders');
select * from finish();
rollback;
