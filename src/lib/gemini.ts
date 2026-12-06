import { GoogleGenAI } from "@google/genai";
import type { ChatMessage, KnowledgeItem } from "@/types/database";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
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

function buildSystemInstruction(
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

export async function generateGroundedReply(params: {
  botName: string;
  knowledgeItems: KnowledgeItem[];
  history: Pick<ChatMessage, "role" | "content">[];
  question: string;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it to .env.local to enable AI replies."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const systemInstruction = buildSystemInstruction(
    params.botName,
    params.knowledgeItems
  );

  const recentHistory = params.history.slice(-12).map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const contents = [
    ...recentHistory,
    {
      role: "user",
      parts: [{ text: params.question }],
    },
  ];

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      temperature: 0.2,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    return "I could not generate a response right now. Please try asking again.";
  }

  return text;
}
