-- v1.9 migration — run once in Supabase SQL Editor.
-- Idempotent: safe to re-run.
--
-- Adds the two columns the app now syncs:
--   symbol       — instrument/pair the trade was on (new form field)
--   risk_reward  — R:R was previously client-only and silently stripped on
--                  sync, which corrupted P&L estimates across devices.
--
-- The app degrades gracefully until this runs (saves retry without these
-- columns), but run it promptly — trades saved before the migration won't
-- have symbol/risk_reward in the cloud.

alter table public.trades add column if not exists symbol text;
alter table public.trades add column if not exists risk_reward numeric;
