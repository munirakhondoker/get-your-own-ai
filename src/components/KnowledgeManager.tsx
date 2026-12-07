"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  FileText,
  Globe,
  Image as ImageIcon,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { KnowledgeItem, KnowledgeSourceType } from "@/types/database";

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

function sourceLabel(type: KnowledgeSourceType | undefined): string {
  switch (type) {
    case "pdf":
      return "PDF";
    case "image":
      return "Image";
    case "doc":
      return "Document";
    default:
      return "Text";
  }
}

export function KnowledgeManager({ initialItems }: KnowledgeManagerProps) {
  const [items, setItems] = useState<KnowledgeItem[]>(initialItems);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"text" | "upload">("text");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [sourceType, setSourceType] = useState<KnowledgeSourceType>("text");
  const [fileName, setFileName] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractNotice, setExtractNotice] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      item.content.toLowerCase().includes(needle) ||
      (item.file_name?.toLowerCase().includes(needle) ?? false)
    );
  });

  function openAddModal() {
    setEditingId(null);
    setModalTab("text");
    setTitle("");
    setContent("");
    setIsPublic(false);
    setSourceType("text");
    setFileName(null);
    setModalError(null);
    setExtractNotice(null);
    setModalOpen(true);
  }

  function openEditModal(item: KnowledgeItem) {
    setEditingId(item.id);
    setModalTab("text");
    setTitle(item.title);
    setContent(item.content);
    setIsPublic(Boolean(item.is_public));
    setSourceType(item.source_type ?? "text");
    setFileName(item.file_name ?? null);
    setModalError(null);
    setExtractNotice(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setTitle("");
    setContent("");
    setIsPublic(false);
    setSourceType("text");
    setFileName(null);
    setModalError(null);
    setExtractNotice(null);
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setModalError(null);
    setExtractNotice(null);
    setExtracting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/knowledge/extract", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as {
        suggestedTitle?: string;
        content?: string;
        sourceType?: KnowledgeSourceType;
        fileName?: string;
        truncated?: boolean;
        error?: string;
      };

      if (!response.ok || !data.content) {
        setModalError(data.error ?? "Could not extract text from this file.");
        return;
      }

      setTitle((prev) => prev.trim() || data.suggestedTitle || file.name);
      setContent(data.content);
      setSourceType(data.sourceType ?? "doc");
      setFileName(data.fileName ?? file.name);
      setExtractNotice(
        data.truncated
          ? `Extracted text from ${data.fileName ?? file.name} (trimmed to 20,000 characters). Review and click Save knowledge.`
          : `Extracted text from ${data.fileName ?? file.name}. Review or edit below, then click Save knowledge.`
      );
      setModalTab("text");
    } catch {
      setModalError("Network error while extracting file. Please try again.");
    } finally {
      setExtracting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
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

      const payload = editingId
        ? {
            title: trimmedTitle,
            content: trimmedContent,
            is_public: isPublic,
          }
        : {
            title: trimmedTitle,
            content: trimmedContent,
            is_public: isPublic,
            source_type: sourceType,
            file_name: fileName,
          };

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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

  async function handleToggleVisibility(item: KnowledgeItem) {
    setError(null);
    setStatusMessage(null);
    setTogglingId(item.id);
    const nextPublic = !item.is_public;

    try {
      const response = await fetch(`/api/knowledge/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_public: nextPublic }),
      });

      const data = (await response.json()) as {
        item?: KnowledgeItem;
        error?: string;
      };

      if (!response.ok || !data.item) {
        setError(data.error ?? "Could not update visibility.");
        return;
      }

      setItems((prev) =>
        prev.map((entry) => (entry.id === item.id ? data.item! : entry))
      );
      setStatusMessage(
        nextPublic
          ? `"${item.title}" is now public (visible to admins).`
          : `"${item.title}" is now private.`
      );
    } catch {
      setError("Network error while updating visibility.");
    } finally {
      setTogglingId(null);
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
            Add text notes, PDFs, images, or documents. Notes stay private by
            default unless you toggle them to public.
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
              Write a note or upload a PDF, image, or document. Your personal AI
              will use it immediately.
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
                const isItemPublic = Boolean(item.is_public);
                const itemSource = item.source_type ?? "text";

                return (
                  <li
                    key={item.id}
                    className="group rounded-xl border border-border bg-surface px-6 py-5 transition-colors hover:border-border-strong"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                        <h3 className="min-w-0 font-sans text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                          {item.title}
                        </h3>

                        <button
                          type="button"
                          onClick={() => void handleToggleVisibility(item)}
                          disabled={togglingId === item.id}
                          title={
                            isItemPublic
                              ? "Public: visible to admins. Click to make private."
                              : "Private: only visible to you. Click to make public."
                          }
                          className={`inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-60 ${
                            isItemPublic
                              ? "border-accent/30 bg-accent-soft text-accent hover:bg-accent/15"
                              : "border-border bg-paper text-ink-muted hover:border-border-strong hover:text-ink"
                          }`}
                        >
                          {isItemPublic ? (
                            <Globe className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Lock className="h-3 w-3" aria-hidden="true" />
                          )}
                          {togglingId === item.id
                            ? "Updating..."
                            : isItemPublic
                              ? "Public"
                              : "Private"}
                        </button>
                      </div>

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
                      {itemSource !== "text" && (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span className="inline-flex items-center gap-1 text-ink-muted">
                            {itemSource === "image" ? (
                              <ImageIcon
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <FileText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                            {sourceLabel(itemSource)}
                            {item.file_name ? ` (${item.file_name})` : ""}
                          </span>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {!query.trim() && items.length <= 2 && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-dashed border-border bg-paper/60 px-6 py-4 sm:flex-row sm:items-center">
                <p className="text-sm text-ink-muted">
                  Keep building your library with text notes, PDFs, images, or
                  documents.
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
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border-strong bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="knowledge-modal-title"
                  className="text-xl font-medium tracking-tight text-ink"
                >
                  {editingId ? "Edit knowledge note" : "Add knowledge"}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {editingId
                    ? "Update the title, content, or visibility of this note."
                    : "Write text directly or upload a PDF, image, or document."}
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

            {!editingId && (
              <div
                role="tablist"
                aria-label="Input method"
                className="mt-4 inline-flex rounded-lg border border-border bg-paper p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={modalTab === "text"}
                  onClick={() => setModalTab("text")}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    modalTab === "text"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Write text
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={modalTab === "upload"}
                  onClick={() => setModalTab("upload")}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    modalTab === "upload"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Upload file
                </button>
              </div>
            )}

            {modalError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
              >
                {modalError}
              </div>
            )}

            {extractNotice && (
              <div
                role="status"
                className="mt-4 rounded-lg border border-accent/25 bg-accent-soft px-3.5 py-2.5 text-xs text-accent"
              >
                {extractNotice}
              </div>
            )}

            {!editingId && modalTab === "upload" ? (
              <div className="mt-5 space-y-4">
                <label
                  htmlFor="knowledge-file-input"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-paper px-6 py-10 text-center transition-colors hover:border-accent hover:bg-surface-hover"
                >
                  <Upload
                    className="h-6 w-6 text-ink-muted"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-medium text-ink">
                    {extracting
                      ? "Extracting readable text..."
                      : "Click to select a file"}
                  </p>
                  <p className="mt-1 text-xs text-ink-subtle">
                    PDF, Images (PNG, JPG, WEBP), DOCX, TXT, MD, CSV, JSON (max
                    10 MB)
                  </p>
                  <input
                    ref={fileInputRef}
                    id="knowledge-file-input"
                    type="file"
                    disabled={extracting}
                    accept=".pdf,.docx,.txt,.md,.markdown,.csv,.json,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                    onChange={handleFileSelect}
                    className="sr-only"
                  />
                </label>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="inline-flex h-9 items-center rounded-lg border border-border-strong bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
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

                {/* Visibility toggle */}
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-paper px-3.5 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Visibility</p>
                    <p className="text-xs text-ink-muted">
                      {isPublic
                        ? "Public: visible in the admin public knowledge view."
                        : "Private: only visible to you and your personal AI."}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPublic}
                    onClick={() => setIsPublic((prev) => !prev)}
                    className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                      isPublic
                        ? "border-accent/30 bg-accent-soft text-accent"
                        : "border-border-strong bg-surface text-ink-muted"
                    }`}
                  >
                    {isPublic ? (
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isPublic ? "Public" : "Private"}
                  </button>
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
            )}
          </div>
        </div>
      )}
    </div>
  );
}
