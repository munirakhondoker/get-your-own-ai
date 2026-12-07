-- GET YOUR OWN AI - Supabase Database Schema (v2)
-- Run this entire script in the Supabase SQL Editor for fresh projects.

create extension if not exists "pgcrypto";

-- 1. Knowledge items (private by default; users can toggle is_public)
create table if not exists public.knowledge_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),
  content text not null check (char_length(trim(content)) > 0 and char_length(content) <= 20000),
  is_public boolean not null default false,
  source_type text not null default 'text' check (source_type in ('text', 'pdf', 'image', 'doc')),
  file_name text,
  owner_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists knowledge_items_user_updated_idx
  on public.knowledge_items (user_id, updated_at desc);

create index if not exists knowledge_items_public_updated_idx
  on public.knowledge_items (is_public, updated_at desc)
  where is_public = true;

-- 2. Chat messages (persisted conversation history per user)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_user_created_idx
  on public.chat_messages (user_id, created_at asc);

-- 3. Bot profile (one personalized assistant configuration per user)
create table if not exists public.bot_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  bot_name text not null default 'My Personal AI' check (char_length(trim(bot_name)) > 0 and char_length(bot_name) <= 80),
  selected_model text not null default 'gemini-3.5-flash-lite',
  updated_at timestamptz not null default now()
);

-- 4. Admin users (can inspect users' public knowledge only)
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

-- Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists knowledge_items_set_updated_at on public.knowledge_items;
create trigger knowledge_items_set_updated_at
  before update on public.knowledge_items
  for each row
  execute function public.set_updated_at();

drop trigger if exists bot_profiles_set_updated_at on public.bot_profiles;
create trigger bot_profiles_set_updated_at
  before update on public.bot_profiles
  for each row
  execute function public.set_updated_at();

-- Grant table privileges to authenticated users (RLS still enforces isolation)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.knowledge_items to authenticated;
grant select, insert, delete on public.chat_messages to authenticated;
grant select, insert, update on public.bot_profiles to authenticated;
grant select on public.admin_users to authenticated;

-- Enable Row Level Security (RLS) on every table
alter table public.knowledge_items enable row level security;
alter table public.chat_messages enable row level security;
alter table public.bot_profiles enable row level security;
alter table public.admin_users enable row level security;

-- RLS Policies: knowledge_items
drop policy if exists "Users can view their own knowledge" on public.knowledge_items;
create policy "Users can view their own knowledge"
  on public.knowledge_items for select
  using (auth.uid() = user_id);

drop policy if exists "Admins can view public knowledge" on public.knowledge_items;
create policy "Admins can view public knowledge"
  on public.knowledge_items for select
  using (
    is_public = true
    and exists (
      select 1 from public.admin_users
      where lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Users can insert their own knowledge" on public.knowledge_items;
create policy "Users can insert their own knowledge"
  on public.knowledge_items for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own knowledge" on public.knowledge_items;
create policy "Users can update their own knowledge"
  on public.knowledge_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own knowledge" on public.knowledge_items;
create policy "Users can delete their own knowledge"
  on public.knowledge_items for delete
  using (auth.uid() = user_id);

-- RLS Policies: chat_messages
drop policy if exists "Users can view their own chat messages" on public.chat_messages;
create policy "Users can view their own chat messages"
  on public.chat_messages for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own chat messages" on public.chat_messages;
create policy "Users can insert their own chat messages"
  on public.chat_messages for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own chat messages" on public.chat_messages;
create policy "Users can delete their own chat messages"
  on public.chat_messages for delete
  using (auth.uid() = user_id);

-- RLS Policies: bot_profiles
drop policy if exists "Users can view their own bot profile" on public.bot_profiles;
create policy "Users can view their own bot profile"
  on public.bot_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own bot profile" on public.bot_profiles;
create policy "Users can insert their own bot profile"
  on public.bot_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own bot profile" on public.bot_profiles;
create policy "Users can update their own bot profile"
  on public.bot_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RLS Policies: admin_users
drop policy if exists "Users can check their own admin status" on public.admin_users;
create policy "Users can check their own admin status"
  on public.admin_users for select
  using (lower(email) = lower(auth.jwt() ->> 'email'));
