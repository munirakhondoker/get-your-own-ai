import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { KnowledgeItem } from "@/types/database";

export default async function DashboardPage() {
  if (!getSupabaseEnv().isConfigured) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [knowledgeRes, messagesCountRes, profileRes] = await Promise.all([
    supabase
      .from("knowledge_items")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("chat_messages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("bot_profiles")
      .select("bot_name")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const { count: totalNotes } = await supabase
    .from("knowledge_items")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const recentNotes = (knowledgeRes.data ?? []) as KnowledgeItem[];
  const messageCount = messagesCountRes.count ?? 0;
  const botName = profileRes.data?.bot_name ?? "My Personal AI";
  const noteCount = totalNotes ?? recentNotes.length;

  return (
    <div className="space-y-10">
      <div className="border-b border-border pb-6">
        <h1 className="text-3xl font-medium tracking-tight text-ink">
          Personal dashboard
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Manage what {botName} knows and test it with your own questions.
        </p>
      </div>

      {/* Hairline summary strip */}
      <dl className="grid grid-cols-1 divide-y divide-border border-b border-border pb-8 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="py-3 sm:py-0 sm:pr-6">
          <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Saved notes
          </dt>
          <dd className="mt-1 font-editorial text-3xl text-ink">{noteCount}</dd>
        </div>
        <div className="py-3 sm:px-6 sm:py-0">
          <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Chat messages
          </dt>
          <dd className="mt-1 font-editorial text-3xl text-ink">
            {messageCount}
          </dd>
        </div>
        <div className="py-3 sm:pl-6 sm:py-0">
          <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Assistant name
          </dt>
          <dd className="mt-1 font-editorial text-2xl text-ink">{botName}</dd>
        </div>
      </dl>

      {/* Recent knowledge */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium text-ink">Recent knowledge</h2>
          <Link
            href="/dashboard/knowledge"
            className="text-sm font-medium text-accent hover:text-accent-hover"
          >
            Manage all
          </Link>
        </div>

        {recentNotes.length === 0 ? (
          <div className="mt-4 rounded-md border border-border bg-surface p-6">
            <p className="text-sm font-medium text-ink">
              Your knowledge library is empty.
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Add a short note about yourself, your studies, or your business.
              Your AI will immediately use it to answer questions.
            </p>
            <div className="mt-4">
              <Link
                href="/dashboard/knowledge"
                className="inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Write your first note
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-md border border-border bg-surface">
            {recentNotes.map((note) => (
              <li key={note.id} className="p-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-base font-medium text-ink">
                    {note.title}
                  </h3>
                  <span className="shrink-0 text-xs text-ink-muted">
                    Updated {new Date(note.updated_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">
                  {note.content}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
