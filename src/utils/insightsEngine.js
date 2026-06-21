/**
 * Insights Engine - Deterministic, offline trade analysis.
 *
 * Pure statistics computed over the user's OWN logged trades. There is no model,
 * no API key, and no network call. Every function is synchronous and side-effect
 * free, so insights are instant, private, and can never hallucinate a bad call.
 *
 * It does NOT predict the market. It reviews your executed trades and surfaces
 * where your edge, risk, and discipline are working or slipping.
 */

const DECIDED = ['WIN', 'LOSS'];

function decidedTrades(trades) {
  return (trades || []).filter((t) => DECIDED.includes(t.result));
}

function winRate(trades) {
  const decided = decidedTrades(trades);
  if (decided.length === 0) return null;
  const wins = decided.filter((t) => t.result === 'WIN').length;
  return wins / decided.length;
}

function avgRR(trades) {
  const vals = (trades || [])
    .map((t) => parseFloat(t.riskReward))
    .filter((v) => !isNaN(v));
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function tradesWithPattern(trades, pattern) {
  return (trades || []).filter(
    (t) => Array.isArray(t.patterns) && t.patterns.includes(pattern)
  );
}

function patternFrequency(trades) {
  const freq = {};
  (trades || []).forEach((t) => {
    (t.patterns || []).forEach((p) => {
      freq[p] = (freq[p] || 0) + 1;
    });
  });
  return freq;
}

function sortByDate(trades) {
  return [...(trades || [])].sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );
}

function pct(rate) {
  return `${Math.round((rate || 0) * 100)}%`;
}

/**
 * Detect whether a single pattern's edge is healthy, softening, or broken by
 * comparing its recent half against its older half.
 * Returns null if there isn't enough decided history (< 5 trades).
 */
function analyzePatternHealth(patternName, trades, threshold = 0.6) {
  const decided = decidedTrades(tradesWithPattern(trades, patternName));
  if (!patternName || decided.length < 5) return null;

  const sorted = sortByDate(decided);
  const mid = Math.floor(sorted.length / 2);
  const olderSet = sorted.slice(0, mid);
  const recentSet = sorted.slice(mid);

  const recentWinRate = winRate(recentSet) ?? 0;
  const olderWinRate = winRate(olderSet) ?? recentWinRate;
  const drop = olderWinRate - recentWinRate;

  let status;
  let recommendation;
  if (recentWinRate >= threshold && drop <= 0.1) {
    status = 'HEALTHY';
    recommendation = `Holding up at ${pct(
      recentWinRate
    )} recently. Keep trading ${patternName} with your current rules.`;
  } else if (recentWinRate < 0.4 || drop >= 0.25) {
    status = 'CRITICAL';
    recommendation = `Win rate fell from ${pct(olderWinRate)} to ${pct(
      recentWinRate
    )}. Consider pausing ${patternName} and reviewing your recent losers for what changed.`;
  } else {
    status = 'DECLINING';
    recommendation = `Edge is softening (${pct(olderWinRate)} → ${pct(
      recentWinRate
    )}). Tighten entry criteria for ${patternName} or cut size until it recovers.`;
  }

  return {
    pattern: patternName,
    recentWinRate,
    olderWinRate,
    health: { status, recommendation },
    tradeSample: decided.length,
  };
}

/**
 * Generate prioritised, plain-English recommendations from aggregate performance.
 * Returns { recommendations: [{ title, action, impact }] }.
 */
function getRecommendations(stats, trades) {
  const all = trades || [];
  const decided = decidedTrades(all);
  const n = decided.length;
  const recs = [];

  if (n < 10) {
    recs.push({
      title: 'Keep logging to build reliable stats',
      action: `You have ${n} decided trade${
        n === 1 ? '' : 's'
      }. Insights sharpen a lot past 20-30 trades, so stay consistent with logging.`,
      impact: 'Low',
    });
  }

  const wr = winRate(decided);
  const rr = avgRR(all);

  if (wr !== null && rr !== null) {
    const expectancy = wr * rr - (1 - wr) * 1;
    if (expectancy < 0) {
      recs.push({
        title: 'Your current edge is negative',
        action: `At a ${pct(wr)} win rate and ${rr.toFixed(
          2
        )}:1 average R:R, your winners aren't covering your losers (~${expectancy.toFixed(
          2
        )}R per trade). Either be more selective to lift win rate, or hold for higher R:R targets.`,
        impact: 'High',
      });
    }
  }

  if (rr !== null && rr < 1.5) {
    recs.push({
      title: 'Push for better risk:reward',
      action: `Your average R:R is ${rr.toFixed(
        2
      )}:1. Small winners get wiped out by a single loss. Skip setups that don't offer at least 2:1.`,
      impact: rr < 1 ? 'High' : 'Medium',
    });
  }

  if (wr !== null && wr < 0.4 && n >= 10) {
    recs.push({
      title: 'Win rate is running low',
      action: `You're winning ${pct(
        wr
      )} of decided trades. Review your losing trades graded C or below — you may be forcing low-quality setups.`,
      impact: 'High',
    });
  }

  const graded = all.filter((t) => ['A', 'B', 'C', 'D'].includes((t.grade || '').toUpperCase()));
  if (graded.length >= 8) {
    const low = graded.filter((t) => ['C', 'D'].includes(t.grade.toUpperCase()));
    if (low.length / graded.length > 0.4) {
      const highGrade = decidedTrades(
        graded.filter((t) => ['A', 'B'].includes(t.grade.toUpperCase()))
      );
      const lowGrade = decidedTrades(low);
      const hgWr = winRate(highGrade);
      const lgWr = winRate(lowGrade);
      let action = `${Math.round(
        (low.length / graded.length) * 100
      )}% of your trades are graded C or below. The edge usually lives in your A/B setups.`;
      if (hgWr !== null && lgWr !== null) {
        action += ` Your A/B trades win ${pct(hgWr)} vs ${pct(
          lgWr
        )} for C/D — cut the low-grade trades.`;
      }
      recs.push({ title: 'Trade fewer low-grade setups', action, impact: 'Medium' });
    }
  }

  const freq = patternFrequency(all);
  const overall = wr;
  let best = null;
  let worst = null;
  Object.keys(freq).forEach((p) => {
    const pDecided = decidedTrades(tradesWithPattern(all, p));
    if (pDecided.length >= 5) {
      const pWr = winRate(pDecided);
      if (best === null || pWr > best.wr) best = { p, wr: pWr, k: pDecided.length };
      if (worst === null || pWr < worst.wr) worst = { p, wr: pWr, k: pDecided.length };
    }
  });

  if (best && best.wr >= 0.55) {
    recs.push({
      title: `${best.p} is your strongest edge`,
      action: `${best.p} wins ${pct(best.wr)} over ${best.k} trades${
        overall !== null ? `, above your ${pct(overall)} overall` : ''
      }. Lean into it and protect the size you give it.`,
      impact: 'Medium',
    });
  }

  if (worst && worst.wr < 0.4 && (!best || worst.p !== best.p)) {
    recs.push({
      title: `${worst.p} is underperforming`,
      action: `${worst.p} is winning just ${pct(worst.wr)} over ${worst.k} trades. Consider dropping it or demo-trading it until it proves out.`,
      impact: 'Medium',
    });
  }

  const byEmotion = {};
  decided.forEach((t) => {
    const e = (t.emotion || '').trim();
    if (!e) return;
    if (!byEmotion[e]) byEmotion[e] = [];
    byEmotion[e].push(t);
  });
  Object.entries(byEmotion).forEach(([emotion, set]) => {
    if (set.length >= 3 && overall !== null) {
      const eWr = winRate(set);
      if (eWr !== null && eWr < overall - 0.2) {
        recs.push({
          title: `"${emotion}" trades cost you`,
          action: `Trades you tagged "${emotion}" win only ${pct(
            eWr
          )} (vs ${pct(overall)} overall). When you feel that way, skip the trade.`,
          impact: 'High',
        });
      }
    }
  });

  const perDay = {};
  all.forEach((t) => {
    if (!t.date) return;
    perDay[t.date] = (perDay[t.date] || 0) + 1;
  });
  const maxPerDay = Object.values(perDay).reduce((m, c) => Math.max(m, c), 0);
  if (maxPerDay >= 5) {
    recs.push({
      title: 'Watch for overtrading',
      action: `You logged up to ${maxPerDay} trades in a single day. Set a daily cap — overtrading usually follows a loss and compounds it.`,
      impact: 'Medium',
    });
  }

  const priority = { High: 0, Medium: 1, Low: 2 };
  recs.sort((a, b) => priority[a.impact] - priority[b.impact]);

  if (recs.length === 0) {
    recs.push({
      title: 'Your system looks healthy',
      action: 'No red flags in your current stats. Keep executing your plan and logging every trade.',
      impact: 'Low',
    });
  }

  return { recommendations: recs.slice(0, 5) };
}

/**
 * Score a single trade as you log it, based on the historical performance of its
 * tagged pattern(s) plus its risk:reward and grade.
 * Returns { error, insights: { patternConfidence, edgeAssessment, improvementTip, riskAssessment } }.
 */
function analyzeTrade(tradeData, allTrades = []) {
  const rr = parseFloat(tradeData.riskReward);
  const patterns = Array.isArray(tradeData.patterns) ? tradeData.patterns : [];

  let hist = [];
  const seen = new Set();
  patterns.forEach((p) => {
    decidedTrades(tradesWithPattern(allTrades, p)).forEach((t) => {
      const key = t.id || JSON.stringify(t);
      if (!seen.has(key)) {
        seen.add(key);
        hist.push(t);
      }
    });
  });

  const histWR = winRate(hist);
  const sample = hist.length;

  let patternConfidence;
  if (histWR !== null && sample >= 3) {
    const reliability = Math.min(sample / 10, 1);
    patternConfidence = Math.round(histWR * 100 * reliability + 50 * (1 - reliability));
  } else {
    const gradeScore = { A: 80, B: 65, C: 50, D: 35 };
    patternConfidence = gradeScore[(tradeData.grade || '').toUpperCase()] ?? 50;
  }
  patternConfidence = Math.max(0, Math.min(100, patternConfidence));

  let riskAssessment;
  if (!isNaN(rr)) {
    if (rr >= 2) riskAssessment = 'OPTIMAL';
    else if (rr >= 1) riskAssessment = 'ACCEPTABLE';
    else riskAssessment = 'EXCESSIVE';
  }

  const rrOk = !isNaN(rr) ? rr : 1;
  let edgeAssessment;
  if (patternConfidence >= 65 && rrOk >= 2) edgeAssessment = 'HIGH';
  else if (patternConfidence >= 50 && rrOk >= 1) edgeAssessment = 'MEDIUM';
  else edgeAssessment = 'LOW';

  const label = patterns.join('/');
  let improvementTip;
  if (patterns.length === 0) {
    improvementTip =
      'No pattern tagged. Tag the setup so the app can track its edge over time.';
  } else if (!isNaN(rr) && rr < 1.5) {
    improvementTip = `Risk:reward is ${rr.toFixed(
      2
    )}:1. Look for a tighter entry or a further target to reach at least 2:1.`;
  } else if (sample < 3) {
    improvementTip = `Only ${sample} past ${label} trade${
      sample === 1 ? '' : 's'
    } on record. Keep logging to build a reliable read on this setup.`;
  } else if (histWR !== null && histWR < 0.45) {
    improvementTip = `${label} has won just ${pct(
      histWR
    )} historically (${sample} trades). Make sure this one meets your A-grade criteria.`;
  } else {
    improvementTip = `${label} has a solid ${pct(
      histWR
    )} record (${sample} trades). Execute your plan and manage the risk.`;
  }

  return {
    error: null,
    insights: { patternConfidence, edgeAssessment, improvementTip, riskAssessment },
  };
}

export const InsightsEngine = {
  getRecommendations,
  analyzePatternHealth,
  analyzeTrade,
  patternFrequency,
  winRate,
  avgRR,
};

export default InsightsEngine;
