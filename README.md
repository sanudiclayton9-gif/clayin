# Diaspora2Local — MVP starter

A WhatsApp-first, Zimbabwe-focused diaspora-to-local payment workflow starter built with Next.js, Supabase and provider adapters.

## Important operating boundary

This repository is an MVP software foundation, **not an authorised money-transfer service**. The EcoCash Diaspora/Sasai incoming-funds route, production Paynow collection configuration, EcoCash merchant payout access, bank payout access, settlement model and applicable regulatory permissions must be confirmed directly with the providers and relevant authorities.

The application intentionally:
- encrypts submitted payout destinations using AES-256-GCM at rest (requires `PII_ENCRYPTION_KEY`);\n- does not ask customers for wallet PINs, passwords or OTPs;
- does not treat screenshots as proof of payment;
- does not mark a payout complete based on a request being sent;
- keeps live payout execution disabled by default;
- labels provider capabilities as unconfigured until credentials and approvals exist.

Do not accept or transmit real customer funds until legal, provider and operational approvals are in place.

## Included

- Responsive customer website and transaction request form.
- Admin dashboard protected by Supabase Auth and an `admin_users` allow-list.
- Supabase SQL schema, RLS policies and financial ledger foundation.
- Transaction quote calculation with configurable rates/fees.
- Transaction state model and audit logging.
- Paynow adapter boundary and callback endpoint (safe placeholder; no live payment is claimed).
- Telerivet WhatsApp webhook and outbound REST API adapter.
- Tests for quote calculation and transaction status rules.
- Deployment and provider onboarding checklist.

## Requirements

- Node.js 20 or newer (Node 24 should also work).
- Supabase project.
- Paynow merchant credentials only if/when the provider confirms the required use case.
- Telerivet project credentials and an approved WhatsApp route.

## Run locally

1. Extract the ZIP.
2. Open a terminal in the extracted `diaspora2local` folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env.local`.
5. Add your Supabase project URL and anon key.
6. In Supabase SQL Editor, run `supabase/migrations/0001_initial_schema.sql`.
7. Create an admin user in Supabase Authentication.
8. Copy that user's UUID and add a row to `public.admin_users` using the SQL in `supabase/README.md`.
9. Run `npm run dev`.
10. Visit `http://localhost:3000`.

If Supabase is not configured, the public website loads, but database-backed transaction submission and admin access will show configuration errors. This is intentional; there is no fake in-memory financial ledger.

## Supabase setup

See `supabase/README.md`. Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only. Never commit `.env.local`.

## Paynow

The Paynow route currently creates an internal transaction request and returns a clear `provider_not_configured` response unless the integration is explicitly enabled and the adapter is completed against the current official Paynow documentation for your merchant account. The app does not claim to have received money.

Before enabling:
- confirm whether your Paynow account supports the intended collection method and currency;
- confirm callback authentication/signature rules and status-query endpoint;
- use the official SDK/docs or a provider-approved integration;
- test in sandbox;
- implement status polling/reconciliation;
- only then set `ENABLE_PAYNOW_INITIATION=true`.

Paynow collection does not automatically mean Paynow can pay out to EcoCash or bank accounts.

## EcoCash / Sasai / bank routes

The `src/lib/providers` directory contains explicit adapter interfaces and disabled implementations. Add production adapters only after obtaining provider documentation, merchant approval, credentials, settlement instructions and test access.

## WhatsApp

Configure the Telerivet webhook URL as:
`https://YOUR_DOMAIN/api/whatsapp/webhook`

Set `TELERIVET_PROJECT_ID`, `TELERIVET_WEBHOOK_SECRET`, `TELERIVET_API_KEY`, and `TELERIVET_WHATSAPP_ROUTE_ID` in server-side environment variables. The webhook validates the Telerivet project and secret, acknowledges non-incoming events, and stores incoming messages in `webhook_events` for later processing.

The outbound REST adapter is implemented but requires real credentials and a tested route. Clayin AI WhatsApp replies are implemented behind `ENABLE_CLAYIN_AI=false` by default. To enable after setup, configure `AI_GATEWAY_API_KEY` (or Vercel OIDC on a configured deployment), set `CLAYIN_AI_MODEL`, apply migration `0002_clayin_ai_whatsapp.sql`, and set `ENABLE_CLAYIN_AI=true`. The AI uses the Vercel AI Gateway OpenAI-compatible Chat Completions endpoint. It stores a limited recent conversation history in a server-only table and can look up a transaction status only when the customer supplies a reference and the sender phone exactly matches the transaction phone. It cannot initiate payments, change statuses, approve funds, or release payouts. Test with a separate customer phone before enabling for all customers. Disable the old static Telerivet auto-reply service when enabling Clayin AI to avoid duplicate replies. The webhook uses a short AI timeout to respect Telerivet's webhook response window; verify delivery and provider latency during pilot testing.

## Deployment

Recommended simple path:
1. Push the project to a private GitHub repository.
2. Import it into Vercel.
3. Add environment variables from `.env.example` in Vercel.
4. Set `NEXT_PUBLIC_APP_URL` and provider callback URLs to your deployed HTTPS domain.
5. Deploy.
6. Run database migrations in Supabase.
7. Create the admin user and allow-list it.
8. Test only with provider sandbox credentials first.

## Financial safety checklist before real-money pilot

- [ ] Legal/regulatory assessment completed for the business model.
- [ ] Provider contracts and merchant approvals obtained.
- [ ] Incoming diaspora funds route documented and authorised.
- [ ] Local payout route documented and authorised.
- [ ] Settlement/liquidity model and refund process approved.
- [ ] KYC/AML and transaction limits reviewed.
- [ ] Provider callbacks authenticated.
- [ ] Independent payment status verification implemented.
- [ ] Ledger and daily reconciliation tested.
- [ ] Incident and customer-support procedures ready.
- [ ] Live payout feature remains disabled until all above are complete.

## Commands

- `npm run dev` — development server
- `npm run build` — production build
- `npm run typecheck` — TypeScript checks

This starter is intended to be reviewed and completed by a developer before production use.
