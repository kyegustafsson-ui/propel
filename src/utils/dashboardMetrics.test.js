/**
 * Unit tests for the P&L engine and date bucketing.
 * Run: npm test -- --watchAll=false
 */
import { pnlOf, localDateKey, dailyPnl, equityCurve, streaks } from './dashboardMetrics';

describe('pnlOf', () => {
  test('long win uses actual prices, not R:R estimate', () => {
    // risk $100, stop distance 10, actual move +15 → 1.5R = $150
    const t = { result: 'WIN', direction: 'Long', riskAmount: '100', entryPrice: '100', exitPrice: '115', stopLoss: '90', riskReward: '3' };
    expect(pnlOf(t)).toBeCloseTo(150);
  });

  test('short win computes direction-aware', () => {
    // short: entry 100, stop 105 (risk distance 5), exit 90 → +2R = $200
    const t = { result: 'WIN', direction: 'Short', riskAmount: '100', entryPrice: '100', exitPrice: '90', stopLoss: '105' };
    expect(pnlOf(t)).toBeCloseTo(200);
  });

  test('loss with actual prices can beat -1R (stopped early)', () => {
    // stopped at breakeven-ish: exit 99, stop distance 10 → -0.1R = -$10
    const t = { result: 'LOSS', direction: 'Long', riskAmount: '100', entryPrice: '100', exitPrice: '99', stopLoss: '90' };
    expect(pnlOf(t)).toBeCloseTo(-10);
  });

  test('falls back to risk × R:R when prices missing', () => {
    expect(pnlOf({ result: 'WIN', riskAmount: '100', riskReward: '2' })).toBeCloseTo(200);
    expect(pnlOf({ result: 'LOSS', riskAmount: '100', riskReward: '2' })).toBeCloseTo(-100);
  });

  test('pending trades contribute zero', () => {
    expect(pnlOf({ result: 'PENDING', riskAmount: '100', entryPrice: '100', exitPrice: '110', stopLoss: '90' })).toBe(0);
  });

  test('entry === stop cannot divide by zero', () => {
    const t = { result: 'WIN', direction: 'Long', riskAmount: '100', entryPrice: '100', exitPrice: '110', stopLoss: '100', riskReward: '2' };
    expect(pnlOf(t)).toBeCloseTo(200); // falls back to estimate
  });
});

describe('localDateKey', () => {
  test('uses local time, not UTC', () => {
    // 23:30 local on Jan 1 must stay Jan 1 regardless of timezone
    const d = new Date(2026, 0, 1, 23, 30);
    expect(localDateKey(d)).toBe('2026-01-01');
  });

  test('pads month and day', () => {
    expect(localDateKey(new Date(2026, 2, 5))).toBe('2026-03-05');
  });
});

describe('dailyPnl', () => {
  test('buckets trades by their date string', () => {
    const key = localDateKey();
    const { cells } = dailyPnl([{ date: key, result: 'WIN', riskAmount: '50', riskReward: '2' }], 30);
    const today = cells.find((c) => c.date === key);
    expect(today.has).toBe(true);
    expect(today.pnl).toBeCloseTo(100);
  });
});

describe('equityCurve', () => {
  test('accumulates in date order', () => {
    const trades = [
      { date: '2026-01-02', result: 'LOSS', riskAmount: '100' },
      { date: '2026-01-01', result: 'WIN', riskAmount: '100', riskReward: '2' }
    ];
    const eq = equityCurve(trades);
    expect(eq.points.map((p) => p.y)).toEqual([0, 200, 100]);
    expect(eq.last).toBe(100);
  });
});

describe('streaks', () => {
  test('current streak reads from most recent decided trades', () => {
    const trades = [
      { date: '2026-01-01', result: 'LOSS' },
      { date: '2026-01-02', result: 'WIN' },
      { date: '2026-01-03', result: 'WIN' }
    ];
    const s = streaks(trades);
    expect(s.current).toBe(2);
    expect(s.currentType).toBe('WIN');
    expect(s.longestWin).toBe(2);
  });
});
