import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { ChatInterface } from "@/components/ChatInterface";
import type { ChatMessage } from "@/types/database";

export default async function ChatPage() {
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

  const [messagesRes, profileRes, knowledgeCountRes] = await Promise.all([
    supabase
      .from("chat_messages")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("bot_profiles")
      .select("bot_name")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("knowledge_items")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  const initialMessages = (messagesRes.data ?? []) as ChatMessage[];
  const initialBotName = profileRes.data?.bot_name ?? "My Personal AI";
  const knowledgeCount = knowledgeCountRes.count ?? 0;

  return (
    <ChatInterface
      initialMessages={initialMessages}
      initialBotName={initialBotName}
      knowledgeCount={knowledgeCount}
    />
  );
}
