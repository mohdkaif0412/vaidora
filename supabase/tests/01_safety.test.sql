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

select plan(33);
create temp table ids (k text primary key, v uuid); grant all on ids to public;

-- Schedule X
select throws_ok($$select pg_temp.cart(1, 4, 1)$$, 'SCHEDULE_X', 'X cannot enter a cart');
insert into orders (id, user_id, fulfilment, subtotal, total, payment_method, idempotency_key)
  values ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'pickup', 10500, 10500, 'cod', gen_random_uuid());
select throws_ok($$insert into order_items (order_id, product_id, qty, name, pack_size, schedule, mrp, unit_price, gst_rate, hsn, line_total)
  values ('50000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', 1, 'x', 'x', 'OTC', 1, 1, 5, '3004', 1)$$,
  'SCHEDULE_X', 'X cannot be ordered even when the caller lies about its schedule');

-- Prescription gate
select pg_temp.cart(1, 2, 2);
insert into ids select 'rx', pg_temp.buy(1);
select is((select status::text from orders where id = (select v from ids where k = 'rx')), 'rx_review', 'H order waits for review');
select throws_ok($$update orders set status = 'confirmed' where id = (select v from ids where k = 'rx')$$, 'RX_NOT_APPROVED', 'service role cannot skip the pharmacist');
select throws_ok($$update orders set status = 'packed' where id = (select v from ids where k = 'rx')$$, 'BAD_TRANSITION', 'steps cannot be skipped');
insert into prescriptions (id, user_id, order_id, file_path, mime, size_bytes) values
  ('60000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', (select v from ids where k = 'rx'), 'a', 'image/png', 10),
  ('60000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', null, 'b', 'image/png', 10),
  ('60000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', null, 'c', 'image/png', 10);
insert into ids select 'item', id from order_items where order_id = (select v from ids where k = 'rx');
create function pg_temp.approve(rx int, until int, q int default 2) returns void language sql as $$
  select public.review_prescription(('60000000-0000-0000-0000-00000000000' || rx)::uuid, true, 'Dr Test', 'Patient', private.today() - 5, private.today() + until, null,
    jsonb_build_array(jsonb_build_object('order_item_id', (select v from ids where k = 'item'), 'qty', q))) $$;
select pg_temp.become(5);
select throws_ok($$select pg_temp.approve(1, 30)$$, 'NOT_A_PHARMACIST', 'staff cannot approve');
select pg_temp.become(3);
select throws_ok($$select pg_temp.approve(1, 30)$$, 'NOT_A_PHARMACIST', 'owner without a registration cannot approve');
select pg_temp.become(5);
select throws_ok($$select advance_order((select v from ids where k = 'rx'), 'confirmed')$$, 'RX_NOT_APPROVED', 'staff cannot confirm an unapproved order');
select pg_temp.become(4);
select throws_ok($$select pg_temp.approve(2, 30)$$, 'PRESCRIPTION_MISMATCH', 'another customer''s prescription is refused');
select throws_ok($$select pg_temp.approve(1, -1)$$, 'PRESCRIPTION_NOT_VALID', 'an out-of-date prescription is refused');
select throws_ok($$select pg_temp.approve(1, 30, 1)$$, 'QTY_NOT_COVERED', 'quantity must be covered');
select throws_ok($$select review_prescription('60000000-0000-0000-0000-000000000003', false)$$, '23514', null, 'rejection needs a reason');
select lives_ok($$select review_prescription('60000000-0000-0000-0000-000000000003', false, p_reject_reason => 'Not readable')$$, 'pharmacist can reject');
select lives_ok($$select pg_temp.approve(1, 30)$$, 'pharmacist can approve');
select throws_ok($$select pg_temp.approve(1, 30)$$, 'ALREADY_REVIEWED', 'a decision is final');
select pg_temp.system();
select is((select status::text from orders where id = (select v from ids where k = 'rx')), 'confirmed', 'approval confirms a COD order');
select is((select pharmacist_reg_no from prescription_approvals limit 1), 'REG-1', 'the pharmacist registration is recorded');
select throws_ok($$insert into prescriptions (user_id, file_path, mime, size_bytes, status) values ('00000000-0000-0000-0000-000000000001', 'z', 'image/png', 1, 'approved')$$,
  'RX_MUST_START_PENDING', 'prescriptions cannot be created pre-approved');

-- H1 and online payment: approval alone is not enough
select pg_temp.cart(2, 3, 1);
insert into ids select 'h1', pg_temp.buy(2, 'razorpay');
select throws_ok($$update orders set payment_status = 'paid', status = 'confirmed' where id = (select v from ids where k = 'h1')$$, 'RX_NOT_APPROVED', 'paying does not bypass review');
update ids set v = (select id from order_items where order_id = (select v from ids where k = 'h1')) where k = 'item';
select pg_temp.become(4);
select pg_temp.approve(2, 30, 1);
select pg_temp.system();
select is((select status::text from orders where id = (select v from ids where k = 'h1')), 'rx_review', 'approved online order waits for payment');
select isnt((select rx_cleared_at from orders where id = (select v from ids where k = 'h1')), null, 'and is marked ready to pay');
select throws_ok($$update orders set status = 'confirmed' where id = (select v from ids where k = 'h1')$$, 'PAYMENT_PENDING', 'unpaid online order cannot confirm');
select lives_ok($$update orders set payment_status = 'paid', status = 'confirmed' where id = (select v from ids where k = 'h1')$$, 'paid and approved order confirms');
select is((select count(*)::int from h1_register where patient_name = 'Patient'), 1, 'H1 supply is on the register');

-- Promotion
select throws_ok($$update products set is_featured = true where slug = 't-2'$$, '23514', null, 'Rx cannot be featured');
select throws_ok($$insert into banners (title, product_id) values ('Sale', '30000000-0000-0000-0000-000000000003')$$, 'RX_PROMOTION_FORBIDDEN', 'Rx cannot be in a banner');
insert into banners (title, product_id) values ('Fine', '30000000-0000-0000-0000-000000000005');
update products set schedule = 'H' where slug = 't-5';
select is((select count(*)::int from banners where title = 'Fine'), 0, 'reclassifying to Rx removes its banner');
update products set schedule = 'OTC' where slug = 't-5';
insert into coupons (code, type, value, usage_limit) values ('TEN', 'percent', 10, 1);
select pg_temp.cart(1, 2, 1);
select throws_ok($$select pg_temp.buy(1, 'cod', 'TEN')$$, 'COUPON_MINIMUM', 'coupon refuses an Rx-only cart');
select pg_temp.cart(1, 1, 1);
insert into ids select 'mix', pg_temp.buy(1, 'cod', 'ten');
select is((select discount from orders where id = (select v from ids where k = 'mix')), 1050, 'discount counts OTC lines only');
select is((select discount from order_items where order_id = (select v from ids where k = 'mix') and schedule = 'H'), 0, 'Rx line gets no discount');
select is((select tax from order_items where order_id = (select v from ids where k = 'mix') and schedule = 'H'), 500, 'GST is taken out of the inclusive price');
select pg_temp.cart(2, 1, 1);
select throws_ok($$select pg_temp.buy(2, 'cod', 'TEN')$$, 'COUPON_INVALID', 'usage limit holds');
select throws_ok($$update order_items set schedule = 'OTC'$$, 'ORDER_ITEM_LOCKED', 'order lines are immutable');
select * from finish();
rollback;
