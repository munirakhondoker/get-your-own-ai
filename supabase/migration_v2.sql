-- GET YOUR OWN AI (v2) - Incremental Migration
-- Run this script in your Supabase SQL Editor if you already ran schema.sql.
-- Safe to run multiple times (idempotent).

-- 1. Extend knowledge_items with visibility, source metadata, and owner_email
alter table public.knowledge_items
  add column if not exists is_public boolean not null default false,
  add column if not exists source_type text not null default 'text',
  add column if not exists file_name text,
  add column if not exists owner_email text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'knowledge_items_source_type_check'
  ) then
    alter table public.knowledge_items
      add constraint knowledge_items_source_type_check
      check (source_type in ('text', 'pdf', 'image', 'doc'));
  end if;
end $$;

create index if not exists knowledge_items_public_updated_idx
  on public.knowledge_items (is_public, updated_at desc)
  where is_public = true;

-- 2. Extend bot_profiles with selected_model
alter table public.bot_profiles
  add column if not exists selected_model text not null default 'gemini-3.5-flash-lite';

-- 3. Create admin_users table (emails listed here can view users' PUBLIC knowledge only)
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

grant select on public.admin_users to authenticated;
alter table public.admin_users enable row level security;

drop policy if exists "Users can check their own admin status" on public.admin_users;
create policy "Users can check their own admin status"
  on public.admin_users for select
  using (lower(email) = lower(auth.jwt() ->> 'email'));

-- 4. Allow admins to view ONLY public knowledge items (private items stay hidden)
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

-- 5. Add yourself as an admin by running (replace with your real email):
-- insert into public.admin_users (email) values ('your-email@example.com') on conflict do nothing;
