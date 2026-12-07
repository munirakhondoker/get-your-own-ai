"use client";

import type { AvailableAIModel } from "@/lib/ai/models";

const PROVIDER_ORDER = ["gemini", "groq", "openrouter", "zhipu"] as const;

interface ModelSelectProps {
  id: string;
  value: string;
  models: AvailableAIModel[];
  disabled?: boolean;
  compact?: boolean;
  onChange: (modelId: string) => void;
}

export function ModelSelect({
  id,
  value,
  models,
  disabled = false,
  compact = false,
  onChange,
}: ModelSelectProps) {
  if (models.length === 0) return null;

  return (
    <div className="inline-flex items-center">
      <label htmlFor={id} className="sr-only">
        AI Model
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`cursor-pointer rounded-full border border-transparent bg-paper font-medium text-ink-muted transition-colors hover:border-border hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 ${
          compact
            ? "h-7 max-w-[175px] px-2.5 text-[11px]"
            : "h-8 max-w-[220px] px-3 text-xs"
        }`}
      >
        {PROVIDER_ORDER.map((provider) => {
          const group = models.filter((m) => m.provider === provider);
          if (group.length === 0) return null;
          return (
            <optgroup key={provider} label={group[0].providerLabel}>
              {group.map((model) => (
                <option
                  key={model.id}
                  value={model.id}
                  disabled={!model.available}
                >
                  {model.label}
                  {!model.available ? " (Add API key)" : ""}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </div>
  );
}
