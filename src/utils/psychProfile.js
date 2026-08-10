/**
 * Psychology Profile - deterministic behavioral analysis of the trader.
 * Pure, offline, derived entirely from logged trades. Built for prop/futures
 * day traders: tilt, hold-time asymmetry, time-of-day edge, emotion, grade honesty.
 */

function toMin(t) {
  if (!t || typeof t !== 'string' || !t.includes(':')) return null;
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}
function decided(trades) {
  return (trades || []).filter((t) => ['WIN', 'LOSS'].includes(t.result));
}
function winRate(ts) {
  const d = decided(ts);
  if (!d.length) return null;
  return d.filter((t) => t.result === 'WIN').length / d.length;
}
function rOf(t) {
  // v1.9: prefer actual R-multiple from prices (direction-aware) over the
  // planned R:R — mirrors dashboardMetrics.pnlOf.
  if (t.result !== 'WIN' && t.result !== 'LOSS') return 0;
  const entry = parseFloat(t.entryPrice);
  const exit = parseFloat(t.exitPrice);
  const stop = parseFloat(t.stopLoss);
  if (Number.isFinite(entry) && Number.isFinite(exit) && Number.isFinite(stop) && entry !== stop) {
    const dir = String(t.direction || 'Long').toLowerCase() === 'short' ? -1 : 1;
    return (dir * (exit - entry)) / Math.abs(entry - stop);
  }
  if (t.result === 'WIN') return parseFloat(t.riskReward || 1);
  return -1;
}
function avg(a) {
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
}
function pctTxt(x) {
  return x == null ? '—' : Math.round(x * 100) + '%';
}

function buildSummary(r) {
  const out = [];
  const t = r.tilt;
  if (t.afterLossWR != null && t.afterWinWR != null && t.afterLossN >= 3 && t.afterWinN >= 3) {
    if (t.afterLossWR < t.afterWinWR - 0.12) {
      out.push({ severity: 'bad', text: `You tilt after losses. You win ${pctTxt(t.afterLossWR)} on the trade right after a loss vs ${pctTxt(t.afterWinWR)} after a win. Step away after a red trade.` });
    } else if (t.afterLossWR >= t.afterWinWR) {
      out.push({ severity: 'good', text: `You stay composed after losses (${pctTxt(t.afterLossWR)} win rate following a loss). That discipline is rare — guard it.` });
    }
  }
  if (r.sizing.afterLoss != null && r.sizing.afterWin != null && r.sizing.afterWin > 0 && r.sizing.afterLoss > r.sizing.afterWin * 1.2) {
    out.push({ severity: 'bad', text: `You size up after losses (avg $${Math.round(r.sizing.afterLoss)} vs $${Math.round(r.sizing.afterWin)} after wins). That's martingale — it's how funded accounts blow up.` });
  }
  const h = r.holdTime;
  if (h.win != null && h.loss != null && h.winN >= 3 && h.lossN >= 3) {
    if (h.loss > h.win * 1.4) {
      out.push({ severity: 'warn', text: `You hold losers longer than winners (${Math.round(h.loss)} min vs ${Math.round(h.win)} min). You're cutting winners early and hoping losers come back.` });
    } else if (h.win > h.loss * 1.4) {
      out.push({ severity: 'good', text: `You let winners run longer than losers (${Math.round(h.win)} vs ${Math.round(h.loss)} min) — the right asymmetry.` });
    }
  }
  const elig = r.byHour.filter((x) => x.n >= 2 && x.wr != null);
  if (elig.length >= 2) {
    const best = [...elig].sort((a, b) => b.wr - a.wr)[0];
    const worst = [...elig].sort((a, b) => a.wr - b.wr)[0];
    if (best.hour !== worst.hour && best.wr - worst.wr >= 0.2) {
      out.push({ severity: 'info', text: `Your edge is the ${best.hour}:00 hour (${pctTxt(best.wr)}). You give it back around ${worst.hour}:00 (${pctTxt(worst.wr)}). Trade your window, sit out the rest.` });
    }
  }
  const emo = r.byEmotion.filter((e) => e.n >= 3 && e.wr != null);
  if (emo.length >= 2) {
    const worst = emo[emo.length - 1];
    if (worst.wr <= 0.35) {
      out.push({ severity: 'warn', text: `Trades you tag "${worst.emotion}" win only ${pctTxt(worst.wr)}. When you feel that, the data says skip it.` });
    }
  }
  if (out.length === 0) {
    out.push({ severity: 'info', text: 'No strong behavioral pattern yet. Keep logging — your profile sharpens past ~20 trades.' });
  }
  return out.slice(0, 4);
}

export function psychProfile(trades) {
  const all = [...(trades || [])].sort((a, b) =>
    String((a.date || '') + (a.entryTime || '')).localeCompare(String((b.date || '') + (b.entryTime || '')))
  );
  const dec = decided(all);
  const r = {};

  let afterLoss = [], afterWin = [], sizeLoss = [], sizeWin = [];
  for (let i = 1; i < dec.length; i++) {
    const prev = dec[i - 1].result;
    const sz = parseFloat(dec[i].riskAmount || 0);
    if (prev === 'LOSS') { afterLoss.push(dec[i]); if (sz) sizeLoss.push(sz); }
    else if (prev === 'WIN') { afterWin.push(dec[i]); if (sz) sizeWin.push(sz); }
  }
  r.tilt = { afterLossWR: winRate(afterLoss), afterLossN: afterLoss.length, afterWinWR: winRate(afterWin), afterWinN: afterWin.length };
  r.sizing = { afterLoss: avg(sizeLoss), afterWin: avg(sizeWin) };

  let winHolds = [], lossHolds = [];
  dec.forEach((t) => {
    const a = toMin(t.entryTime), b = toMin(t.exitTime);
    if (a == null || b == null || b < a) return;
    (t.result === 'WIN' ? winHolds : lossHolds).push(b - a);
  });
  r.holdTime = { win: avg(winHolds), loss: avg(lossHolds), winN: winHolds.length, lossN: lossHolds.length };

  const byHour = {};
  dec.forEach((t) => { const m = toMin(t.entryTime); if (m == null) return; const hr = Math.floor(m / 60); (byHour[hr] = byHour[hr] || []).push(t); });
  r.byHour = Object.entries(byHour).map(([hr, ts]) => ({ hour: +hr, wr: winRate(ts), n: ts.length, netR: ts.reduce((s, t) => s + rOf(t), 0) })).sort((a, b) => a.hour - b.hour);

  const byEmo = {};
  dec.forEach((t) => { const e = (t.emotion || '').trim() || 'Untagged'; (byEmo[e] = byEmo[e] || []).push(t); });
  r.byEmotion = Object.entries(byEmo).map(([e, ts]) => ({ emotion: e, wr: winRate(ts), n: ts.length })).sort((a, b) => (b.wr || 0) - (a.wr || 0));

  const byGrade = {};
  dec.forEach((t) => { const g = (t.grade || '').toUpperCase(); if (!['A', 'B', 'C', 'D'].includes(g)) return; (byGrade[g] = byGrade[g] || []).push(t); });
  r.byGrade = ['A', 'B', 'C', 'D'].map((g) => (byGrade[g] ? { grade: g, wr: winRate(byGrade[g]), n: byGrade[g].length } : null)).filter(Boolean);

  const longs = dec.filter((t) => String(t.direction).toUpperCase() === 'LONG');
  const shorts = dec.filter((t) => String(t.direction).toUpperCase() === 'SHORT');
  r.direction = { longWR: winRate(longs), longN: longs.length, shortWR: winRate(shorts), shortN: shorts.length };

  r.sampleSize = dec.length;
  r.summary = buildSummary(r);
  return r;
}

export default psychProfile;
