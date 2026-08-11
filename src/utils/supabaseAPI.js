import { supabase } from '../supabaseClient';

/**
 * SupabaseAPI — drop-in replacement for LocalStorageAPI that reads/writes
 * from the user's Supabase tables. Same method shapes, same return shapes,
 * so components don't need to change.
 *
 * Row Level Security on every table guarantees the queries only ever return
 * the signed-in user's data — we never pass user_id from the client because
 * `auth.uid()` does it automatically via the JWT.
 */

// ----------------------------------------------------------------------------
// Field name conversion — Supabase uses snake_case, components use camelCase
// ----------------------------------------------------------------------------
const TRADE_TO_CAMEL = {
  entry_price: 'entryPrice',
  exit_price: 'exitPrice',
  entry_time: 'entryTime',
  exit_time: 'exitTime',
  stop_loss: 'stopLoss',
  take_profit: 'takeProfit',
  risk_amount: 'riskAmount',
  risk_type: 'riskType',
  risk_reward: 'riskReward',
  image_url: 'imageUrl',
  client_id: 'clientId',
  created_at: 'createdAt',
  updated_at: 'updatedAt'
};
const TRADE_TO_SNAKE = Object.fromEntries(
  Object.entries(TRADE_TO_CAMEL).map(([k, v]) => [v, k])
);

const remapKeys = (obj, map) => {
  if (!obj || typeof obj !== 'object') return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    out[map[k] || k] = v;
  }
  return out;
};

const toCamelTrade = (row) => remapKeys(row, TRADE_TO_CAMEL);
const toSnakeTrade = (trade) => {
  const snake = remapKeys(trade, TRADE_TO_SNAKE);
  // Strip client-only fields that don't belong in the row
  delete snake.imagePreview;
  // Coerce empty strings to null for numeric columns (Postgres rejects '')
  ['entry_price', 'exit_price', 'stop_loss', 'take_profit', 'risk_amount', 'risk_reward'].forEach((k) => {
    if (snake[k] === '' || snake[k] === undefined) snake[k] = null;
    else if (snake[k] !== null) snake[k] = Number(snake[k]);
  });
  return snake;
};

/**
 * v1.9: `symbol` and `risk_reward` need supabase/migration-v1.9.sql to be run.
 * Until then, PostgREST rejects rows containing them ("Could not find the
 * ... column"). Rather than hard-failing the save, strip the new columns and
 * retry once — the trade still saves, just without the new fields.
 */
const NEW_COLUMNS = ['symbol', 'risk_reward', 'riskReward'];
const isMissingColumnError = (error) =>
  /column/i.test(error?.message || '') && NEW_COLUMNS.some((c) => (error?.message || '').includes(c));
const stripNewColumns = (row) => {
  const out = { ...row };
  NEW_COLUMNS.forEach((c) => delete out[c]);
  return out;
};

// ----------------------------------------------------------------------------
// API
// ----------------------------------------------------------------------------
export const SupabaseAPI = {
  // ---------- Trades ----------
  async getTrades() {
    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .order('date', { ascending: false })
      .order('entry_time', { ascending: false });
    if (error) {
      console.error('[supabaseAPI.getTrades]', error);
      return [];
    }
    return (data || []).map(toCamelTrade);
  },

  async logTrade(tradeData) {
    try {
      // Preserve original local id as client_id for dedup-on-migration
      const clientId = tradeData.id || `trade_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const row = toSnakeTrade({ ...tradeData, clientId });
      delete row.id; // let Postgres assign a uuid
      let { data, error } = await supabase
        .from('trades')
        .insert(row)
        .select('id')
        .single();
      if (error && isMissingColumnError(error)) {
        console.warn('[supabaseAPI.logTrade] new columns missing — run supabase/migration-v1.9.sql. Saving without them.');
        ({ data, error } = await supabase.from('trades').insert(stripNewColumns(row)).select('id').single());
      }
      if (error) throw error;
      return { success: true, tradeId: data.id };
    } catch (error) {
      console.error('[supabaseAPI.logTrade]', error);
      return { success: false, error: error.message };
    }
  },

  async updateTrade(tradeId, updates) {
    try {
      const row = toSnakeTrade({ ...updates });
      // Never overwrite identity/ownership columns
      delete row.id;
      delete row.client_id;
      delete row.user_id;
      delete row.created_at;
      let { error } = await supabase.from('trades').update(row).eq('id', tradeId);
      if (error && isMissingColumnError(error)) {
        console.warn('[supabaseAPI.updateTrade] new columns missing — run supabase/migration-v1.9.sql. Saving without them.');
        ({ error } = await supabase.from('trades').update(stripNewColumns(row)).eq('id', tradeId));
      }
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('[supabaseAPI.updateTrade]', error);
      return { success: false, error: error.message };
    }
  },

  async deleteTrade(tradeId) {
    try {
      const { error } = await supabase.from('trades').delete().eq('id', tradeId);
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('[supabaseAPI.deleteTrade]', error);
      return { success: false, error: error.message };
    }
  },

  // ---------- Patterns ----------
  async getPatterns() {
    const { data, error } = await supabase
      .from('patterns')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('[supabaseAPI.getPatterns]', error);
      return [];
    }
    // Map date_added → dateAdded for component compatibility
    return (data || []).map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description || '',
      dateAdded: p.date_added
    }));
  },

  async addPattern(name, description) {
    try {
      const { error } = await supabase
        .from('patterns')
        .insert({ name, description: description || '', date_added: new Date().toISOString().split('T')[0] });
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('[supabaseAPI.addPattern]', error);
      return { success: false, error: error.message };
    }
  },

  // ---------- Stats (computed client-side from trades) ----------
  async getAccountStats() {
    const trades = await this.getTrades();
    const real = trades.filter((t) => !t.missed);
    const wins = real.filter((t) => t.result === 'WIN').length;
    const losses = real.filter((t) => t.result === 'LOSS').length;
    const totalTrades = real.length;
    const winRate = totalTrades > 0 ? parseFloat(((wins / totalTrades) * 100).toFixed(1)) : 0;
    return { totalTrades, wins, losses, winRate };
  },

  // No-op — Supabase doesn't precompute stats; we recompute on demand
  async updateStats() {
    return { success: true };
  },

  // ---------- Weekly Goals (stored in goals table as jsonb) ----------
  async getWeeklyGoals(weekKey) {
    const { data, error } = await supabase
      .from('goals')
      .select('weekly')
      .maybeSingle();
    if (error) {
      console.error('[supabaseAPI.getWeeklyGoals]', error);
      return [];
    }
    const weekly = (data && data.weekly) || {};
    return weekly[weekKey] || [];
  },

  async addWeeklyGoal(goal) {
    try {
      const { data: row } = await supabase.from('goals').select('weekly').maybeSingle();
      const weekly = (row && row.weekly) || {};
      const key = goal.week;
      weekly[key] = [...(weekly[key] || []), goal];
      const { error } = await supabase
        .from('goals')
        .upsert({ user_id: (await supabase.auth.getUser()).data.user?.id, weekly });
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('[supabaseAPI.addWeeklyGoal]', error);
      return { success: false, error: error.message };
    }
  },

  async updateWeeklyGoal(id, updates) {
    try {
      const { data: row } = await supabase.from('goals').select('weekly').maybeSingle();
      const weekly = (row && row.weekly) || {};
      // Walk every week's array, patch matching id
      for (const wk of Object.keys(weekly)) {
        weekly[wk] = weekly[wk].map((g) => (g.id === id ? { ...g, ...updates } : g));
      }
      const { error } = await supabase
        .from('goals')
        .upsert({ user_id: (await supabase.auth.getUser()).data.user?.id, weekly });
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('[supabaseAPI.updateWeeklyGoal]', error);
      return { success: false, error: error.message };
    }
  },

  async deleteWeeklyGoal(id) {
    try {
      const { data: row } = await supabase.from('goals').select('weekly').maybeSingle();
      const weekly = (row && row.weekly) || {};
      for (const wk of Object.keys(weekly)) {
        weekly[wk] = weekly[wk].filter((g) => g.id !== id);
      }
      const { error } = await supabase
        .from('goals')
        .upsert({ user_id: (await supabase.auth.getUser()).data.user?.id, weekly });
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('[supabaseAPI.deleteWeeklyGoal]', error);
      return { success: false, error: error.message };
    }
  },

  // ---------- No-ops for parity with LocalStorageAPI ----------
  async syncToMemory(_tradeData) {
    return { success: true };
  }
};

/**
 * Activate Supabase as the data backend. Call this once after the user signs in.
 * Replaces window.tradingAPI so existing components transparently use cloud data.
 */
export function activateSupabaseAPI() {
  if (typeof window === 'undefined') return;
  window.tradingAPI = SupabaseAPI;
  // eslint-disable-next-line no-console
  console.log('[supabaseAPI] activated — window.tradingAPI now points to Supabase');
}

export default SupabaseAPI;

// v1.9: exported for schema-mapping tests only
export { toSnakeTrade, toCamelTrade, TRADE_TO_CAMEL };
