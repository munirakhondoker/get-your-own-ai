# GET YOUR OWN AI

A web application where users create an account, save their own private text-based knowledge, and chat with a personal AI chatbot that answers strictly from that saved knowledge.

## Features
- User registration and login powered by Supabase Auth
- Personal dashboard with overview, Knowledge Library, and Personal AI chat
- Add, edit, delete, and search private text-based knowledge notes
- One customizable personal AI chatbot per user powered by Google Gemini (`gemini-3.5-flash-lite`)
- Strict grounding: if the answer is not in the user's saved knowledge, the AI says so clearly instead of making up information
- Persisted conversation history with option to clear history
- Row Level Security (RLS) so each user's notes and messages remain private

## Tech Stack
- **Next.js 16** (App Router, TypeScript)
- **Supabase** (Authentication + PostgreSQL with RLS)
- **Google Gemini API** (`@google/genai`)
- **Tailwind CSS v4**
- **Vercel** (Deployment)

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard, paste the contents of `supabase/schema.sql`, and run it.
3. In **Project Settings -> API**, copy your **Project URL** and **anon public key**.
4. Optional: if you want instant signup without waiting for confirmation emails during local testing, disable **Confirm email** under **Authentication -> Providers -> Email**.

### 3. Get a Google Gemini API key
1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).

### 4. Create `.env.local`
Copy `.env.local.example` to `.env.local` and fill in your values:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
GEMINI_API_KEY=your-gemini-api-key
```

### 5. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `GEMINI_API_KEY` under **Project Settings -> Environment Variables**.
4. In Supabase **Authentication -> URL Configuration**, add your Vercel URL as the Site URL and add `https://<your-domain>/auth/callback` to Redirect URLs.
5. Deploy.
