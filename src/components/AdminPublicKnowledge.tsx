"use client";

import { useState } from "react";
import { FileText, Globe, Image as ImageIcon, Search, User } from "lucide-react";
import type { KnowledgeItem, KnowledgeSourceType } from "@/types/database";

interface AdminPublicKnowledgeProps {
  initialItems: KnowledgeItem[];
}

const SOURCE_FILTERS: { id: "all" | KnowledgeSourceType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "text", label: "Text" },
  { id: "pdf", label: "PDF" },
  { id: "image", label: "Image" },
  { id: "doc", label: "Document" },
];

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

export function AdminPublicKnowledge({
  initialItems,
}: AdminPublicKnowledgeProps) {
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | KnowledgeSourceType>(
    "all"
  );

  const uniqueUsers = new Set(
    initialItems.map((item) => item.owner_email || item.user_id)
  ).size;

  const filteredItems = initialItems.filter((item) => {
    const itemSource = item.source_type ?? "text";
    if (sourceFilter !== "all" && itemSource !== sourceFilter) {
      return false;
    }

    const needle = query.trim().toLowerCase();
    if (!needle) return true;

    return (
      item.title.toLowerCase().includes(needle) ||
      item.content.toLowerCase().includes(needle) ||
      (item.owner_email?.toLowerCase().includes(needle) ?? false) ||
      (item.file_name?.toLowerCase().includes(needle) ?? false)
    );
  });

  return (
    <div className="space-y-7">
      <header className="border-b border-border pb-6">
        <h1 className="text-[32px] font-medium leading-tight tracking-tight text-ink">
          Admin &middot; Public Knowledge
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Showing only knowledge items users have explicitly marked as public.
          Private notes remain hidden by Row Level Security.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-subtle">
          <span>
            <strong className="font-semibold text-ink">
              {initialItems.length}
            </strong>{" "}
            public {initialItems.length === 1 ? "note" : "notes"}
          </span>
          <span>
            <strong className="font-semibold text-ink">{uniqueUsers}</strong>{" "}
            {uniqueUsers === 1 ? "contributor" : "contributors"}
          </span>
        </div>
      </header>

      {/* Toolbar: filters + search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Filter by source type"
          className="inline-flex flex-wrap self-start rounded-lg border border-border bg-surface p-1"
        >
          {SOURCE_FILTERS.map((filter) => {
            const active = sourceFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSourceFilter(filter.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, text, or user..."
            aria-label="Search public knowledge"
            className="h-9 w-full rounded-lg border border-border-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60"
          />
        </div>
      </div>

      {initialItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong bg-surface/70 px-6 py-12 text-center">
          <p className="font-editorial text-xl font-medium text-ink">
            No public knowledge yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            When users toggle a note from Private to Public in their Knowledge
            Library, it will appear here.
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface px-6 py-8 text-center">
          <p className="text-sm font-medium text-ink">
            No public notes match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSourceFilter("all");
            }}
            className="mt-2 text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {filteredItems.map((item) => {
            const itemSource = item.source_type ?? "text";
            return (
              <li
                key={item.id}
                className="rounded-xl border border-border bg-surface px-6 py-5 transition-colors hover:border-border-strong"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                    <h2 className="font-sans text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                      {item.title}
                    </h2>
                    <span className="inline-flex h-6 items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2.5 text-[11px] font-medium text-accent">
                      <Globe className="h-3 w-3" aria-hidden="true" />
                      Public
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <User className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                    {item.owner_email || item.user_id}
                  </span>
                </div>

                <p className="mt-2.5 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-ink/90">
                  {item.content}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/70 pt-3 text-xs text-ink-subtle">
                  <span>Updated {formatUpdatedAt(item.updated_at)}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    {itemSource === "image" ? (
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {sourceLabel(itemSource)}
                    {item.file_name ? ` (${item.file_name})` : ""}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
