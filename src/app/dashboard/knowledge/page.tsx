import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { KnowledgeManager } from "@/components/KnowledgeManager";
import type { KnowledgeItem } from "@/types/database";

export default async function KnowledgePage() {
  if (!getSupabaseEnv().isConfigured) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data } = await supabase
    .from("knowledge_items")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  const items = (data ?? []) as KnowledgeItem[];

  return <KnowledgeManager initialItems={items} />;
}
