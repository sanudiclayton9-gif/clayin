# Architecture notes

The initial implementation is a modular Next.js application. API routes run server-side and use the Supabase service role only on the server. Provider modules expose collection/payout interfaces. Unavailable provider adapters return explicit failures rather than simulated success.

Recommended next engineering increments:
1. Build a server-side `create_transaction` Postgres function that atomically stores the request and quote snapshot.
2. Add customer authentication and verified phone ownership.
3. Add a balanced-ledger posting function that rejects unbalanced journals.
4. Implement provider adapters against current approved documentation.
5. Add a durable job queue/outbox for provider requests and notifications.
6. Add reconciliation imports and exception management.
7. Add automated integration tests with provider sandbox accounts.
