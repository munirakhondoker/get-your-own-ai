"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { ArrowUp, Pencil, Trash2 } from "lucide-react";
import type { ChatMessage } from "@/types/database";
import type { AvailableAIModel } from "@/lib/ai/models";

interface ChatInterfaceProps {
  initialMessages: ChatMessage[];
  initialBotName: string;
  initialSelectedModel: string;
  availableModels: AvailableAIModel[];
  knowledgeCount: number;
}

const PROVIDER_ORDER = ["gemini", "groq", "openrouter", "zhipu"] as const;

export function ChatInterface({
  initialMessages,
  initialBotName,
  initialSelectedModel,
  availableModels,
  knowledgeCount,
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [botName, setBotName] = useState(initialBotName);
  const [selectedModel, setSelectedModel] = useState(initialSelectedModel);
  const [savingModel, setSavingModel] = useState(false);

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(initialBotName);
  const [savingName, setSavingName] = useState(false);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  async function handleModelChange(nextModelId: string) {
    const previous = selectedModel;
    setSelectedModel(nextModelId);
    setSavingModel(true);
    setError(null);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedModel: nextModelId }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setSelectedModel(previous);
        setError(data.error ?? "Could not switch model.");
      }
    } catch {
      setSelectedModel(previous);
      setError("Network error while switching model.");
    } finally {
      setSavingModel(false);
    }
  }

  async function handleRename(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    setSavingName(true);
    setError(null);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botName: trimmed }),
      });
      const data = (await response.json()) as {
        botName?: string;
        error?: string;
      };
      if (!response.ok || !data.botName) {
        setError(data.error ?? "Could not update assistant name.");
        return;
      }
      setBotName(data.botName);
      setNameInput(data.botName);
      setEditingName(false);
    } catch {
      setError("Network error while renaming your assistant.");
    } finally {
      setSavingName(false);
    }
  }

  async function sendQuestion() {
    const question = input.trim();
    if (!question || sending) return;

    setError(null);
    setSending(true);
    setInput("");

    const optimisticUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      user_id: "",
      role: "user",
      content: question,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, modelId: selectedModel }),
      });

      const data = (await response.json()) as {
        userMessage?: ChatMessage;
        assistantMessage?: ChatMessage;
        error?: string;
      };

      if (!response.ok || !data.userMessage || !data.assistantMessage) {
        setMessages((prev) =>
          prev.filter((msg) => msg.id !== optimisticUserMsg.id)
        );
        setInput(question);
        setError(data.error ?? "Could not get a reply from your assistant.");
        return;
      }

      setMessages((prev) => [
        ...prev.filter((msg) => msg.id !== optimisticUserMsg.id),
        data.userMessage!,
        data.assistantMessage!,
      ]);
    } catch {
      setMessages((prev) =>
        prev.filter((msg) => msg.id !== optimisticUserMsg.id)
      );
      setInput(question);
      setError("Network error while contacting your assistant.");
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendQuestion();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion();
    }
  }

  async function handleClearHistory() {
    setClearing(true);
    setError(null);
    try {
      const response = await fetch("/api/messages", { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not clear conversation history.");
        return;
      }
      setMessages([]);
      setConfirmClear(false);
    } catch {
      setError("Network error while clearing conversation history.");
    } finally {
      setClearing(false);
    }
  }

  const botInitial = (botName.trim()[0] ?? "A").toUpperCase();

  return (
    <div className="flex h-[calc(100vh-5rem)] flex-col">
      {/* Minimal top header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          {editingName ? (
            <form
              onSubmit={handleRename}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                maxLength={80}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                aria-label="Assistant name"
                className="h-8 rounded-md border border-border-strong bg-surface px-3 text-sm text-ink"
              />
              <button
                type="submit"
                disabled={savingName}
                className="h-8 rounded-md bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60"
              >
                {savingName ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingName(false);
                  setNameInput(botName);
                }}
                className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-medium tracking-tight text-ink sm:text-2xl">
                {botName}
              </h1>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                aria-label="Rename assistant"
                title="Rename assistant"
                className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Model selector */}
          <label htmlFor="chat-model-select" className="sr-only">
            AI Model
          </label>
          <select
            id="chat-model-select"
            value={selectedModel}
            disabled={savingModel || sending}
            onChange={(e) => void handleModelChange(e.target.value)}
            className="h-8 max-w-[230px] rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink-subtle/70 disabled:opacity-60"
          >
            {PROVIDER_ORDER.map((provider) => {
              const group = availableModels.filter(
                (m) => m.provider === provider
              );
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

          {messages.length > 0 && (
            <div className="flex items-center gap-1.5">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    disabled={clearing}
                    className="h-8 rounded-lg bg-danger px-3 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
                  >
                    {clearing ? "Clearing..." : "Confirm clear"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink-muted transition-colors hover:border-border-strong hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear history
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Notices & errors */}
      {knowledgeCount === 0 && (
        <div className="mt-4 shrink-0 rounded-lg border border-border-strong bg-surface-muted px-4 py-3 text-sm text-ink">
          You have not added any knowledge yet.{" "}
          <Link
            href="/dashboard/knowledge"
            className="font-medium text-accent underline underline-offset-4"
          >
            Add your first note
          </Link>{" "}
          so {botName} has something to answer from.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 shrink-0 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {/* Open scrollable conversation canvas */}
      <div className="flex-1 overflow-y-auto py-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft font-editorial text-lg font-medium text-accent">
              {botInitial}
            </div>
            <h2 className="mt-4 text-2xl font-medium tracking-tight text-ink sm:text-3xl">
              Ask {botName} a question
            </h2>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6 px-1">
            {messages.map((msg) => {
              const isUser = msg.role === "user";

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl bg-surface-muted px-4 py-2.5 text-sm leading-relaxed text-ink">
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3.5">
                  <div
                    aria-hidden="true"
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-medium text-white"
                  >
                    {botInitial}
                  </div>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="whitespace-pre-wrap text-sm leading-7 text-ink">
                      {msg.content}
                    </p>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start gap-3.5">
                <div
                  aria-hidden="true"
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-medium text-white"
                >
                  {botInitial}
                </div>
                <div className="pt-1 text-sm text-ink-muted">
                  Checking your saved knowledge...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom pinned ChatGPT-style composer */}
      <div className="shrink-0 pt-2">
        <form
          onSubmit={handleFormSubmit}
          className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-border-strong bg-surface px-4 py-2.5 shadow-xs transition-colors focus-within:border-accent"
        >
          <label htmlFor="chat-input" className="sr-only">
            Ask your personal AI
          </label>
          <textarea
            ref={textareaRef}
            id="chat-input"
            rows={1}
            maxLength={4000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message ${botName}...`}
            className="max-h-40 flex-1 resize-none bg-transparent py-1.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-border-strong disabled:text-paper"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
