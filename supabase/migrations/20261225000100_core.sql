-- Core: extensions, enums, helpers, people.
create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon, service_role;

create type public.staff_role as enum ('owner', 'pharmacist', 'staff', 'delivery');
create type public.drug_schedule as enum ('OTC', 'H', 'H1', 'X');
create type public.pack_type as enum ('bottle', 'box', 'tube', 'strip', 'device');
create type public.order_status as enum
  ('placed', 'rx_review', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled', 'refunded');
create type public.fulfilment_type as enum ('delivery', 'pickup');
create type public.payment_method as enum ('cod', 'razorpay');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refund_due', 'refunded');
create type public.prescription_status as enum ('pending', 'approved', 'rejected');
create type public.reservation_status as enum ('active', 'consumed', 'released');
create type public.coupon_type as enum ('percent', 'flat');

-- The store trades on Indian time, so "today" must not depend on the server clock's zone.
create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kolkata')::date
$$;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create function private.forbid_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = 'P0001';
end $$;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (phone ~ '^\+91[6-9][0-9]{9}$'),
  locale text not null default 'en' check (locale in ('en', 'hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null,
  display_name text not null check (char_length(display_name) between 1 and 120),
  pharmacist_reg_no text check (char_length(pharmacist_reg_no) between 3 and 60),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pharmacist_needs_registration check (role <> 'pharmacist' or pharmacist_reg_no is not null)
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recipient text not null check (char_length(recipient) between 2 and 120),
  phone text not null check (phone ~ '^\+91[6-9][0-9]{9}$'),
  line1 text not null check (char_length(line1) between 3 and 200),
  line2 text check (char_length(line2) <= 200),
  city text not null check (char_length(city) between 2 and 80),
  state text not null check (char_length(state) between 2 and 80),
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;

-- Role helpers. SECURITY DEFINER so policies can use them without recursing into staff_members RLS.
create function private.current_staff_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select role from public.staff_members where user_id = (select auth.uid()) and active
$$;

create function private.has_role(variadic roles public.staff_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_members
    where user_id = (select auth.uid()) and active and role = any (roles)
  )
$$;

-- True only for a registered pharmacist (an owner counts if they hold a registration number).
create function private.is_registered_pharmacist(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_members
    where user_id = uid and active
      and role in ('pharmacist', 'owner') and pharmacist_reg_no is not null
  )
$$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- The shop must never lose its last owner.
create function private.keep_one_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'owner' and old.active
     and (tg_op = 'DELETE' or new.role <> 'owner' or not new.active) then
    perform pg_advisory_xact_lock(hashtext('vaidora:owners'));
    if not exists (
      select 1 from public.staff_members
      where role = 'owner' and active and user_id <> old.user_id
    ) then
      raise exception 'LAST_OWNER' using errcode = 'P0001';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger staff_keep_one_owner before update or delete on public.staff_members
  for each row execute function private.keep_one_owner();

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger staff_touch before update on public.staff_members for each row execute function private.touch_updated_at();
create trigger addresses_touch before update on public.addresses for each row execute function private.touch_updated_at();
