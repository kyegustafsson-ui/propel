-- ============================================================================
-- Propel — Feedback schema (v1 — in-app bug reports + feedback)
-- ============================================================================
-- Run this ONCE in the Supabase SQL editor, AFTER schema.sql and admin-schema.sql.
-- Adds:
--   - public.is_admin(uuid)  SECURITY DEFINER helper (CLAUDE.md references this
--     but it wasn't actually defined anywhere — creating it now for the new
--     policies and so future policies can use it too)
--   - public.feedback        (bug reports / feedback / ideas submitted from the
--     app's Settings → Help panel)
--   - RLS: users can insert + read their own feedback; admins can read/update all
-- ============================================================================

-- ----------------------------------------------------------------------------
-- is_admin() — SECURITY DEFINER helper to avoid recursive policy references
-- ----------------------------------------------------------------------------
-- Bypasses RLS on public.profiles when checking admin status. Safe because it
-- only returns a boolean; no row data leaks out.
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where user_id = uid),
    false
  );
$$;

grant execute on function public.is_admin(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- FEEDBACK — bug reports, feature requests, general feedback from users
-- ----------------------------------------------------------------------------
create table if not exists public.feedback (
  id            bigserial primary key,
  user_id       uuid default auth.uid() references auth.users(id) on delete set null,
  email         text,
  type          text default 'bug',          -- 'bug' | 'feedback' | 'idea'
  title         text not null,
  body          text,
  app_version   text,
  platform      text,                        -- navigator.userAgent or similar
  status        text default 'open',         -- 'open' | 'triaged' | 'closed'
  admin_notes   text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create index if not exists feedback_status_created_idx
  on public.feedback(status, created_at desc);
create index if not exists feedback_user_idx
  on public.feedback(user_id);

alter table public.feedback enable row level security;

-- Users can insert their own feedback (auth.uid() default handles user_id)
drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own" on public.feedback for insert
  with check (auth.uid() = user_id);

-- Users can read their own feedback (so we can show "My submissions" later)
drop policy if exists "feedback_select_own" on public.feedback;
create policy "feedback_select_own" on public.feedback for select
  using (auth.uid() = user_id);

-- Admins can read every submission
drop policy if exists "feedback_select_admin" on public.feedback;
create policy "feedback_select_admin" on public.feedback for select
  using (public.is_admin(auth.uid()));

-- Admins can update status + admin_notes
drop policy if exists "feedback_update_admin" on public.feedback;
create policy "feedback_update_admin" on public.feedback for update
  using (public.is_admin(auth.uid()));

grant select, insert on public.feedback to authenticated;
grant update on public.feedback to authenticated;

-- bigserial creates public.feedback_id_seq. New sequences don't inherit the
-- default schema privileges Supabase set up at project init, so grant explicitly.
-- Without this, inserts fail with: permission denied for sequence feedback_id_seq
grant usage, select on sequence public.feedback_id_seq to authenticated;

-- ============================================================================
-- After running: submissions from the app land here. Query them with:
--
--   select id, type, title, email, app_version, created_at
--     from public.feedback
--     where status = 'open'
--     order by created_at desc;
--
-- Or add a Feedback sub-tab to the Admin panel later.
-- ============================================================================
