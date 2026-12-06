---
description: Project architecture, Next.js 16 conventions, and Supabase privacy/RLS guidelines for GET YOUR OWN AI.
---

# Architecture & Privacy Rules

## Directory Map
- `supabase/schema.sql` — Source of truth for database tables (`knowledge_items`, `chat_messages`, `bot_profiles`), triggers, and RLS policies.
- `src/proxy.ts` — Next.js 16 Proxy (replaces deprecated `middleware.ts`) that refreshes Supabase sessions and protects `/dashboard/*` routes.
- `src/lib/supabase/client.ts` — Browser client (`createBrowserClient`).
- `src/lib/supabase/server.ts` — Server Component / Route Handler client (`createServerClient` using `await cookies()`).
- `src/lib/gemini.ts` — Google Gemini SDK client (`@google/genai`) and grounded prompt builder.
- `src/app/api/*` — Authenticated Route Handlers (`knowledge`, `knowledge/[id]`, `chat`, `messages`, `profile`).
- `src/app/dashboard/*` — Protected personal workspace (Overview, Knowledge Library, Personal AI Chat).

## Next.js 16 Conventions
- Always use `src/proxy.ts` (`export async function proxy(...)`), never `middleware.ts`.
- In Server Components and Route Handlers, always `await cookies()` and `await params` (dynamic route params are Promises).
- Never import server-only modules (`next/headers`, `GEMINI_API_KEY`) in `"use client"` components.

## Privacy & Security Rules
- Every database table MUST have Row Level Security (RLS) enabled with policies scoped to `auth.uid() = user_id`.
- Every `/api/*` Route Handler MUST verify authentication via `supabase.auth.getUser()` (never trust client-supplied `user_id` or `getSession()` alone on the server).
- Never expose `GEMINI_API_KEY` to the browser; all Gemini calls happen strictly inside `/api/chat`.
- Gracefully handle missing environment variables in UI and API responses with clear setup messages rather than crashing during build or initial local run.
