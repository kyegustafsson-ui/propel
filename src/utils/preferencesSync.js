import { supabase } from '../supabaseClient';

/**
 * preferencesSync — dual-write + pull-on-login for the user-preferences-style
 * localStorage keys (tradingAccounts, accountDetails, customPatterns,
 * tradingRules). Components keep reading from localStorage synchronously;
 * every write is mirrored to Supabase in the background; every login pulls
 * the latest from Supabase back into localStorage so a second device sees
 * the same data.
 *
 * This is intentionally a shortcut around rewriting 30+ component call sites.
 * Tradeoff: localStorage is the cache, Supabase is the source of truth on
 * login. A simultaneous-edit on two devices is last-write-wins.
 */

// ---------- The four keys we sync ----------
const SYNCED_KEYS = ['tradingAccounts', 'accountDetails', 'customPatterns', 'tradingRules'];

const writeLocal = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota */ }
};

const readLocal = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};

// ---------- Cloud shape — single jsonb blob in `preferences.cloud_prefs` ----------
// Schema doesn't yet have this column, so we use the `font` text column as a
// short-circuit fallback when the column is missing. Long term: add a jsonb
// column. For now we use `accounts` + `patterns` + `rules` tables directly,
// which is cleaner anyway.

/** Push the tradingAccounts list (array of names) to public.accounts table. */
async function pushAccounts(names) {
  if (!Array.isArray(names)) return;
  // Get current cloud rows, then upsert in order + delete removed ones
  const { data: cloud } = await supabase.from('accounts').select('name');
  const cloudNames = new Set((cloud || []).map((r) => r.name));
  const local = new Set(names);

  // Upsert with position
  const rows = names.map((name, i) => ({ name, position: i }));
  if (rows.length) {
    await supabase.from('accounts').upsert(rows, { onConflict: 'user_id,name' });
  }

  // Delete cloud rows that are no longer in local
  const toDelete = [...cloudNames].filter((n) => !local.has(n));
  if (toDelete.length) {
    await supabase.from('accounts').delete().in('name', toDelete);
  }
}

/** Push accountDetails ({ accountName: { size, type, ... } }) to accounts table. */
async function pushAccountDetails(details) {
  if (!details || typeof details !== 'object') return;
  const rows = Object.entries(details).map(([name, d]) => ({
    name,
    type: d.type || 'LIVE',
    size: d.size === '' || d.size == null ? null : Number(d.size),
    max_drawdown: d.maxDrawdown === '' || d.maxDrawdown == null ? null : Number(d.maxDrawdown),
    profit_target: d.profitTarget === '' || d.profitTarget == null ? null : Number(d.profitTarget),
    consistency_rule: d.consistencyRule == null ? 80 : Number(d.consistencyRule),
    // v1.9.1: XFA payout cycle (needs supabase/migration-v1.9.1.sql)
    payout_days: d.payoutDays === '' || d.payoutDays == null ? null : Number(d.payoutDays),
    payout_reset_at: d.payoutResetAt || null
  }));
  if (rows.length) {
    await supabase.from('accounts').upsert(rows, { onConflict: 'user_id,name' });
  }
}

/** Push customPatterns to patterns table. */
async function pushPatterns(patterns) {
  if (!Array.isArray(patterns)) return;
  // Wipe + reinsert is simpler than diff; user-facing patterns list is small
  await supabase.from('patterns').delete().neq('name', '___never_matches___');
  if (patterns.length) {
    const rows = patterns.map((p) => ({
      client_id: p.id != null ? String(p.id) : null,
      name: p.name,
      description: p.description || '',
      date_added: p.dateAdded || new Date().toISOString().split('T')[0]
    }));
    await supabase.from('patterns').upsert(rows, { onConflict: 'user_id,name' });
  }
}

/** Push tradingRules to rules table. */
async function pushRules(rules) {
  if (!Array.isArray(rules)) return;
  await supabase.from('rules').delete().neq('name', '___never_matches___');
  if (rules.length) {
    const rows = rules.map((r) => ({
      client_id: r.id != null ? String(r.id) : null,
      name: r.name,
      description: r.description || ''
    }));
    await supabase.from('rules').insert(rows);
  }
}

const pushers = {
  tradingAccounts: pushAccounts,
  accountDetails: pushAccountDetails,
  customPatterns: pushPatterns,
  tradingRules: pushRules
};

// ---------- Public: dual-write a key ----------
let enabled = false;

/** Enable background sync after the user is authenticated. */
export function enablePreferencesSync() {
  if (enabled) return;
  enabled = true;
  installLocalStorageProxy();
}

function installLocalStorageProxy() {
  // Patch localStorage.setItem so every write to a synced key fires the
  // corresponding push. Non-synced keys go through unchanged.
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    original.call(this, key, value);
    if (!enabled || !SYNCED_KEYS.includes(key)) return;
    const push = pushers[key];
    if (!push) return;
    try {
      const parsed = JSON.parse(value);
      // Fire and forget — errors logged, not surfaced (we keep working locally)
      Promise.resolve(push(parsed)).catch((e) => {
        // eslint-disable-next-line no-console
        console.warn('[preferencesSync] push failed for', key, e.message || e);
      });
    } catch {
      /* malformed JSON — skip */
    }
  };
}

// ---------- Public: pull everything from cloud to localStorage on login ----------
/**
 * Hydrate localStorage from Supabase. Call once per session, right after
 * activateSupabaseAPI + before AppContent mounts. If cloud is empty, leaves
 * existing localStorage alone (lets the migration uploader handle that).
 */
export async function hydrateFromCloud() {
  try {
    // 1. Accounts (combines tradingAccounts list + accountDetails map)
    const { data: accountRows } = await supabase
      .from('accounts')
      .select('*')
      .order('position', { ascending: true });
    if (accountRows && accountRows.length > 0) {
      const names = accountRows.map((r) => r.name);
      const details = {};
      for (const r of accountRows) {
        details[r.name] = {
          size: r.size ?? '',
          maxDrawdown: r.max_drawdown ?? '',
          type: r.type || 'LIVE',
          profitTarget: r.profit_target ?? '',
          consistencyRule: r.consistency_rule ?? 80,
          payoutDays: r.payout_days ?? '',
          payoutResetAt: r.payout_reset_at ?? ''
        };
      }
      writeLocal('tradingAccounts', names);
      writeLocal('accountDetails', details);
    }

    // 2. Patterns
    const { data: patternRows } = await supabase
      .from('patterns')
      .select('id, client_id, name, description, date_added')
      .order('created_at', { ascending: true });
    if (patternRows && patternRows.length > 0) {
      const local = patternRows.map((p) => ({
        // Prefer the original client_id so existing trade.patterns refs still match
        id: p.client_id ? (isNaN(Number(p.client_id)) ? p.client_id : Number(p.client_id)) : p.id,
        name: p.name,
        description: p.description || '',
        dateAdded: p.date_added
      }));
      writeLocal('customPatterns', local);
    }

    // 3. Rules
    const { data: ruleRows } = await supabase
      .from('rules')
      .select('id, client_id, name, description')
      .order('created_at', { ascending: true });
    if (ruleRows && ruleRows.length > 0) {
      const local = ruleRows.map((r) => ({
        id: r.client_id ? (isNaN(Number(r.client_id)) ? r.client_id : Number(r.client_id)) : r.id,
        name: r.name,
        description: r.description || ''
      }));
      writeLocal('tradingRules', local);
    }
    return { ok: true };
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[preferencesSync] hydrate failed', e.message || e);
    return { ok: false, error: e.message };
  }
}

export default { enablePreferencesSync, hydrateFromCloud };
