/**
 * Generate sample trade data for testing
 * Run this in browser console: generateSampleTrades()
 */

export const generateSampleTrades = async () => {
  const patterns = ['CISD', 'IFVG', 'FVG', 'ATH', 'EQH', 'EQL', 'Data High', 'Displacement'];
  const grades = ['A', 'B', 'C', 'D'];
  const emotions = ['Calm', 'Excited', 'Frustrated', 'Confident', 'Uncertain'];
  const accounts = ['XFA #2', 'EVAL'];

  const trades = [];
  const baseDate = new Date();

  // Generate 25 trades across last 25 days
  for (let i = 25; i > 0; i--) {
    const tradeDate = new Date(baseDate);
    tradeDate.setDate(tradeDate.getDate() - i);
    const dateStr = tradeDate.toISOString().split('T')[0];

    let result, patterns_selected;

    // IFVG trades: Show decay (80% win rate old, 40% recent)
    if (i > 15 && i <= 25) {
      // Older IFVG trades: High win rate
      result = Math.random() < 0.8 ? 'WIN' : 'LOSS';
      patterns_selected = ['IFVG'];
    } else if (i > 5 && i <= 15) {
      // Recent IFVG trades: Low win rate (showing deterioration)
      result = Math.random() < 0.4 ? 'WIN' : 'LOSS';
      patterns_selected = ['IFVG'];
    }
    // FVG trades: Show critical decline (80% win old, 20% recent)
    else if (i > 20 && i <= 25) {
      result = Math.random() < 0.8 ? 'WIN' : 'LOSS';
      patterns_selected = ['FVG'];
    } else if (i > 10 && i <= 20) {
      result = Math.random() < 0.2 ? 'WIN' : 'LOSS';
      patterns_selected = ['FVG'];
    }
    // Other patterns: Random
    else {
      result = Math.random() < 0.55 ? 'WIN' : 'LOSS';
      patterns_selected = [patterns[Math.floor(Math.random() * patterns.length)]];
    }

    const trade = {
      id: `trade_${Date.now()}_${Math.random()}`,
      date: dateStr,
      entryTime: `${9 + Math.floor(Math.random() * 7)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
      patterns: patterns_selected,
      direction: Math.random() < 0.6 ? 'LONG' : 'SHORT',
      entryPrice: (18000 + Math.random() * 1000).toFixed(2),
      stopLoss: (17800 + Math.random() * 900).toFixed(2),
      takeProfit: (18200 + Math.random() * 1100).toFixed(2),
      exitPrice: result === 'WIN'
        ? (18100 + Math.random() * 1000).toFixed(2)
        : (17900 + Math.random() * 900).toFixed(2),
      result: result,
      grade: grades[Math.floor(Math.random() * grades.length)],
      emotion: emotions[Math.floor(Math.random() * emotions.length)],
      riskReward: (1 + Math.random() * 3).toFixed(2),
      account: accounts[Math.floor(Math.random() * accounts.length)],
      notes: result === 'WIN'
        ? 'Clean setup, good execution. Follow up rules.'
        : 'Entered too early, got stopped. Review entry timing.'
    };

    trades.push(trade);
  }

  // Log each trade
  let successCount = 0;
  for (const trade of trades) {
    try {
      const result = await window.tradingAPI.logTrade(trade);
      if (result.success) {
        successCount++;
      }
    } catch (error) {
      console.error('Failed to log trade:', error);
    }
  }

  console.log(`✅ Successfully added ${successCount} sample trades!`);
  console.log('Refresh the dashboard to see them in action.');
  console.log('\nKey patterns to look for:');
  console.log('- IFVG: 80% win rate (trades 15-25 ago) → 40% recent (DECLINING)');
  console.log('- FVG: 80% win rate (trades 20-25 ago) → 20% recent (CRITICAL)');
  console.log('\nCheck the Dashboard → Pattern Insights → Pattern Decay tab');
};

// Make it globally available
if (typeof window !== 'undefined') {
  window.generateSampleTrades = generateSampleTrades;
}
