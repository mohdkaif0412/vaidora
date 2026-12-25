-- Catalogue and stock. All money is integer paise.
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  name_hi text,
  description text,
  description_hi text,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.salts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 160),
  brand_id uuid not null references public.brands (id),
  category_id uuid not null references public.categories (id),
  manufacturer text not null,
  composition text,                       -- text shown to customers
  composition_key text,                   -- normalised salts + strengths, kept by trigger
  form text not null,                     -- tablet, syrup, cream, device...
  pack_size text not null,
  schedule public.drug_schedule not null,
  mrp int not null check (mrp > 0),
  price int not null check (price > 0),
  gst_rate numeric(4, 2) not null check (gst_rate between 0 and 40),
  hsn text not null check (hsn ~ '^[0-9]{4,8}$'),
  storage text,
  storage_hi text,
  usage_info text,
  usage_info_hi text,
  pack_type_3d public.pack_type not null default 'box',
  label_colour text not null default '#12362E' check (label_colour ~ '^#[0-9A-Fa-f]{6}$'),
  low_stock_at int not null default 10 check (low_stock_at >= 0),
  max_per_order int not null default 10 check (max_per_order between 1 and 50),
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  archived_at timestamptz,
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint price_within_mrp check (price <= mrp),
  constraint only_otc_featured check (not is_featured or schedule = 'OTC')
);
create index products_category_idx on public.products (category_id) where archived_at is null;
create index products_brand_idx on public.products (brand_id) where archived_at is null;
create index products_composition_idx on public.products (composition_key) where archived_at is null;
create index products_search_idx on public.products using gin (search_text extensions.gin_trgm_ops);

create table public.product_salts (
  product_id uuid not null references public.products (id) on delete cascade,
  salt_id uuid not null references public.salts (id),
  strength text not null default '',
  primary key (product_id, salt_id)
);
create index product_salts_salt_idx on public.product_salts (salt_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null,
  alt text not null default '',
  sort int not null default 0
);
create index product_images_product_idx on public.product_images (product_id, sort);

create function private.product_search_text() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.search_text := lower(concat_ws(' ', new.name, new.composition,
    (select name from public.brands where id = new.brand_id), new.manufacturer));
  return new;
end $$;
create trigger products_search_text before insert or update on public.products
  for each row execute function private.product_search_text();

create function private.sync_composition_key() returns trigger
language plpgsql security definer set search_path = '' as $$
declare pid uuid := case when tg_op = 'DELETE' then old.product_id else new.product_id end;
begin
  update public.products p set composition_key = (
    select string_agg(lower(s.name) || ':' || lower(regexp_replace(ps.strength, '\s+', '', 'g')), '+' order by lower(s.name))
    from public.product_salts ps join public.salts s on s.id = ps.salt_id
    where ps.product_id = pid
  ) where p.id = pid;
  return null;
end $$;
create trigger product_salts_sync after insert or update or delete on public.product_salts
  for each row execute function private.sync_composition_key();

-- Changing a legal schedule is a pharmacist or owner decision. Server jobs (no user) are allowed.
create function private.guard_schedule_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.schedule is distinct from old.schedule and (select auth.uid()) is not null
     and not private.has_role('owner', 'pharmacist') then
    raise exception 'SCHEDULE_CHANGE_FORBIDDEN' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger products_guard_schedule before update of schedule on public.products
  for each row execute function private.guard_schedule_change();

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  batch_no text not null check (char_length(batch_no) between 1 and 60),
  expiry date not null,
  mrp int not null check (mrp > 0),
  qty_on_hand int not null default 0 check (qty_on_hand >= 0),
  qty_reserved int not null default 0 check (qty_reserved >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, batch_no),
  constraint reserved_within_stock check (qty_reserved <= qty_on_hand)
);
create index batches_fefo_idx on public.batches (product_id, expiry, id);
create index batches_expiry_idx on public.batches (expiry) where qty_on_hand > 0;

-- Purchase price lives apart so RLS can hide it from Staff.
create table public.batch_costs (
  batch_id uuid primary key references public.batches (id) on delete cascade,
  purchase_price int not null check (purchase_price >= 0)
);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  batch_id uuid not null references public.batches (id),
  change int not null check (change <> 0),
  reason text not null,
  actor uuid,
  created_at timestamptz not null default now()
);
create index stock_movements_batch_idx on public.stock_movements (batch_id, created_at desc);
create trigger stock_movements_immutable before update or delete on public.stock_movements
  for each row execute function private.forbid_change();

-- Every change to physical stock is logged here, whichever code path made it.
create function private.log_stock_movement() returns trigger
language plpgsql security definer set search_path = '' as $$
declare delta int := new.qty_on_hand - case when tg_op = 'INSERT' then 0 else old.qty_on_hand end;
begin
  if delta <> 0 then
    insert into public.stock_movements (batch_id, change, reason, actor)
    values (new.id, delta,
      coalesce(nullif(current_setting('app.stock_reason', true), ''),
               case when tg_op = 'INSERT' then 'received' else 'adjustment' end),
      (select auth.uid()));
  end if;
  return null;
end $$;
create trigger batches_log_movement after insert or update of qty_on_hand on public.batches
  for each row execute function private.log_stock_movement();

-- What shoppers may know about stock: a capped count, never batch details.
create view public.product_stock with (security_invoker = false) as
  select p.id as product_id,
         least(p.max_per_order, coalesce(sum(b.qty_on_hand - b.qty_reserved)
           filter (where b.expiry > private.today()), 0))::int as available
  from public.products p left join public.batches b on b.product_id = p.id
  where p.archived_at is null
  group by p.id;

create trigger categories_touch before update on public.categories for each row execute function private.touch_updated_at();
create trigger brands_touch before update on public.brands for each row execute function private.touch_updated_at();
create trigger products_touch before update on public.products for each row execute function private.touch_updated_at();
create trigger batches_touch before update on public.batches for each row execute function private.touch_updated_at();
