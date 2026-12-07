"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, Maximize2, MessageSquare, X } from "lucide-react";
import { ModelSelect } from "@/components/ModelSelect";
import type { ChatMessage } from "@/types/database";
import type { AvailableAIModel } from "@/lib/ai/models";

export function FloatingChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [botName, setBotName] = useState("My Personal AI");
  const [selectedModel, setSelectedModel] = useState("gemini-3.5-flash-lite");
  const [availableModels, setAvailableModels] = useState<AvailableAIModel[]>(
    []
  );
  const [savingModel, setSavingModel] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const shouldShow =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/knowledge");

  useEffect(() => {
    if (!open || !shouldShow) return;

    let cancelled = false;
    async function loadMessages() {
      if (!loadedOnce) setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/messages");
        const data = (await res.json()) as {
          messages?: ChatMessage[];
          botName?: string;
          selectedModel?: string;
          availableModels?: AvailableAIModel[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? "Could not load conversation.");
          return;
        }
        setMessages(data.messages ?? []);
        if (data.botName) setBotName(data.botName);
        if (data.selectedModel) setSelectedModel(data.selectedModel);
        if (data.availableModels) setAvailableModels(data.availableModels);
        setLoadedOnce(true);
      } catch {
        if (!cancelled) {
          setError("Network error while loading chat.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadMessages();
    return () => {
      cancelled = true;
    };
  }, [open, shouldShow, loadedOnce]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, open]);

  if (!shouldShow) {
    return null;
  }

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
        setError(data.error ?? "Could not get a reply.");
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

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendQuestion();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion();
    }
  }

  const botInitial = (botName.trim()[0] ?? "A").toUpperCase();

  return (
    <>
      {open && (
        <section
          aria-label="Quick chat with your personal AI"
          className="fixed bottom-22 right-6 z-40 flex h-[500px] max-h-[calc(100vh-8rem)] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border-strong bg-paper shadow-lg"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-medium text-white"
              >
                {botInitial}
              </div>
              <p className="truncate font-editorial text-base font-medium leading-tight text-ink">
                {botName}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <Link
                href="/dashboard/chat"
                onClick={() => setOpen(false)}
                aria-label="Open full chat"
                title="Open full chat"
                className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                title="Close chat"
                className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {error && (
              <div
                role="alert"
                className="mb-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
              >
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-ink-muted">
                Loading conversation...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft font-editorial text-base font-medium text-accent">
                  {botInitial}
                </div>
                <p className="mt-3 font-editorial text-lg font-medium text-ink">
                  Ask {botName} a question
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";

                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl bg-surface-muted px-3.5 py-2 text-sm leading-relaxed text-ink">
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex items-start gap-2.5">
                      <div
                        aria-hidden="true"
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-medium text-white"
                      >
                        {botInitial}
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {sending && (
                  <div className="flex items-start gap-2.5">
                    <div
                      aria-hidden="true"
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-medium text-white"
                    >
                      {botInitial}
                    </div>
                    <p className="pt-0.5 text-sm text-ink-muted">Thinking...</p>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="shrink-0 border-t border-border bg-surface p-3">
            <form
              onSubmit={handleSubmit}
              className="rounded-xl border border-border-strong bg-paper px-3 pb-2 pt-2.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15"
            >
              <label htmlFor="floating-chat-input" className="sr-only">
                Message {botName}
              </label>
              <textarea
                id="floating-chat-input"
                rows={1}
                maxLength={4000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Message ${botName}...`}
                className="chat-composer-input max-h-28 w-full resize-none border-0 bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
              />
              <div className="mt-1.5 flex items-center justify-end gap-1.5">
                <ModelSelect
                  id="floating-chat-model-select"
                  value={selectedModel}
                  models={availableModels}
                  disabled={savingModel || sending}
                  compact
                  onChange={(modelId) => void handleModelChange(modelId)}
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-border-strong disabled:text-paper"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Floating trigger button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close personal AI chat" : "Open personal AI chat"}
        title={open ? "Close chat" : `Chat with ${botName}`}
        className="fixed bottom-6 right-6 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-accent text-white shadow-md transition-colors hover:bg-accent-hover"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <MessageSquare className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
