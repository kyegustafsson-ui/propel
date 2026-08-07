import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

/**
 * useFirstLoginMigration
 *
 * Runs once per user, the first time they appear authenticated.
 * Detects any pre-Supabase localStorage data (trades, patterns, rules) and
 * bulk-uploads it to their Supabase account. The `migration_flag` row marks
 * the user as migrated so we never re-upload, even across browser refreshes.
 *
 * Returns: { status: 'idle' | 'checking' | 'uploading' | 'done' | 'error',
 *            uploaded: { trades, patterns, rules }, error: string|null }
 *
 * Components can show a "Uploading your local data…" UI while status is
 * 'uploading', then proceed to render normally when 'done'.
 */

const STORAGE_KEYS = {
  TRADES: 'trading_app_trades',
  PATTERNS: 'customPatterns',
  RULES: 'tradingRules'
};

const readJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const toSnakeTrade = (t, userId) => ({
  user_id: userId,
  client_id: t.id || null,
  date: t.date || null,
  entry_time: t.entryTime || null,
  exit_time: t.exitTime || null,
  patterns: Array.isArray(t.patterns) ? t.patterns : [],
  direction: t.direction || null,
  entry_price: t.entryPrice !== '' && t.entryPrice != null ? Number(t.entryPrice) : null,
  exit_price: t.exitPrice !== '' && t.exitPrice != null ? Number(t.exitPrice) : null,
  stop_loss: t.stopLoss !== '' && t.stopLoss != null ? Number(t.stopLoss) : null,
  take_profit: t.takeProfit !== '' && t.takeProfit != null ? Number(t.takeProfit) : null,
  risk_amount: t.riskAmount !== '' && t.riskAmount != null ? Number(t.riskAmount) : null,
  risk_type: t.riskType || 'USD',
  result: t.result || 'PENDING',
  emotion: t.emotion || null,
  grade: t.grade || null,
  notes: t.notes || null,
  account: t.account || null,
  image_url: t.imageUrl || null,
  missed: !!t.missed,
  violations: Array.isArray(t.violations) ? t.violations : []
});

export function useFirstLoginMigration(user) {
  const [status, setStatus] = useState('idle');
  const [uploaded, setUploaded] = useState({ trades: 0, patterns: 0, rules: 0 });
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      setStatus('checking');
      try {
        // Already migrated? Bail out.
        const { data: flag } = await supabase
          .from('migration_flag')
          .select('user_id')
          .maybeSingle();
        if (flag) {
          if (!cancelled) setStatus('done');
          return;
        }

        // No flag yet — check if there's anything local to upload
        const localTrades = readJSON(STORAGE_KEYS.TRADES, []);
        const localPatterns = readJSON(STORAGE_KEYS.PATTERNS, []);
        const localRules = readJSON(STORAGE_KEYS.RULES, []);

        const nothingToDo =
          localTrades.length === 0 && localPatterns.length === 0 && localRules.length === 0;

        if (nothingToDo) {
          // Still mark as migrated so we don't re-check every login
          await supabase.from('migration_flag').insert({ user_id: user.id });
          if (!cancelled) setStatus('done');
          return;
        }

        setStatus('uploading');

        // Upload trades — chunked to stay under any payload limits
        let tradesUploaded = 0;
        if (localTrades.length > 0) {
          const rows = localTrades.map((t) => toSnakeTrade(t, user.id));
          const chunkSize = 100;
          for (let i = 0; i < rows.length; i += chunkSize) {
            const chunk = rows.slice(i, i + chunkSize);
            const { error: insErr } = await supabase
              .from('trades')
              .upsert(chunk, { onConflict: 'user_id,client_id', ignoreDuplicates: true });
            if (insErr) throw insErr;
            tradesUploaded += chunk.length;
          }
        }

        // Upload patterns
        let patternsUploaded = 0;
        if (localPatterns.length > 0) {
          const rows = localPatterns.map((p) => ({
            user_id: user.id,
            client_id: p.id ? String(p.id) : null,
            name: p.name,
            description: p.description || '',
            date_added: p.dateAdded || new Date().toISOString().split('T')[0]
          }));
          const { error: insErr } = await supabase
            .from('patterns')
            .upsert(rows, { onConflict: 'user_id,name', ignoreDuplicates: true });
          if (insErr) throw insErr;
          patternsUploaded = rows.length;
        }

        // Upload rules
        let rulesUploaded = 0;
        if (localRules.length > 0) {
          const rows = localRules.map((r) => ({
            user_id: user.id,
            client_id: r.id ? String(r.id) : null,
            name: r.name,
            description: r.description || ''
          }));
          const { error: insErr } = await supabase.from('rules').insert(rows);
          if (insErr) throw insErr;
          rulesUploaded = rows.length;
        }

        // Mark migrated so we don't re-upload
        await supabase.from('migration_flag').insert({ user_id: user.id });

        if (!cancelled) {
          setUploaded({ trades: tradesUploaded, patterns: patternsUploaded, rules: rulesUploaded });
          setStatus('done');
        }
      } catch (e) {
        console.error('[firstLoginMigration]', e);
        if (!cancelled) {
          setError(e.message || String(e));
          // Still let the app render — they can re-attempt later
          setStatus('done');
        }
      }
    })();

    return () => { cancelled = true; };
  }, [user]);

  return { status, uploaded, error };
}

export default useFirstLoginMigration;
