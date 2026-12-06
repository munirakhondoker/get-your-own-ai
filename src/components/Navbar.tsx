import Link from "next/link";

interface NavbarProps {
  isAuthenticated?: boolean;
}

export function Navbar({ isAuthenticated = false }: NavbarProps) {
  return (
    <header className="border-b border-border bg-paper">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="font-editorial text-lg font-medium tracking-tight text-ink"
        >
          GET YOUR OWN AI
        </Link>

        <nav className="flex items-center gap-6 text-sm">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="rounded-md bg-accent px-4 py-2 font-medium text-white transition-colors hover:bg-accent-hover"
            >
              Open dashboard
            </Link>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                href="/login"
                className="font-medium text-ink-muted transition-colors hover:text-ink"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-md bg-accent px-4 py-2 font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Create account
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
