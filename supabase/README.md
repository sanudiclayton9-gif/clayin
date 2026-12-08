# Supabase setup

1. Open your Supabase project → SQL Editor.
2. Run `migrations/0001_initial_schema.sql`.
3. In Authentication → Users, create your own admin user.
4. Copy the user's UUID.
5. Run (replace the UUID and email):

```sql
insert into public.admin_users (user_id, email, role)
values ('YOUR-AUTH-USER-UUID', 'you@example.com', 'owner');
```

The admin dashboard checks the authenticated user's UUID against `admin_users`. Do not make the admin table publicly writable.

The migration creates RLS policies for customer-owned records. Service-role operations are server-side only. Keep the service role key secret.
