-- ============================================================================
-- Propel — Admin schema additions (v1.1 — admin role + global content)
-- ============================================================================
-- Run this ONCE in the Supabase SQL editor, AFTER schema.sql.
-- Adds:
--   - public.profiles    (one row per user — is_admin, is_locked flags)
--   - public.suggested_patterns  (globally-curated starter confluences)
--   - public.suggested_rules     (globally-curated starter rules)
--   - RLS policies so admins can read all user data
--   - Trigger to auto-create a profile row on signup
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PROFILES — one row per auth user, holds admin/lock metadata
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  email          text,
  is_admin       boolean default false,
  is_locked      boolean default false,
  locked_reason  text,
  locked_at      timestamptz,
  created_at     timestamptz default now()
);

alter table public.profiles enable row level security;

-- Anyone authenticated can read their own profile
create policy "profiles_select_own" on public.profiles for select
  using (auth.uid() = user_id);

-- Admins can read every profile
create policy "profiles_select_admin" on public.profiles for select
  using (exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid() and p.is_admin = true
  ));

-- Users can update their own profile (limited fields enforced at app level)
create policy "profiles_update_own" on public.profiles for update
  using (auth.uid() = user_id);

-- Admins can update any profile (used for promoting + locking)
create policy "profiles_update_admin" on public.profiles for update
  using (exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid() and p.is_admin = true
  ));

grant select, update on public.profiles to authenticated;

-- ----------------------------------------------------------------------------
-- Auto-create profile row on signup (trigger on auth.users insert)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email)
  values (new.id, new.email)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill existing users (in case any signed up before this migration ran)
insert into public.profiles (user_id, email)
  select id, email from auth.users
  on conflict (user_id) do nothing;

-- ----------------------------------------------------------------------------
-- SUGGESTED PATTERNS — admin-curated starter confluences
-- ----------------------------------------------------------------------------
create table if not exists public.suggested_patterns (
  id          bigserial primary key,
  name        text not null,
  description text,
  category    text,
  display_order integer default 0,
  created_by  uuid references auth.users(id),
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

alter table public.suggested_patterns enable row level security;

-- Everyone can read the suggestions list
create policy "suggested_patterns_select_all" on public.suggested_patterns
  for select using (true);

-- Only admins can add/edit/delete
create policy "suggested_patterns_admin_write" on public.suggested_patterns
  for all using (exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid() and p.is_admin = true
  ));

grant select on public.suggested_patterns to authenticated;
grant insert, update, delete on public.suggested_patterns to authenticated;

-- ----------------------------------------------------------------------------
-- ADMIN-WIDE RLS: let admins read every user's trades for support / oversight
-- ----------------------------------------------------------------------------
drop policy if exists "trades_select_admin" on public.trades;
create policy "trades_select_admin" on public.trades for select
  using (exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid() and p.is_admin = true
  ));

drop policy if exists "accounts_select_admin" on public.accounts;
create policy "accounts_select_admin" on public.accounts for select
  using (exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid() and p.is_admin = true
  ));

-- ============================================================================
-- After running: promote yourself to admin manually with:
--
--   UPDATE public.profiles SET is_admin = true WHERE email = 'YOUR@email.com';
--
-- Then reload the app. Admin tab appears in the sidebar.
-- ============================================================================
