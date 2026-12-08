create extension if not exists pgcrypto;

create type public.transaction_status as enum (
  'created',
  'awaiting_funds',
  'funds_verified',
  'payout_processing',
  'completed',
  'failed',
  'expired',
  'under_review',
  'refund_pending',
  'refunded'
);

create type public.money_currency as enum ('USD', 'ZWG');
create type public.payout_method as enum ('ecocash', 'bank');
create type public.source_wallet as enum ('ecocash_diaspora', 'sasai', 'other_authorised');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone_e164 text unique,
  created_at timestamptz not null default now()
);

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner','admin','support','finance')),
  created_at timestamptz not null default now()
);

create table public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  from_currency public.money_currency not null,
  to_currency public.money_currency not null,
  rate numeric(20,8) not null check (rate > 0),
  active boolean not null default false,
  valid_from timestamptz not null default now(),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create unique index one_active_rate_per_pair
on public.exchange_rates(from_currency, to_currency)
where active = true;

create table public.service_fees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  flat_fee numeric(20,2) not null default 0 check (flat_fee >= 0),
  percentage numeric(8,4) not null default 0 check (percentage >= 0 and percentage <= 100),
  currency public.money_currency not null,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid references auth.users(id),
  customer_name text,
  customer_phone text,
  source_wallet public.source_wallet not null,
  source_currency public.money_currency not null,
  source_amount numeric(20,2) not null check (source_amount > 0),
  payout_method public.payout_method not null,
  payout_currency public.money_currency not null,
  payout_destination text not null,
  exchange_rate numeric(20,8) not null check (exchange_rate > 0),
  service_fee numeric(20,2) not null default 0 check (service_fee >= 0),
  payout_amount numeric(20,2) not null check (payout_amount >= 0),
  status public.transaction_status not null default 'created',
  provider_reference text,
  risk_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index transactions_created_at_idx on public.transactions(created_at desc);
create index transactions_status_idx on public.transactions(status);
create index transactions_phone_idx on public.transactions(customer_phone);

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id),
  provider text not null,
  provider_event_id text,
  event_type text not null,
  verified boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(provider, provider_event_id)
);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null unique references public.transactions(id),
  provider text not null,
  provider_reference text,
  status text not null default 'not_started'
    check (status in ('not_started','submitted','processing','confirmed','failed','reversed','manual_review')),
  amount numeric(20,2) not null check (amount > 0),
  currency public.money_currency not null,
  destination_masked text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ledger_accounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  currency public.money_currency not null,
  account_type text not null check (account_type in ('asset','liability','equity','income','expense')),
  created_at timestamptz not null default now()
);

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references public.transactions(id),
  journal_id uuid not null,
  account_id uuid not null references public.ledger_accounts(id),
  debit numeric(20,2) not null default 0 check (debit >= 0),
  credit numeric(20,2) not null default 0 check (credit >= 0),
  currency public.money_currency not null,
  memo text not null,
  created_at timestamptz not null default now(),
  check ((debit > 0 and credit = 0) or (credit > 0 and debit = 0))
);

create index ledger_entries_journal_idx on public.ledger_entries(journal_id);
create index ledger_entries_transaction_idx on public.ledger_entries(transaction_id);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_key text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(provider, event_key)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.reconciliation_records (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  statement_reference text,
  internal_reference text,
  amount numeric(20,2),
  currency public.money_currency,
  result text not null check (result in ('matched','missing_internal','missing_provider','amount_mismatch','manual_review')),
  notes text,
  created_at timestamptz not null default now()
);

-- Seed standard ledger accounts. These are account definitions, not balances.
insert into public.ledger_accounts(code,name,currency,account_type) values
('CASH_USD','Provider settlement USD','USD','asset'),
('CUSTOMER_FUNDS_USD','Customer funds held USD','USD','liability'),
('FEE_INCOME_USD','Service fee income USD','USD','income'),
('PAYOUT_CLEARING_USD','Payout clearing USD','USD','asset'),
('CASH_ZWG','Provider settlement ZWG','ZWG','asset'),
('CUSTOMER_FUNDS_ZWG','Customer funds held ZWG','ZWG','liability'),
('FEE_INCOME_ZWG','Service fee income ZWG','ZWG','income'),
('PAYOUT_CLEARING_ZWG','Payout clearing ZWG','ZWG','asset')
on conflict (code) do nothing;

alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.payment_events enable row level security;
alter table public.payouts enable row level security;
alter table public.exchange_rates enable row level security;
alter table public.service_fees enable row level security;
alter table public.admin_users enable row level security;
alter table public.ledger_accounts enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.audit_logs enable row level security;
alter table public.reconciliation_records enable row level security;
alter table public.webhook_events enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

create policy "transactions_select_own" on public.transactions
for select using (auth.uid() = customer_id);
create policy "transactions_insert_own" on public.transactions
for insert with check (auth.uid() = customer_id);

create policy "active_rates_read" on public.exchange_rates
for select using (active = true);
create policy "active_fees_read" on public.service_fees
for select using (active = true);

create policy "admin_users_read_self" on public.admin_users
for select using (auth.uid() = user_id);

-- Financial tables, provider events, webhooks and audit logs are server-only.
-- Use the service role from trusted server code; never expose it to browsers.
