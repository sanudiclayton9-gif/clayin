-- Server-only WhatsApp conversation history. Customer phone numbers and message
-- contents are personal data; never expose this table to browser clients.
create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  phone_number text not null,
  direction text not null check (direction in ('inbound', 'outbound')),
  content text not null check (char_length(content) between 1 and 4096),
  provider_message_id text unique,
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_messages_phone_created_idx
  on public.whatsapp_messages(phone_number, created_at desc);

alter table public.whatsapp_messages enable row level security;
-- No browser-facing policies: service-role server code only.
