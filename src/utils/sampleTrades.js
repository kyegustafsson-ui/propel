/**
 * Sample trade generator - creates realistic example trades for the demo/empty state.
 * Pure and synchronous. Returns an array of trade objects matching the app schema.
 */
const PATTERNS = ['CISD', 'IFVG', 'FVG', 'ATH', 'EQH', 'EQL', 'Data High', 'Displacement'];
const GRADES = ['A', 'B', 'C', 'D'];
const EMOTIONS = ['Calm', 'Confident', 'Excited', 'Frustrated', 'Uncertain'];
const SYMBOLS = ['ES', 'NQ', 'GC', 'CL', 'YM'];

const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function makeSampleTrades(n = 10) {
  const trades = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - (n - i));
    const date = d.toISOString().slice(0, 10);

    const roll = Math.random();
    const result = roll < 0.58 ? 'WIN' : roll < 0.9 ? 'LOSS' : 'PENDING';
    const riskAmount = 100 + Math.floor(Math.random() * 5) * 50; // 100-300
    const riskReward = (1 + Math.random() * 2.2).toFixed(2);
    const direction = Math.random() < 0.6 ? 'LONG' : 'SHORT';
    const entry = 15000 + Math.random() * 5000;
    const dirSign = direction === 'LONG' ? 1 : -1;
    const fmtT = (mins) => `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
    const entryMin = (9 + Math.floor(Math.random() * 5)) * 60 + Math.floor(Math.random() * 60);
    const holdMin = (result === 'LOSS' ? 35 : 12) + Math.floor(Math.random() * 50);
    const exitMin = Math.min(entryMin + holdMin, 15 * 60 + 55);

    trades.push({
      id: `trade_seed_${Date.now()}_${i}_${Math.floor(Math.random() * 100000)}`,
      date,
      entryTime: fmtT(entryMin),
      exitTime: fmtT(exitMin),
      symbol: pick(SYMBOLS),
      patterns: [pick(PATTERNS)],
      direction,
      entryPrice: entry.toFixed(2),
      stopLoss: (entry - dirSign * (20 + Math.random() * 30)).toFixed(2),
      takeProfit: (entry + dirSign * (40 + Math.random() * 60)).toFixed(2),
      exitPrice: result === 'PENDING' ? '' : (entry + dirSign * (result === 'WIN' ? 1 : -1) * (10 + Math.random() * 40)).toFixed(2),
      result,
      grade: pick(GRADES),
      emotion: pick(EMOTIONS),
      riskReward,
      riskAmount: String(riskAmount),
      account: 'XFA #2',
      notes:
        result === 'WIN'
          ? 'Clean setup, followed the plan and let it run.'
          : result === 'LOSS'
          ? 'Entered a touch early and got stopped. Review entry timing.'
          : 'Trade still open at end of session.',
      imageUrl: null,
      imagePreview: null,
    });
  }
  return trades;
}

export default makeSampleTrades;
