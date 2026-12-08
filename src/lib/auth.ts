import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { ok: false as const, reason: "unauthenticated" as const };

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("role,email")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) return { ok: false as const, reason: "not_admin" as const };
  return { ok: true as const, user, admin };
}
