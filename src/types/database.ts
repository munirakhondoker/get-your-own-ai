export type KnowledgeSourceType = "text" | "pdf" | "image" | "doc";

export interface KnowledgeItem {
  id: string;
  user_id: string;
  title: string;
  content: string;
  is_public: boolean;
  source_type: KnowledgeSourceType;
  file_name: string | null;
  owner_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface BotProfile {
  user_id: string;
  bot_name: string;
  selected_model: string;
  updated_at: string;
}
