export type AIProviderId = "gemini" | "groq" | "openrouter" | "zhipu";

export interface AIModelDefinition {
  id: string;
  label: string;
  provider: AIProviderId;
  providerLabel: string;
  description: string;
  envKey: string;
}

export interface AvailableAIModel {
  id: string;
  label: string;
  provider: AIProviderId;
  providerLabel: string;
  description: string;
  available: boolean;
}

export const DEFAULT_MODEL_ID = "gemini-3.5-flash-lite";

export const AI_MODELS: AIModelDefinition[] = [
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    provider: "gemini",
    providerLabel: "Google Gemini",
    description: "Fast default model, multilingual & Banglish",
    envKey: "GEMINI_API_KEY",
  },
  {
    id: "gemini-3.5-flash",
    label: "Gemini 3.5 Flash",
    provider: "gemini",
    providerLabel: "Google Gemini",
    description: "Stronger reasoning over longer notes",
    envKey: "GEMINI_API_KEY",
  },
  {
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B",
    provider: "groq",
    providerLabel: "Groq",
    description: "Fast 120B open-weight reasoning model",
    envKey: "GROQ_API_KEY",
  },
  {
    id: "openai/gpt-oss-20b",
    label: "GPT-OSS 20B",
    provider: "groq",
    providerLabel: "Groq",
    description: "Ultra-fast lightweight replies",
    envKey: "GROQ_API_KEY",
  },
  {
    id: "qwen/qwen3.8-27b",
    label: "Qwen 3.8 27B",
    provider: "groq",
    providerLabel: "Groq",
    description: "Alibaba open model, strong multilingual",
    envKey: "GROQ_API_KEY",
  },
  {
    id: "openrouter/free",
    label: "OpenRouter Free (Auto)",
    provider: "openrouter",
    providerLabel: "OpenRouter",
    description: "Automatically routes to an active free model",
    envKey: "OPENROUTER_API_KEY",
  },
  {
    id: "google/gemma-4-31b-it:free",
    label: "Gemma 4 31B",
    provider: "openrouter",
    providerLabel: "OpenRouter",
    description: "Google open-weight model, strong summarization",
    envKey: "OPENROUTER_API_KEY",
  },
  {
    id: "qwen/qwen3-coder:free",
    label: "Qwen3 Coder",
    provider: "openrouter",
    providerLabel: "OpenRouter",
    description: "Alibaba technical & coding Q&A",
    envKey: "OPENROUTER_API_KEY",
  },
  {
    id: "nvidia/nemotron-3-ultra-120b-a12b:free",
    label: "Nemotron 3 Ultra 120B",
    provider: "openrouter",
    providerLabel: "OpenRouter",
    description: "Deep analytical reasoning",
    envKey: "OPENROUTER_API_KEY",
  },
  {
    id: "glm-4.7-flash",
    label: "GLM-4.7 Flash",
    provider: "zhipu",
    providerLabel: "Zhipu AI",
    description: "Zhipu standing free multilingual model",
    envKey: "ZHIPU_API_KEY",
  },
];

export function findModelDefinition(modelId: string | null | undefined): AIModelDefinition {
  return (
    AI_MODELS.find((m) => m.id === modelId) ??
    AI_MODELS.find((m) => m.id === DEFAULT_MODEL_ID)!
  );
}

export function isProviderConfigured(provider: AIProviderId): boolean {
  switch (provider) {
    case "gemini":
      return Boolean(process.env.GEMINI_API_KEY);
    case "groq":
      return Boolean(process.env.GROQ_API_KEY);
    case "openrouter":
      return Boolean(process.env.OPENROUTER_API_KEY);
    case "zhipu":
      return Boolean(process.env.ZHIPU_API_KEY);
  }
}

export function getAvailableModels(): AvailableAIModel[] {
  return AI_MODELS.map((model) => ({
    id: model.id,
    label: model.label,
    provider: model.provider,
    providerLabel: model.providerLabel,
    description: model.description,
    available: isProviderConfigured(model.provider),
  }));
}
