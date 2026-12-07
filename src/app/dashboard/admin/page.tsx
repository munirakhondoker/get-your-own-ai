import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { isUserAdmin } from "@/lib/auth/admin";
import { AdminPublicKnowledge } from "@/components/AdminPublicKnowledge";
import type { KnowledgeItem } from "@/types/database";

export default async function AdminPage() {
  if (!getSupabaseEnv().isConfigured) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const admin = await isUserAdmin(supabase, user.email);
  if (!admin) {
    redirect("/dashboard");
  }

  const { data } = await supabase
    .from("knowledge_items")
    .select("*")
    .eq("is_public", true)
    .order("updated_at", { ascending: false });

  const items = (data ?? []) as KnowledgeItem[];

  return <AdminPublicKnowledge initialItems={items} />;
}
