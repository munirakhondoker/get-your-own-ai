import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/DashboardNav";
import { FloatingChatWidget } from "@/components/FloatingChatWidget";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { isUserAdmin } from "@/lib/auth/admin";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!getSupabaseEnv().isConfigured) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20">
        <h1 className="text-3xl font-medium text-ink">
          Finish connecting Supabase
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          The dashboard needs your Supabase project credentials before you can
          sign in or save knowledge. Copy{" "}
          <code className="font-mono text-xs text-ink">.env.local.example</code>{" "}
          to <code className="font-mono text-xs text-ink">.env.local</code>, add
          your keys, and run{" "}
          <code className="font-mono text-xs text-ink">supabase/schema.sql</code>{" "}
          in the Supabase SQL Editor.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const isAdmin = await isUserAdmin(supabase, user.email);

  return (
    <div className="flex min-h-screen flex-col bg-paper md:flex-row">
      <DashboardNav userEmail={user.email ?? "Signed in"} isAdmin={isAdmin} />
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 md:px-10 md:py-9 lg:px-12">
        <div className="max-w-5xl">{children}</div>
      </main>
      <FloatingChatWidget />
    </div>
  );
}
