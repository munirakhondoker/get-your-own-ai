"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { KnowledgeItem } from "@/types/database";

interface KnowledgeManagerProps {
  initialItems: KnowledgeItem[];
}

function formatUpdatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function KnowledgeManager({ initialItems }: KnowledgeManagerProps) {
  const [items, setItems] = useState<KnowledgeItem[]>(initialItems);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  const filteredItems = items.filter((item) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      item.title.toLowerCase().includes(needle) ||
      item.content.toLowerCase().includes(needle)
    );
  });

  function openAddModal() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setModalError(null);
    setModalOpen(true);
  }

  function openEditModal(item: KnowledgeItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setModalError(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setTitle("");
    setContent("");
    setModalError(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setModalError(null);
    setError(null);
    setStatusMessage(null);

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent) {
      setModalError("Both a title and knowledge text are required.");
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/knowledge/${editingId}`
        : "/api/knowledge";
      const method = editingId ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          content: trimmedContent,
        }),
      });

      const data = (await response.json()) as {
        item?: KnowledgeItem;
        error?: string;
      };

      if (!response.ok || !data.item) {
        setModalError(data.error ?? "Could not save your note.");
        return;
      }

      if (editingId) {
        setItems((prev) =>
          prev.map((item) => (item.id === editingId ? data.item! : item))
        );
        setStatusMessage("Knowledge note updated.");
      } else {
        setItems((prev) => [data.item!, ...prev]);
        setStatusMessage("Knowledge note saved.");
      }

      closeModal();
    } catch {
      setModalError("Network error while saving. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setStatusMessage(null);
    setDeletingId(id);

    try {
      const response = await fetch(`/api/knowledge/${id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Could not delete note.");
        return;
      }

      setItems((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      setStatusMessage("Knowledge note deleted.");
    } catch {
      setError("Network error while deleting. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-7">
      {/* Page header */}
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-[32px] font-medium leading-tight tracking-tight text-ink">
            Knowledge Library
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Private notes, facts, and instructions that your personal AI uses to
            answer your questions.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex h-9 shrink-0 self-start items-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add knowledge
        </button>
      </header>

      {/* Feedback banners */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded p-1 hover:bg-danger/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-accent/25 bg-accent-soft px-4 py-3 text-sm text-accent"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss notice"
            className="rounded p-1 hover:bg-accent/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Saved notes section */}
      <section aria-labelledby="saved-knowledge-heading" className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <h2
              id="saved-knowledge-heading"
              className="text-xl font-medium tracking-tight text-ink"
            >
              Saved notes
            </h2>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-muted px-2 text-xs font-medium text-ink-muted">
              {items.length}
            </span>
          </div>

          {items.length > 0 && (
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes..."
                aria-label="Search saved knowledge"
                className="h-9 w-full rounded-lg border border-border-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60"
              />
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-surface/70 px-6 py-12 text-center">
            <p className="font-editorial text-xl font-medium text-ink">
              Your library is empty
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Add a note about yourself, your studies, or your business. Your
              personal AI will use it immediately.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first note
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface px-6 py-8 text-center">
            <p className="text-sm font-medium text-ink">
              No notes match &ldquo;{query}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-2 text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-3">
              {filteredItems.map((item) => {
                const words = countWords(item.content);
                return (
                  <li
                    key={item.id}
                    className="group rounded-xl border border-border bg-surface px-6 py-5 transition-colors hover:border-border-strong"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="min-w-0 font-sans text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                        {item.title}
                      </h3>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1.5 pl-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              disabled={deletingId === item.id}
                              className="inline-flex h-8 items-center rounded-md bg-danger px-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                            >
                              {deletingId === item.id
                                ? "Deleting..."
                                : "Confirm"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex h-8 items-center rounded-md px-2 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="mt-2.5 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-ink/90">
                      {item.content}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/70 pt-3 text-xs text-ink-subtle">
                      <span>Updated {formatUpdatedAt(item.updated_at)}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>
                        {words} {words === 1 ? "word" : "words"}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Quiet add-more affordance for visual balance when library is small */}
            {!query.trim() && items.length <= 2 && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-dashed border-border bg-paper/60 px-6 py-4 sm:flex-row sm:items-center">
                <p className="text-sm text-ink-muted">
                  Keep building your library with personal details, project
                  notes, or policies.
                </p>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex h-8 shrink-0 self-start items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted sm:self-auto"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  New note
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Add / Edit Knowledge Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="knowledge-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-lg rounded-xl border border-border-strong bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="knowledge-modal-title"
                  className="text-xl font-medium tracking-tight text-ink"
                >
                  {editingId ? "Edit knowledge note" : "Add knowledge"}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Write or paste facts, instructions, personal details, or
                  business information.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
              >
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="note-title"
                  className="block text-sm font-medium text-ink"
                >
                  Title
                </label>
                <input
                  id="note-title"
                  type="text"
                  required
                  autoFocus
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., About me, Pricing, Study schedule"
                  className="mt-1.5 h-9 w-full rounded-lg border border-border-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-subtle"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="note-content"
                    className="block text-sm font-medium text-ink"
                  >
                    Information
                  </label>
                  <span className="text-xs text-ink-subtle">
                    {content.length.toLocaleString()} / 20,000
                  </span>
                </div>
                <textarea
                  id="note-content"
                  required
                  rows={8}
                  maxLength={20000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="My name is Munira. I am a CSE student. I am interested in software engineering, artificial intelligence, and web development."
                  className="mt-1.5 w-full resize-y rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-subtle"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="inline-flex h-9 items-center rounded-lg border border-border-strong bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Save knowledge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
