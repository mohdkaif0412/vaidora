-- Orders, prescriptions, payments, content and system tables.
create table public.cart_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  qty int not null check (qty between 1 and 50),
  updated_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,20}$'),
  type public.coupon_type not null,
  value int not null check (value > 0),          -- percent, or paise when flat
  min_subtotal int not null default 0 check (min_subtotal >= 0),
  max_discount int check (max_discount > 0),
  usage_limit int check (usage_limit > 0),
  per_user_limit int not null default 1 check (per_user_limit > 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint percent_range check (type <> 'percent' or value <= 100)
);

create table public.delivery_pincodes (
  pincode text primary key check (pincode ~ '^[1-9][0-9]{5}$'),
  area text,
  fee int not null default 0 check (fee >= 0),
  free_above int check (free_above >= 0),
  eta_days int not null default 1 check (eta_days between 0 and 30),
  cod_allowed boolean not null default true,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create sequence public.order_no_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('VD' || nextval('public.order_no_seq')),
  user_id uuid not null references auth.users (id),
  status public.order_status not null default 'placed',
  fulfilment public.fulfilment_type not null,
  address jsonb,                                  -- snapshot, so later edits don't rewrite history
  subtotal int not null check (subtotal >= 0),
  discount int not null default 0 check (discount >= 0),
  delivery_fee int not null default 0 check (delivery_fee >= 0),
  tax int not null default 0 check (tax >= 0),    -- GST already included in the total
  total int not null check (total >= 0),
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pending',
  coupon_id uuid references public.coupons (id),
  delivery_staff_id uuid references public.staff_members (user_id),
  idempotency_key uuid not null,
  rx_cleared_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key),
  constraint totals_add_up check (total = subtotal - discount + delivery_fee),
  constraint delivery_needs_address check (fulfilment = 'pickup' or address is not null)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_delivery_idx on public.orders (delivery_staff_id) where delivery_staff_id is not null;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  qty int not null check (qty > 0),
  name text not null,
  pack_size text not null,
  schedule public.drug_schedule not null,
  mrp int not null,
  unit_price int not null check (unit_price > 0),
  discount int not null default 0 check (discount >= 0),
  gst_rate numeric(4, 2) not null,
  tax int not null default 0,
  hsn text not null,
  line_total int not null check (line_total >= 0),
  unique (order_id, product_id),
  constraint schedule_x_never_sold_online check (schedule <> 'X'),
  constraint only_otc_discounted check (discount = 0 or schedule = 'OTC'),
  constraint line_adds_up check (line_total = unit_price * qty - discount)
);
create index order_items_product_idx on public.order_items (product_id);

create table public.coupon_redemptions (
  order_id uuid primary key references public.orders (id) on delete cascade,
  coupon_id uuid not null references public.coupons (id),
  user_id uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);
create index coupon_redemptions_idx on public.coupon_redemptions (coupon_id, user_id);

create table public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  batch_id uuid not null references public.batches (id),
  qty int not null check (qty > 0),
  status public.reservation_status not null default 'active',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_item_id, batch_id)
);
create index stock_reservations_expiry_idx on public.stock_reservations (expires_at) where status = 'active';
create index stock_reservations_batch_idx on public.stock_reservations (batch_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  actor uuid,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

create table public.order_notes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  author uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
create index order_notes_order_idx on public.order_notes (order_id, created_at);

create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id),
  order_id uuid references public.orders (id) on delete set null,
  file_path text not null unique,
  mime text not null check (mime in ('image/jpeg', 'image/png', 'application/pdf')),
  size_bytes int not null check (size_bytes between 1 and 10485760),
  status public.prescription_status not null default 'pending',
  doctor_name text check (char_length(doctor_name) between 2 and 120),
  patient_name text check (char_length(patient_name) between 2 and 120),
  prescribed_on date,
  valid_until date,
  reviewed_by uuid references public.staff_members (user_id),
  reviewed_at timestamptz,
  reject_reason text check (char_length(reject_reason) between 3 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint approval_is_complete check (
    status <> 'approved' or (doctor_name is not null and patient_name is not null
      and prescribed_on is not null and valid_until is not null
      and valid_until >= prescribed_on and reviewed_by is not null and reviewed_at is not null)),
  constraint rejection_has_reason check (
    status <> 'rejected' or (reject_reason is not null and reviewed_by is not null))
);
create index prescriptions_user_idx on public.prescriptions (user_id, created_at desc);
create index prescriptions_queue_idx on public.prescriptions (created_at) where status = 'pending';
create index prescriptions_order_idx on public.prescriptions (order_id);

create table public.prescription_approvals (
  order_item_id uuid primary key references public.order_items (id) on delete cascade,
  prescription_id uuid not null references public.prescriptions (id),
  approved_qty int not null check (approved_qty > 0),
  pharmacist_id uuid not null references public.staff_members (user_id),
  pharmacist_reg_no text not null,
  created_at timestamptz not null default now()
);
create index prescription_approvals_rx_idx on public.prescription_approvals (prescription_id);

create table public.invoice_counters (
  fiscal_year text primary key,
  last_no int not null default 0
);
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id),
  invoice_no text not null unique,
  fiscal_year text not null,
  taxable int not null,
  cgst int not null default 0,
  sgst int not null default 0,
  igst int not null default 0,
  total int not null,
  seller jsonb not null,                          -- name, address, GSTIN and licence at time of issue
  issued_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  amount int not null check (amount > 0),
  status text not null default 'created' check (status in ('created', 'authorized', 'captured', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id),
  provider_refund_id text unique,
  amount int not null check (amount > 0),
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
create index refunds_payment_idx on public.refunds (payment_id);
create table public.payment_events (
  provider_event_id text primary key,             -- a repeated webhook collides here and is ignored
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_hi text,
  body text,
  body_hi text,
  product_id uuid references public.products (id) on delete cascade,
  category_id uuid references public.categories (id) on delete cascade,
  image_path text,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  active boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint one_target check (num_nonnulls(product_id, category_id) <= 1)
);
create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  question_hi text,
  answer text not null,
  answer_hi text,
  sort int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
create table public.store_settings (
  id boolean primary key default true check (id),
  store_name text not null default 'Vaidora',
  address text not null,
  state text not null,
  state_code text not null check (state_code ~ '^[0-9]{2}$'),
  phone text not null,
  whatsapp text not null,
  email text not null,
  map_url text not null,
  hours jsonb not null,
  drug_licence_no text not null,
  gstin text not null,
  pharmacist_name text not null,
  pharmacist_reg_no text not null,
  is_placeholder boolean not null default true,   -- shows "sample details" marking until replaced
  updated_at timestamptz not null default now()
);

create table public.refill_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  interval_days int not null check (interval_days between 7 and 180),
  next_due date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  order_id uuid references public.orders (id) on delete cascade,
  channel text not null check (channel in ('email', 'sms', 'whatsapp')),
  template text not null,
  payload jsonb not null default '{}',
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index notifications_queue_idx on public.notifications (created_at) where status = 'queued';

create table public.rate_limits (
  bucket text not null,
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (bucket, key, window_start)
);
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_entity_idx on public.audit_log (entity, entity_id, created_at desc);
create index audit_log_time_idx on public.audit_log (created_at desc);

create trigger audit_log_immutable before update or delete on public.audit_log
  for each row execute function private.forbid_change();

do $$ declare t text; begin
  foreach t in array array['coupons','delivery_pincodes','orders','prescriptions','payments','banners','faqs','store_settings','cart_items'] loop
    execute format('create trigger %I before update on public.%I for each row execute function private.touch_updated_at()', t || '_touch', t);
  end loop;
end $$;
