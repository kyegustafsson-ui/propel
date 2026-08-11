-- v1.9.1 — XFA payout cycle tracking. Run once in Supabase SQL Editor.
-- Idempotent: safe to re-run.
--
-- payout_days:     minimum days between payouts for XFA accounts
-- payout_reset_at: date the current cycle started (set by the Reset button
--                  in Settings whenever a payout is taken)

alter table public.accounts add column if not exists payout_days integer;
alter table public.accounts add column if not exists payout_reset_at date;
