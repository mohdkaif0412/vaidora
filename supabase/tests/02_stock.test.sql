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

select plan(20);
create temp table ids (k text primary key, v uuid); grant all on ids to public;
select pg_temp.cart(1, 1, 5);
insert into ids select 'a', pg_temp.buy(1);
select results_eq($$select b.batch_no, r.qty from stock_reservations r join batches b on b.id = r.batch_id where r.order_item_id in (select id from order_items where order_id = (select v from ids where k = 'a')) order by b.expiry$$,
  $$values ('SOON', 3), ('LATE', 2)$$, 'earliest expiry goes first, and the batch expiring today is skipped');
select is((select available from product_stock where product_id = '30000000-0000-0000-0000-000000000001'), 8, 'reserved and expired units are not on sale');
select pg_temp.cart(2, 1, 9);
select throws_ok($$select pg_temp.buy(2)$$, 'OUT_OF_STOCK', 'cannot oversell');
select is((select sum(qty_reserved)::int from batches where product_id = '30000000-0000-0000-0000-000000000001'), 5, 'a failed order holds nothing');
delete from cart_items;
select pg_temp.cart(2, 5, 1);
select throws_ok($$select pg_temp.buy(2)$$, 'OUT_OF_STOCK', 'expired-only product cannot be bought');
select is((select available from product_stock where product_id = '30000000-0000-0000-0000-000000000005'), 0, 'and shows as unavailable');
delete from cart_items;
select throws_ok($$select pg_temp.buy(2)$$, 'EMPTY_CART', 'empty cart is refused');

select pg_temp.become(5);
select lives_ok($$select advance_order((select v from ids where k = 'a'), 'confirmed')$$, 'staff confirm an OTC order');
select pg_temp.system();
update batches set expiry = private.today() where batch_no = 'SOON';
select pg_temp.become(5);
select throws_ok($$select advance_order((select v from ids where k = 'a'), 'packed')$$, 'STOCK_NOT_HELD', 'a batch that expires after ordering cannot be packed');
select pg_temp.system();
update batches set expiry = private.today() + 30 where batch_no = 'SOON';
update orders set status = 'packed' where id = (select v from ids where k = 'a');
select results_eq($$select batch_no, qty_on_hand, qty_reserved from batches where batch_no in ('SOON', 'LATE') order by batch_no$$,
  $$values ('LATE', 8, 0), ('SOON', 0, 0)$$, 'packing takes stock off the shelf');
select is((select count(*)::int from stock_movements where reason = 'sale ' || (select order_no from orders where id = (select v from ids where k = 'a'))), 2, 'each batch sold is logged');
update orders set status = 'cancelled' where id = (select v from ids where k = 'a');
select is((select qty_on_hand from batches where batch_no = 'SOON'), 3, 'cancelling a packed order restocks it');

select pg_temp.cart(1, 1, 2);
insert into ids select 'b', pg_temp.buy(1, 'razorpay');
update stock_reservations set expires_at = now() - interval '1 minute' where status = 'active' and order_item_id in (select id from order_items where order_id = (select v from ids where k = 'b'));
select is(private.release_expired_orders(), 1, 'unpaid order expires');
select is((select sum(qty_reserved)::int from batches where product_id = '30000000-0000-0000-0000-000000000001'), 0, 'and frees its stock');

select pg_temp.cart(1, 1, 1);
select is((select order_id from place_order('00000000-0000-0000-0000-000000000001', 'pickup', 'cod', '70000000-0000-0000-0000-000000000001')),
  (select order_id from place_order('00000000-0000-0000-0000-000000000001', 'pickup', 'cod', '70000000-0000-0000-0000-000000000001')), 'a double-submitted checkout makes one order');
select throws_ok($$update stock_movements set change = 1$$, 'stock_movements is append-only', 'movements cannot be edited');
select throws_ok($$update orders set total = 1, subtotal = 1 where status = 'placed'$$, 'ORDER_LOCKED', 'order totals cannot be edited');
-- A quote is a real order that is undone, so it must leave nothing behind.
select pg_temp.cart(2, 1, 1);
select is((quote_order('00000000-0000-0000-0000-000000000002', 'pickup', 'cod') ->> 'total')::int, 10500, 'quote returns the order total');
select results_eq($$select (select count(*)::int from orders where user_id = '00000000-0000-0000-0000-000000000002'), (select count(*)::int from cart_items where user_id = '00000000-0000-0000-0000-000000000002')$$, $$values (0, 1)$$, 'and leaves no order and a full cart');
select throws_ok($$select * from checkout('00000000-0000-0000-0000-000000000002', 'pickup', 'cod', gen_random_uuid(), 1)$$, 'TOTAL_CHANGED', 'checkout refuses a total the customer did not see');
select * from finish();
rollback;
