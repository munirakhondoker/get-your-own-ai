<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

# GET YOUR OWN AI — Agent Guide

**GET YOUR OWN AI** is a web application where users create an account, save their own private text-based knowledge, and chat with a personal AI chatbot that answers questions strictly from that saved knowledge.

## Tech Stack
- **Framework**: Next.js 16 (App Router, TypeScript, `src/` directory, `src/proxy.ts`)
- **Styling**: Tailwind CSS v4 (warm paper-and-ink editorial theme)
- **Auth & Database**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with PostgreSQL Row Level Security (RLS)
- **AI**: Google Gemini API (`@google/genai`, model `gemini-3.5-flash-lite`)
- **Deployment**: Vercel

## Commands
- `npm run dev` — Start local development server
- `npm run build` — Production build check
- `npm run lint` — ESLint check
- `npx tsc --noEmit` — TypeScript check

## Required Environment Variables (`.env.local`)
See `.env.local.example`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`

## Workspace Rules (`.agents/rules/`)
Always follow the modular rules in `.agents/rules/`:
- `.agents/rules/architecture.md` — App structure, Next.js 16 proxy/route conventions, and Supabase RLS privacy guarantees.
- `.agents/rules/anti-ai-slop-ui.md` — Mandatory visual, typographic, layout, and copywriting guidelines to avoid AI-generated UI clichés.
- `.agents/rules/gemini-grounding.md` — Strict no-hallucination rules for answering from user knowledge.
