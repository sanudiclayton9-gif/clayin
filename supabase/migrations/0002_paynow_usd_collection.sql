alter table public.transactions
  add column if not exists paynow_browser_url text,
  add column if not exists paynow_poll_url text,
  add column if not exists paynow_started_at timestamptz,
  add column if not exists paynow_reference text;

create index if not exists transactions_paynow_reference_idx
  on public.transactions(paynow_reference)
  where paynow_reference is not null;
