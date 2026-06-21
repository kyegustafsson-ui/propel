/**
 * Pattern Analytics - Advanced pattern insights without AI
 * Handles: decay warnings, missed setups, combos, significance, variance
 */

export const PatternAnalytics = {
  /**
   * Detect pattern deterioration (comparing recent vs older performance)
   */
  detectPatternDecay(patternName, trades, recentWindow = 10, olderWindow = 10) {
    if (!patternName || trades.length < 5) return null;

    const patternTrades = trades
      .filter(t => t.patterns && t.patterns.includes(patternName))
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (patternTrades.length < 5) return null;

    const half = Math.ceil(patternTrades.length / 2);
    const recentTrades = patternTrades.slice(0, half);
    const olderTrades = patternTrades.slice(half);

    if (olderTrades.length === 0) return null;

    const recentWins = recentTrades.filter(t => t.result === 'WIN').length;
    const olderWins = olderTrades.filter(t => t.result === 'WIN').length;

    const recentRate = (recentWins / recentTrades.length) * 100;
    const olderRate = (olderWins / olderTrades.length) * 100;
    const decay = olderRate - recentRate;

    let status = 'HEALTHY';
    if (decay > 20) status = 'DECLINING';
    if (decay > 35) status = 'CRITICAL';

    return {
      pattern: patternName,
      recentRate: recentRate.toFixed(1),
      olderRate: olderRate.toFixed(1),
      decay: decay.toFixed(1),
      status,
      recentSample: recentTrades.length,
      olderSample: olderTrades.length
    };
  },

  /**
   * Find missed setup opportunities (pattern triggered but no trade logged)
   */
  getMissedSetups(trades, observedSetups = []) {
    // This would require external data source (real market data)
    // For now, we can track: "setups you logged but didn't trade"
    // Logic: if you have 10 IFVG patterns but only 7 were traded

    const PATTERN_LIST = [...new Set((trades || []).flatMap(t => t.patterns || []))];
    const patternStats = {};

    PATTERN_LIST.forEach(pattern => {
      patternStats[pattern] = {
        logged: 0,
        traded: 0,
        missed: 0,
        missRate: 0
      };
    });

    trades.forEach(trade => {
      if (trade.patterns && Array.isArray(trade.patterns)) {
        trade.patterns.forEach(pattern => {
          if (patternStats[pattern]) {
            patternStats[pattern].logged++;
            if (trade.result !== 'PENDING') {
              patternStats[pattern].traded++;
            }
          }
        });
      }
    });

    // Calculate miss rate (patterns identified but not traded)
    Object.keys(patternStats).forEach(pattern => {
      const stats = patternStats[pattern];
      if (stats.logged > 0) {
        stats.missed = stats.logged - stats.traded;
        stats.missRate = ((stats.missed / stats.logged) * 100).toFixed(1);
      }
    });

    return patternStats;
  },

  /**
   * Analyze pattern combinations (which patterns work better together)
   */
  analyzePatternCombos(trades) {
    const combos = {};

    trades.forEach(trade => {
      if (trade.patterns && Array.isArray(trade.patterns) && trade.patterns.length > 1) {
        // Create combo key (sorted to avoid duplicates)
        const comboKey = trade.patterns.sort().join(' + ');

        if (!combos[comboKey]) {
          combos[comboKey] = { wins: 0, total: 0, trades: [] };
        }

        combos[comboKey].total++;
        combos[comboKey].trades.push(trade);
        if (trade.result === 'WIN') combos[comboKey].wins++;
      }
    });

    // Convert to array and calculate win rates
    return Object.entries(combos)
      .map(([combo, data]) => ({
        combo,
        winRate: ((data.wins / data.total) * 100).toFixed(1),
        wins: data.wins,
        total: data.total,
        trades: data.trades
      }))
      .sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate));
  },

  /**
   * Check statistical significance (warn if sample size too small)
   */
  checkSignificance(patternName, trades, minSample = 30) {
    const patternTrades = trades.filter(t =>
      t.patterns && t.patterns.includes(patternName)
    );

    const total = patternTrades.length;
    const wins = patternTrades.filter(t => t.result === 'WIN').length;
    const winRate = total > 0 ? (wins / total) * 100 : 0;

    // Simple confidence interval calculation
    const se = total > 0 ? Math.sqrt((winRate / 100 * (1 - winRate / 100)) / total) * 100 : 0;
    const ci = 1.96 * se; // 95% confidence interval

    return {
      pattern: patternName,
      sampleSize: total,
      minRequired: minSample,
      isSufficient: total >= minSample,
      winRate: winRate.toFixed(1),
      confidenceMargin: ci.toFixed(1),
      status: total < minSample ? 'INSUFFICIENT' : total < minSample * 1.5 ? 'LIMITED' : 'ROBUST'
    };
  },

  /**
   * Contextual performance (by time, market condition, etc)
   */
  getContextualPerformance(trades) {
    const byTime = {
      morning: { wins: 0, total: 0 },
      afternoon: { wins: 0, total: 0 },
      evening: { wins: 0, total: 0 }
    };

    trades.forEach(trade => {
      const hour = new Date(trade.date).getHours();
      let timeBlock = 'afternoon';

      if (hour >= 6 && hour < 12) timeBlock = 'morning';
      if (hour >= 12 && hour < 17) timeBlock = 'afternoon';
      if (hour >= 17 || hour < 6) timeBlock = 'evening';

      byTime[timeBlock].total++;
      if (trade.result === 'WIN') byTime[timeBlock].wins++;
    });

    // Calculate win rates by time
    const contextStats = {};
    Object.keys(byTime).forEach(time => {
      const data = byTime[time];
      contextStats[time] = {
        winRate: data.total > 0 ? ((data.wins / data.total) * 100).toFixed(1) : 0,
        wins: data.wins,
        total: data.total
      };
    });

    return contextStats;
  },

  /**
   * Pattern variance analysis (avg win/loss, best/worst, skew)
   */
  getPatternVariance(patternName, trades) {
    const patternTrades = trades.filter(t =>
      t.patterns && t.patterns.includes(patternName)
    );

    if (patternTrades.length === 0) return null;

    // Assign profit values (simplified: assuming 1 unit per trade)
    const results = patternTrades.map(t => {
      if (t.result === 'WIN') return 1;
      if (t.result === 'LOSS') return -1;
      return 0;
    });

    const wins = results.filter(r => r > 0);
    const losses = results.filter(r => r < 0);

    const avgWin = wins.length > 0 ? (wins.reduce((a, b) => a + b) / wins.length).toFixed(2) : 0;
    const avgLoss = losses.length > 0 ? (losses.reduce((a, b) => a + b) / losses.length).toFixed(2) : 0;
    const bestTrade = Math.max(...results);
    const worstTrade = Math.min(...results);
    const profitFactor = losses.length === 0 ? 'N/A' : (Math.abs((wins.reduce((a, b) => a + b, 0)) / losses.reduce((a, b) => a + b, 0))).toFixed(2);

    return {
      pattern: patternName,
      totalTrades: patternTrades.length,
      wins: wins.length,
      losses: losses.length,
      winRate: ((wins.length / patternTrades.length) * 100).toFixed(1),
      avgWin,
      avgLoss,
      bestTrade,
      worstTrade,
      profitFactor,
      expectancy: ((avgWin * wins.length + avgLoss * losses.length) / patternTrades.length).toFixed(2)
    };
  }
};

export default PatternAnalytics;
