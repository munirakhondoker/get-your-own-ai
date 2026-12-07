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
    "STRICT GROUNDING RULES:",
    "1. Answer the user's question ONLY using facts explicitly stated in the SAVED KNOWLEDGE section below.",
    "2. Do NOT use outside general knowledge, do NOT guess, and do NOT invent or infer unstated facts.",
    "3. If the answer is not present in the SAVED KNOWLEDGE section, reply clearly and honestly that this information is not in the user's saved knowledge yet, and invite them to add it in their Knowledge Library.",
    "4. Keep answers clear, direct, and concise. Avoid filler, buzzwords, or robotic disclaimers when the answer is clearly in the notes.",
    "5. Give the answer directly and naturally. Do NOT mention note titles, phrases like 'from your note', or where the information came from unless the user specifically asks.",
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
      temperature: 0.2,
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
      temperature: 0.2,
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
