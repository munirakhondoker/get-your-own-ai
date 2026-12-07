"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Shield,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface DashboardNavProps {
  userEmail: string;
  isAdmin?: boolean;
}

const BASE_NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/dashboard/knowledge", label: "Knowledge", icon: BookOpen },
  { href: "/dashboard/chat", label: "Personal AI", icon: MessageSquare },
];

export function DashboardNav({ userEmail, isAdmin = false }: DashboardNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS,
        { href: "/dashboard/admin", label: "Admin", icon: Shield },
      ]
    : BASE_NAV_ITEMS;

  const userInitial = (userEmail.trim()[0] ?? "U").toUpperCase();

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 md:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-md bg-accent font-editorial text-sm font-medium text-white"
          >
            G
          </span>
          <span className="font-editorial text-base font-medium tracking-tight text-ink">
            GET YOUR OWN AI
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          className="rounded-lg border border-border bg-paper p-2 text-ink transition-colors hover:bg-surface-muted"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile collapsible menu */}
      {mobileOpen && (
        <div className="border-b border-border bg-surface px-4 py-3.5 md:hidden">
          <nav aria-label="Dashboard navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors ${
                    isActive
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3.5 flex items-center justify-between border-t border-border pt-3.5">
            <div className="flex min-w-0 items-center gap-2.5 pr-3">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-medium text-ink"
              >
                {userInitial}
              </span>
              <span className="truncate text-xs text-ink-muted">
                {userEmail}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-paper px-3 text-xs font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-muted disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      )}

      {/* Desktop left sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface md:sticky md:top-0 md:flex md:h-screen">
        {/* Brand lockup */}
        <div className="border-b border-border px-5 py-5">
          <Link
            href="/dashboard"
            className="group flex items-center gap-3 rounded-md focus-visible:outline-offset-4"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent font-editorial text-base font-medium text-white transition-colors group-hover:bg-accent-hover"
            >
              G
            </span>
            <div className="min-w-0">
              <p className="truncate font-editorial text-[15px] font-medium leading-tight tracking-tight text-ink">
                GET YOUR OWN AI
              </p>
              <p className="mt-0.5 truncate text-[11px] text-ink-subtle">
                Personal workspace
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
            Workspace
          </p>
          <nav
            aria-label="Dashboard navigation"
            className="mt-2 space-y-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors ${
                    isActive
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-accent"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-accent" : "text-ink-subtle"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Account footer */}
        <div className="border-t border-border p-3.5">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-medium text-ink"
            >
              {userInitial}
            </span>
            <div className="min-w-0 flex-1">
              <p
                title={userEmail}
                className="truncate text-xs font-medium text-ink"
              >
                {userEmail}
              </p>
              <p className="text-[11px] text-ink-subtle">Signed in</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-paper px-3 text-xs font-medium text-ink-muted transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-ink disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>
    </>
  );
}
