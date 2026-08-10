/**
 * Dashboard metrics - pure, offline computations for the widget board.
 * No dependencies, no network. Everything derives from the trade list.
 */

export function pnlOf(t) {
  const risk = parseFloat(t.riskAmount || 0);
  const rr = parseFloat(t.riskReward || 1);
  if (t.result === 'WIN') return risk * rr;
  if (t.result === 'LOSS') return -risk;
  return 0;
}

export function equityCurve(trades) {
  const sorted = [...(trades || [])].sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );
  let cum = 0;
  const points = [{ x: 0, y: 0 }];
  sorted.forEach((t, i) => {
    cum += pnlOf(t);
    points.push({ x: i + 1, y: cum });
  });
  const ys = points.map((p) => p.y);
  return { points, min: Math.min(0, ...ys), max: Math.max(0, ...ys), last: cum };
}

export function dailyPnl(trades, days = 30) {
  const map = {};
  (trades || []).forEach((t) => {
    if (!t.date) return;
    map[t.date] = (map[t.date] || 0) + pnlOf(t);
  });
  const cells = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    cells.push({ date: key, pnl: map[key] || 0, has: key in map });
  }
  const maxAbs = Math.max(1, ...cells.map((c) => Math.abs(c.pnl)));
  return { cells, maxAbs };
}

export function rDistribution(trades) {
  const bins = [
    { label: '<-1R', count: 0, kind: 'loss' },
    { label: '-1..0', count: 0, kind: 'loss' },
    { label: '0..1', count: 0, kind: 'win' },
    { label: '1..2', count: 0, kind: 'win' },
    { label: '2..3', count: 0, kind: 'win' },
    { label: '3R+', count: 0, kind: 'win' },
  ];
  (trades || []).forEach((t) => {
    if (!['WIN', 'LOSS'].includes(t.result)) return;
    const r = t.result === 'WIN' ? parseFloat(t.riskReward || 1) : -1;
    let idx;
    if (r < -1) idx = 0;
    else if (r < 0) idx = 1;
    else if (r < 1) idx = 2;
    else if (r < 2) idx = 3;
    else if (r < 3) idx = 4;
    else idx = 5;
    bins[idx].count++;
  });
  const max = Math.max(1, ...bins.map((b) => b.count));
  return { bins, max };
}

export function streaks(trades) {
  const decided = [...(trades || [])]
    .filter((t) => ['WIN', 'LOSS'].includes(t.result))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  let longestWin = 0;
  let run = 0;
  let runType = null;
  decided.forEach((t) => {
    if (t.result === runType) run++;
    else {
      runType = t.result;
      run = 1;
    }
    if (t.result === 'WIN') longestWin = Math.max(longestWin, run);
  });

  let current = 0;
  let currentType = null;
  for (let i = decided.length - 1; i >= 0; i--) {
    if (currentType === null) {
      currentType = decided[i].result;
      current = 1;
    } else if (decided[i].result === currentType) {
      current++;
    } else break;
  }

  const last = decided.slice(-8).map((t) => t.result);
  return { current, currentType, longestWin, last };
}

const DashboardMetrics = { equityCurve, dailyPnl, rDistribution, streaks };
export default DashboardMetrics;
