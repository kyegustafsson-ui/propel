/**
 * Trade Utilities - Export, import, search, filter, edit operations
 */

export const TradeUtils = {
  /**
   * Export trades as CSV
   */
  exportAsCSV(trades) {
    if (trades.length === 0) {
      alert('No trades to export');
      return;
    }

    // CSV headers
    const headers = [
      'Date',
      'Time',
      'Patterns',
      'Direction',
      'Entry Price',
      'Stop Loss',
      'Take Profit',
      'Exit Price',
      'Result',
      'Grade',
      'Emotion',
      'Risk/Reward',
      'Account',
      'Notes'
    ];

    // CSV rows
    const rows = trades.map(trade => [
      trade.date,
      trade.entryTime,
      trade.patterns?.join('; ') || '',
      trade.direction,
      trade.entryPrice,
      trade.stopLoss,
      trade.takeProfit,
      trade.exitPrice || '',
      trade.result,
      trade.grade,
      trade.emotion,
      trade.riskReward,
      trade.account,
      `"${(trade.notes || '').replace(/"/g, '""')}"` // Escape quotes in notes
    ]);

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-journal-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  },

  /**
   * Export trades as JSON (full backup)
   */
  exportAsJSON(trades, stats, goals) {
    if (trades.length === 0) {
      alert('No data to export');
      return;
    }

    const backup = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      trades,
      stats,
      goals
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-journal-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  },

  /**
   * Import trades from JSON backup
   */
  importFromJSON(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          resolve(data);
        } catch (error) {
          reject(new Error('Invalid JSON file'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  },

  /**
   * Search trades by query (pattern, date, result, etc)
   */
  searchTrades(trades, query) {
    if (!query || query.trim() === '') return trades;

    const q = query.toLowerCase();
    return trades.filter(trade => {
      return (
        trade.date?.toLowerCase().includes(q) ||
        trade.entryPrice?.toString().includes(q) ||
        trade.result?.toLowerCase().includes(q) ||
        trade.grade?.toLowerCase().includes(q) ||
        trade.emotion?.toLowerCase().includes(q) ||
        trade.account?.toLowerCase().includes(q) ||
        trade.notes?.toLowerCase().includes(q) ||
        (trade.patterns && trade.patterns.some(p => p.toLowerCase().includes(q)))
      );
    });
  },

  /**
   * Filter trades by criteria
   */
  filterTrades(trades, filters) {
    let filtered = [...trades];

    if (filters.pattern && filters.pattern !== 'All') {
      filtered = filtered.filter(t => t.patterns && t.patterns.includes(filters.pattern));
    }

    if (filters.result && filters.result !== 'All') {
      filtered = filtered.filter(t => t.result === filters.result);
    }

    if (filters.direction && filters.direction !== 'All') {
      filtered = filtered.filter(t => t.direction === filters.direction);
    }

    if (filters.grade && filters.grade !== 'All') {
      filtered = filtered.filter(t => t.grade === filters.grade);
    }

    if (filters.startDate) {
      filtered = filtered.filter(t => t.date >= filters.startDate);
    }

    if (filters.endDate) {
      filtered = filtered.filter(t => t.date <= filters.endDate);
    }

    return filtered;
  },

  /**
   * Get trades by month
   */
  getTradesByMonth(trades) {
    const byMonth = {};

    trades.forEach(trade => {
      const date = new Date(trade.date);
      const monthKey = date.toISOString().slice(0, 7); // YYYY-MM

      if (!byMonth[monthKey]) {
        byMonth[monthKey] = [];
      }
      byMonth[monthKey].push(trade);
    });

    // Sort by month descending (newest first)
    return Object.entries(byMonth)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, trades]) => ({
        month,
        monthDisplay: new Date(month + '-01').toLocaleDateString('en-US', { year: 'numeric', month: 'long' }),
        trades,
        stats: TradeUtils.getMonthlyStats(trades)
      }));
  },

  /**
   * Calculate stats for a month/set of trades
   */
  getMonthlyStats(trades) {
    if (trades.length === 0) {
      return { totalTrades: 0, wins: 0, losses: 0, winRate: 0, avgRR: 0, profitFactor: 0 };
    }

    const wins = trades.filter(t => t.result === 'WIN').length;
    const losses = trades.filter(t => t.result === 'LOSS').length;
    const totalRR = trades.reduce((sum, t) => sum + (parseFloat(t.riskReward) || 0), 0);
    const avgRR = (totalRR / trades.length).toFixed(2);
    const profitFactor = losses === 0 ? (wins > 0 ? '∞' : '0.00') : (wins / losses).toFixed(2);

    return {
      totalTrades: trades.length,
      wins,
      losses,
      winRate: ((wins / trades.length) * 100).toFixed(1),
      avgRR,
      profitFactor
    };
  }
};

export default TradeUtils;
