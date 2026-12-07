import type { SupabaseClient } from "@supabase/supabase-js";

function isEmailInEnvList(email: string): boolean {
  const raw = process.env.ADMIN_EMAILS ?? "";
  if (!raw.trim()) return false;
  const target = email.trim().toLowerCase();
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes(target);
}

export async function isUserAdmin(
  supabase: SupabaseClient,
  email: string | null | undefined
): Promise<boolean> {
  if (!email) return false;
  if (isEmailInEnvList(email)) return true;

  const { data, error } = await supabase
    .from("admin_users")
    .select("email")
    .ilike("email", email.trim())
    .maybeSingle();

  if (error) {
    // Table may not exist yet before migration_v2.sql is run
    return false;
  }

  return Boolean(data);
}
