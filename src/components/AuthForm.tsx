"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "login" | "signup";
  isSupabaseConfigured: boolean;
}

export function AuthForm({ mode, isSupabaseConfigured }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSignup = mode === "signup";

  async function handleGoogleAuth() {
    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured) {
      setError(
        "Supabase is not configured yet. Copy .env.local.example to .env.local and add your Supabase project URL and anon key."
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        setGoogleLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start Google sign-in. Try again."
      );
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured) {
      setError(
        "Supabase is not configured yet. Copy .env.local.example to .env.local and add your Supabase project URL and anon key."
      );
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.push("/dashboard");
          router.refresh();
          return;
        }

        setNotice(
          "Account created. Check your email inbox for a confirmation link, then sign in."
        );
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-6 py-16">
      <div className="mb-8">
        <Link
          href="/"
          className="font-editorial text-lg font-medium tracking-tight text-ink"
        >
          GET YOUR OWN AI
        </Link>
        <h1 className="mt-6 text-3xl font-medium tracking-tight text-ink">
          {isSignup ? "Create your account" : "Sign in"}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {isSignup
            ? "Set up a private workspace for your notes and personal AI."
            : "Return to your saved knowledge and personal AI."}
        </p>
      </div>

      {!isSupabaseConfigured && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-border-strong bg-surface-muted p-4 text-sm text-ink"
        >
          <p className="font-medium">Supabase setup required</p>
          <p className="mt-1 text-ink-muted">
            Add <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and{" "}
            <code className="font-mono text-xs">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            to <code className="font-mono text-xs">.env.local</code>, then
            restart the dev server.
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mb-6 rounded-md border border-accent/30 bg-accent-soft p-3.5 text-sm text-accent"
        >
          {notice}
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface p-6">
        <button
          type="button"
          onClick={() => void handleGoogleAuth()}
          disabled={googleLoading || loading}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-border-strong bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
            />
          </svg>
          {googleLoading ? "Redirecting to Google..." : "Continue with Google"}
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-ink-subtle">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-ink"
            >
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 h-10 w-full rounded-lg border border-border-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-ink"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? "At least 6 characters" : "Your password"}
              className="mt-1.5 h-10 w-full rounded-lg border border-border-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="h-10 w-full rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? isSignup
                ? "Creating account..."
                : "Signing in..."
              : isSignup
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-ink-muted">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link
              href="/signup"
              className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              Create an account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
