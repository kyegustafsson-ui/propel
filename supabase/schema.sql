-- ============================================================================
-- Propel — initial database schema
-- Run this ONCE in the Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ============================================================================
--
-- Every table:
--   • has a user_id column linked to auth.users
--   • has Row Level Security (RLS) enabled
--   • has policies forcing auth.uid() = user_id for select/insert/update/delete
--
-- This means even if your client code has a bug, Postgres will refuse to
-- return another user's rows. RLS is enforced by the database, not the app.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- TRADES
-- ----------------------------------------------------------------------------
create table if not exists public.trades (
  id              bigserial primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  client_id       text,                          -- original localStorage id (for migration dedupe)
  date            date,
  entry_time      text,
  exit_time       text,
  patterns        text[] default '{}',
  direction       text,    -- validation done client-side; no DB CHECK to keep migrations flexible
  entry_price     numeric,
  exit_price      numeric,
  stop_loss       numeric,
  take_profit     numeric,
  risk_amount     numeric,
  risk_type       text default 'USD',
  result          text,    -- WIN | LOSS | BE | PENDING
  emotion         text,
  grade           text,    -- A | B | C | D
  notes           text,
  account         text,
  image_url       text,
  missed          boolean default false,
  violations      jsonb default '[]',
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create index if not exists trades_user_id_date_idx on public.trades(user_id, date desc);
create index if not exists trades_user_client_idx on public.trades(user_id, client_id);

-- Required for first-login migration upsert (ON CONFLICT user_id, client_id).
-- NULLs in client_id don't conflict so untagged rows are allowed.
alter table public.trades drop constraint if exists trades_user_client_id_unique;
alter table public.trades add constraint trades_user_client_id_unique unique (user_id, client_id);

alter table public.trades enable row level security;

create policy "trades_select_own" on public.trades for select  using  (auth.uid() = user_id);
create policy "trades_insert_own" on public.trades for insert  with check (auth.uid() = user_id);
create policy "trades_update_own" on public.trades for update  using  (auth.uid() = user_id);
create policy "trades_delete_own" on public.trades for delete  using  (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- ACCOUNTS (trading accounts: XFA #2, EVAL, Demo, etc.)
-- ----------------------------------------------------------------------------
create table if not exists public.accounts (
  id                  bigserial primary key,
  user_id             uuid not null references auth.users(id) on delete cascade,
  name                text not null,
  type                text default 'LIVE',           -- LIVE, XFA, EVAL
  size                numeric,
  max_drawdown        numeric,
  profit_target       numeric,
  consistency_rule    integer default 80,
  position            integer default 0,             -- ordering in dropdown
  created_at          timestamptz default now(),
  unique (user_id, name)
);

alter table public.accounts enable row level security;
create policy "accounts_select_own" on public.accounts for select  using  (auth.uid() = user_id);
create policy "accounts_insert_own" on public.accounts for insert  with check (auth.uid() = user_id);
create policy "accounts_update_own" on public.accounts for update  using  (auth.uid() = user_id);
create policy "accounts_delete_own" on public.accounts for delete  using  (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- PATTERNS (custom confluences)
-- ----------------------------------------------------------------------------
create table if not exists public.patterns (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  client_id   text,
  name        text not null,
  description text,
  date_added  date default current_date,
  created_at  timestamptz default now()
);

-- Required for preferencesSync + first-login migration upsert
alter table public.patterns drop constraint if exists patterns_user_name_unique;
alter table public.patterns add constraint patterns_user_name_unique unique (user_id, name);

alter table public.patterns enable row level security;
create policy "patterns_select_own" on public.patterns for select  using  (auth.uid() = user_id);
create policy "patterns_insert_own" on public.patterns for insert  with check (auth.uid() = user_id);
create policy "patterns_update_own" on public.patterns for update  using  (auth.uid() = user_id);
create policy "patterns_delete_own" on public.patterns for delete  using  (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- RULES (trading rules)
-- ----------------------------------------------------------------------------
create table if not exists public.rules (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  client_id   text,
  name        text not null,
  description text,
  created_at  timestamptz default now()
);

alter table public.rules enable row level security;
create policy "rules_select_own" on public.rules for select  using  (auth.uid() = user_id);
create policy "rules_insert_own" on public.rules for insert  with check (auth.uid() = user_id);
create policy "rules_update_own" on public.rules for update  using  (auth.uid() = user_id);
create policy "rules_delete_own" on public.rules for delete  using  (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- GOALS (daily/weekly goal tracking — single row per user, json blob)
-- ----------------------------------------------------------------------------
create table if not exists public.goals (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  daily             jsonb default '{}',     -- { accountStart, winsAchieved, drawdownUsed, ... }
  weekly            jsonb default '{}',
  updated_at        timestamptz default now()
);

alter table public.goals enable row level security;
create policy "goals_select_own" on public.goals for select  using  (auth.uid() = user_id);
create policy "goals_insert_own" on public.goals for insert  with check (auth.uid() = user_id);
create policy "goals_update_own" on public.goals for update  using  (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- PREFERENCES (UI prefs — theme mode, font, sidebar, active account)
-- ----------------------------------------------------------------------------
create table if not exists public.preferences (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  theme_mode      text default 'system',          -- 'day' | 'night' | 'system'
  font            text default 'inter',
  sidebar_width   integer default 260,
  active_account  text,
  updated_at      timestamptz default now()
);

alter table public.preferences enable row level security;
create policy "prefs_select_own" on public.preferences for select  using  (auth.uid() = user_id);
create policy "prefs_insert_own" on public.preferences for insert  with check (auth.uid() = user_id);
create policy "prefs_update_own" on public.preferences for update  using  (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- MIGRATION_FLAG (tracks whether a user's local data has been uploaded)
-- ----------------------------------------------------------------------------
create table if not exists public.migration_flag (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  migrated_at  timestamptz default now()
);

alter table public.migration_flag enable row level security;
create policy "migflag_select_own" on public.migration_flag for select  using  (auth.uid() = user_id);
create policy "migflag_insert_own" on public.migration_flag for insert  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- updated_at auto-update trigger (so we don't have to set it manually)
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trades_set_updated_at on public.trades;
create trigger trades_set_updated_at before update on public.trades
  for each row execute function public.set_updated_at();

drop trigger if exists goals_set_updated_at on public.goals;
create trigger goals_set_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

drop trigger if exists prefs_set_updated_at on public.preferences;
create trigger prefs_set_updated_at before update on public.preferences
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- DEFAULTS for user_id columns — auto-populate with auth.uid() on INSERT so
-- the JS code doesn't need to pass user_id on every row. Without this every
-- insert hits RLS rejection unless the app remembers to set user_id.
-- ----------------------------------------------------------------------------
alter table public.trades         alter column user_id set default auth.uid();
alter table public.accounts       alter column user_id set default auth.uid();
alter table public.patterns       alter column user_id set default auth.uid();
alter table public.rules          alter column user_id set default auth.uid();
alter table public.goals          alter column user_id set default auth.uid();
alter table public.preferences    alter column user_id set default auth.uid();
alter table public.migration_flag alter column user_id set default auth.uid();

-- ----------------------------------------------------------------------------
-- TABLE-LEVEL GRANTS — required in addition to RLS policies. Without these
-- the authenticated role gets "42501 permission denied for table" on any
-- query, even when RLS allows the row.
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.trades         to authenticated;
grant select, insert, update, delete on public.accounts       to authenticated;
grant select, insert, update, delete on public.patterns       to authenticated;
grant select, insert, update, delete on public.rules          to authenticated;
grant select, insert, update, delete on public.goals          to authenticated;
grant select, insert, update, delete on public.preferences    to authenticated;
grant select, insert, update, delete on public.migration_flag to authenticated;

-- bigserial primary keys use sequences which need their own grant for INSERT
grant usage, select on all sequences in schema public to authenticated;
