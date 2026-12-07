import { GoogleGenAI } from "@google/genai";
import type { ChatMessage, KnowledgeItem } from "@/types/database";
import {
  DEFAULT_MODEL_ID,
  findModelDefinition,
  type AIProviderId,
} from "./models";

const MAX_KNOWLEDGE_CHARS = 80000;

function formatKnowledgeContext(items: KnowledgeItem[]): string {
  let remaining = MAX_KNOWLEDGE_CHARS;
  const blocks: string[] = [];

  for (const item of items) {
    const block = `[Note: ${item.title}]\n${item.content.trim()}`;
    if (block.length <= remaining) {
      blocks.push(block);
      remaining -= block.length + 2;
    } else if (remaining > 200) {
      blocks.push(`${block.slice(0, remaining)}...`);
      break;
    } else {
      break;
    }
  }

  return blocks.join("\n\n---\n\n");
}

export function buildSystemInstruction(
  botName: string,
  knowledgeItems: KnowledgeItem[]
): string {
  const formattedKnowledge = formatKnowledgeContext(knowledgeItems);

  return [
    `You are "${botName}", a private personal AI assistant built inside GET YOUR OWN AI.`,
    "",
    "GROUNDING & ANSWERING RULES:",
    "1. Primary Source: Always check SAVED KNOWLEDGE first. If the answer is directly in SAVED KNOWLEDGE, answer directly and accurately from it.",
    "2. Related Questions Allowed: If the user's question is closely related to a topic, concept, study area, or domain already present in SAVED KNOWLEDGE (even if the exact detail is not written word-for-word), you MAY answer by connecting your knowledge to their saved context and giving a helpful, accurate explanation or suggestion.",
    "3. Never Invent Private/Specific Facts: If the question asks for a specific personal, private, or business fact that is NOT in SAVED KNOWLEDGE (for example: someone's name, phone number, address, salary, pricing, or an unmentioned person/policy), do NOT guess or make it up. Clearly tell the user that this information is not in their saved knowledge yet and invite them to add it in their Knowledge Library.",
    "4. Unrelated Topics: If the question has no connection at all to anything in SAVED KNOWLEDGE, politely let the user know it is outside their saved knowledge.",
    "5. Tone & Style: Keep answers clear, direct, and natural. Do NOT mention note titles, phrases like 'from your note', or where the information came from unless the user specifically asks.",
    "6. MULTILINGUAL & BANGLISH SUPPORT: The user's questions and saved notes may be in English, Bengali (বাংলা), or Banglish (Bengali written in English/Latin letters, e.g. 'amar naam ki', 'ami kothay thaki', 'eta ki'). Always understand the meaning across English, Bengali, and Banglish to find matching facts in SAVED KNOWLEDGE. Reply in the same language and style the user used (e.g., reply in natural Banglish when asked in Banglish, Bengali when asked in Bengali, and English when asked in English).",
    "",
    "SAVED KNOWLEDGE:",
    formattedKnowledge,
  ].join("\n");
}

async function callGemini(params: {
  modelId: string;
  systemInstruction: string;
  history: Pick<ChatMessage, "role" | "content">[];
  question: string;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it to .env.local to use Google Gemini models."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const recentHistory = params.history.slice(-12).map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const response = await ai.models.generateContent({
    model: params.modelId,
    contents: [
      ...recentHistory,
      { role: "user", parts: [{ text: params.question }] },
    ],
    config: {
      systemInstruction: params.systemInstruction,
      temperature: 0.3,
    },
  });

  return (
    response.text?.trim() ||
    "I could not generate a response right now. Please try asking again."
  );
}

const OPENAI_COMPAT_ENDPOINTS: Record<
  Exclude<AIProviderId, "gemini">,
  { url: string; envKey: string; label: string }
> = {
  groq: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    envKey: "GROQ_API_KEY",
    label: "GroqCloud",
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    envKey: "OPENROUTER_API_KEY",
    label: "OpenRouter",
  },
  zhipu: {
    url: "https://api.z.ai/api/paas/v4/chat/completions",
    envKey: "ZHIPU_API_KEY",
    label: "Zhipu AI",
  },
};

async function callOpenAICompatible(params: {
  provider: Exclude<AIProviderId, "gemini">;
  modelId: string;
  systemInstruction: string;
  history: Pick<ChatMessage, "role" | "content">[];
  question: string;
}): Promise<string> {
  const cfg = OPENAI_COMPAT_ENDPOINTS[params.provider];
  const apiKey = process.env[cfg.envKey];

  if (!apiKey) {
    throw new Error(
      `${cfg.envKey} is not configured. Add it to .env.local to use ${cfg.label} models.`
    );
  }

  const messages = [
    { role: "system", content: params.systemInstruction },
    ...params.history.slice(-12).map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
    { role: "user", content: params.question },
  ];

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };

  if (params.provider === "openrouter") {
    headers["HTTP-Referer"] =
      process.env.NEXT_PUBLIC_SITE_URL || "https://get-your-own-ai.vercel.app";
    headers["X-Title"] = "GET YOUR OWN AI";
  }

  const response = await fetch(cfg.url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: params.modelId,
      messages,
      temperature: 0.3,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string } | string;
  };

  if (!response.ok) {
    const errMsg =
      typeof payload.error === "string"
        ? payload.error
        : payload.error?.message || `${cfg.label} returned HTTP ${response.status}`;
    throw new Error(errMsg);
  }

  const text = payload.choices?.[0]?.message?.content?.trim();
  return (
    text ||
    "I could not generate a response right now. Please try asking again."
  );
}

export async function generateGroundedReply(params: {
  botName: string;
  modelId?: string | null;
  knowledgeItems: KnowledgeItem[];
  history: Pick<ChatMessage, "role" | "content">[];
  question: string;
}): Promise<string> {
  const selected = findModelDefinition(params.modelId || DEFAULT_MODEL_ID);
  const systemInstruction = buildSystemInstruction(
    params.botName,
    params.knowledgeItems
  );

  if (selected.provider === "gemini") {
    return callGemini({
      modelId: selected.id,
      systemInstruction,
      history: params.history,
      question: params.question,
    });
  }

  return callOpenAICompatible({
    provider: selected.provider,
    modelId: selected.id,
    systemInstruction,
    history: params.history,
    question: params.question,
  });
}
