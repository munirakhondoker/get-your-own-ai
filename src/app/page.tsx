import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { LandingDemo } from "@/components/LandingDemo";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

export default async function HomePage() {
  let isAuthenticated = false;

  if (getSupabaseEnv().isConfigured) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      isAuthenticated = Boolean(user);
    } catch {
      isAuthenticated = false;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navbar isAuthenticated={isAuthenticated} />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-6 pb-14 pt-16 sm:pb-16 sm:pt-24">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-medium leading-[1.12] tracking-tight text-ink sm:text-5xl">
              An AI chatbot that knows what you teach it.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
              Save your own notes in a private library. Your personal AI answers
              only from what you save and tells you when something is missing.
            </p>

            <div className="mt-7">
              <Link
                href={isAuthenticated ? "/dashboard" : "/signup"}
                className="inline-flex h-10 items-center rounded-lg bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                {isAuthenticated ? "Open dashboard" : "Get started"}
              </Link>
            </div>
          </div>
        </section>

        {/* Interactive grounded example */}
        <LandingDemo />

        {/* Concise 3-step summary strip */}
        <section className="mx-auto max-w-5xl px-6 py-14 sm:py-16">
          <ol className="grid gap-8 border-t border-border pt-10 sm:grid-cols-3">
            <li>
              <p className="text-xs font-medium text-ink-subtle">01</p>
              <p className="mt-1.5 text-sm font-semibold text-ink">
                Save plain-text notes
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Write or paste personal details, study notes, or business info.
              </p>
            </li>
            <li>
              <p className="text-xs font-medium text-ink-subtle">02</p>
              <p className="mt-1.5 text-sm font-semibold text-ink">
                Ask your personal AI
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Get direct answers grounded strictly in your saved library.
              </p>
            </li>
            <li>
              <p className="text-xs font-medium text-ink-subtle">03</p>
              <p className="mt-1.5 text-sm font-semibold text-ink">
                Private to your account
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Your notes and chat history stay isolated to your login.
              </p>
            </li>
          </ol>
        </section>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 text-xs text-ink-subtle">
          <span className="font-editorial text-sm text-ink">
            GET YOUR OWN AI
          </span>
          <span>Private knowledge-grounded AI</span>
        </div>
      </footer>
    </div>
  );
}
