-- ============================================================================
-- Drop suggested_rules (one-shot cleanup)
-- ============================================================================
-- The suggested_rules table + related UI have been removed from the app.
-- Run this ONCE in the Supabase SQL Editor to drop the now-orphaned table.
--
-- Safe to run: CASCADE removes any dependent policies/grants too.
-- ============================================================================

drop table if exists public.suggested_rules cascade;
