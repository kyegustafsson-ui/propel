/**
 * Schema-mapping round-trip tests.
 * Would have caught the riskReward bug: a camelCase key leaking through
 * toSnakeTrade because TRADE_TO_CAMEL lacked its mapping entry.
 * Run: npm test -- --watchAll=false
 */
import { toSnakeTrade, toCamelTrade, TRADE_TO_CAMEL } from './supabaseAPI';

// Mirror of supabase/schema.sql + migration-v1.9.sql. If you add a column
// there, add it here — this list IS the contract the mapper must satisfy.
const SCHEMA_COLUMNS = new Set([
  'id', 'user_id', 'client_id', 'date', 'entry_time', 'exit_time', 'patterns',
  'direction', 'entry_price', 'exit_price', 'stop_loss', 'take_profit',
  'risk_amount', 'risk_type', 'result', 'emotion', 'grade', 'notes', 'account',
  'image_url', 'missed', 'violations', 'created_at', 'updated_at',
  'symbol', 'risk_reward'
]);

// Every field the trade logger form can produce (client-side shape)
const FULL_APP_TRADE = {
  id: 'trade_123', clientId: 'trade_123', date: '2026-08-10', symbol: 'MNQ',
  patterns: ['FVG'], direction: 'Short', entryPrice: '100', exitPrice: '99',
  entryTime: '09:30', exitTime: '10:00', stopLoss: '101', takeProfit: '97',
  result: 'WIN', emotion: 'Calm', grade: 'A', notes: 'n', account: 'Alpha 50k',
  imageUrl: null, imagePreview: 'data:image/jpeg;base64,x',
  riskAmount: '500', riskType: 'USD', riskReward: '1.5',
  missed: false, violations: []
};

describe('toSnakeTrade schema contract', () => {
  test('every produced key exists as a real column', () => {
    const row = toSnakeTrade({ ...FULL_APP_TRADE });
    const unknown = Object.keys(row).filter((k) => !SCHEMA_COLUMNS.has(k));
    // If this fails: either add the column to supabase (+ SCHEMA_COLUMNS),
    // or add the camelCase→snake_case entry to TRADE_TO_CAMEL,
    // or strip the client-only field inside toSnakeTrade.
    expect(unknown).toEqual([]);
  });

  test('no camelCase keys leak through', () => {
    const row = toSnakeTrade({ ...FULL_APP_TRADE });
    const camel = Object.keys(row).filter((k) => /[A-Z]/.test(k));
    expect(camel).toEqual([]);
  });

  test('client-only fields are stripped', () => {
    const row = toSnakeTrade({ ...FULL_APP_TRADE });
    expect(row).not.toHaveProperty('imagePreview');
  });

  test('numeric coercion: empty strings become null, numbers survive', () => {
    const row = toSnakeTrade({ ...FULL_APP_TRADE, exitPrice: '', riskReward: '1.5' });
    expect(row.exit_price).toBeNull();
    expect(row.risk_reward).toBe(1.5);
  });
});

describe('round trip', () => {
  test('snake -> camel -> snake preserves every mapped field', () => {
    const row = toSnakeTrade({ ...FULL_APP_TRADE });
    const back = toSnakeTrade({ ...toCamelTrade(row) });
    expect(back).toEqual(row);
  });

  test('every mapping entry is bidirectional and unique', () => {
    const camels = Object.values(TRADE_TO_CAMEL);
    expect(new Set(camels).size).toBe(camels.length);
    Object.keys(TRADE_TO_CAMEL).forEach((snake) => {
      expect(SCHEMA_COLUMNS.has(snake)).toBe(true);
    });
  });
});
