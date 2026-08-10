/**
 * Local Storage API - Fallback when backend is not available
 * All trades, patterns, and stats are stored in localStorage
 */

const STORAGE_KEYS = {
  TRADES: 'trading_app_trades',
  PATTERNS: 'trading_app_patterns',
  STATS: 'trading_app_stats',
  GOALS: 'trading_app_goals'
};

export const LocalStorageAPI = {
  /**
   * Get all trades
   */
  getTrades() {
    try {
      const trades = localStorage.getItem(STORAGE_KEYS.TRADES);
      return trades ? JSON.parse(trades) : [];
    } catch (error) {
      console.error('Failed to get trades:', error);
      return [];
    }
  },

  /**
   * Log a new trade
   */
  logTrade(tradeData) {
    try {
      const trades = this.getTrades();
      const newTrade = {
        ...tradeData,
        id: `trade_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };
      trades.push(newTrade);
      localStorage.setItem(STORAGE_KEYS.TRADES, JSON.stringify(trades));

      // Update stats
      this.updateStats();

      return { success: true, tradeId: newTrade.id };
    } catch (error) {
      console.error('Failed to log trade:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Update an existing trade (v1.9)
   */
  updateTrade(tradeId, updates) {
    try {
      const trades = this.getTrades();
      const idx = trades.findIndex(t => t.id === tradeId);
      if (idx === -1) return { success: false, error: 'Trade not found' };
      const clean = { ...updates };
      delete clean.id; // never change identity
      trades[idx] = { ...trades[idx], ...clean };
      localStorage.setItem(STORAGE_KEYS.TRADES, JSON.stringify(trades));
      this.updateStats();
      return { success: true };
    } catch (error) {
      console.error('Failed to update trade:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Delete a trade
   */
  deleteTrade(tradeId) {
    try {
      let trades = this.getTrades();
      trades = trades.filter(t => t.id !== tradeId);
      localStorage.setItem(STORAGE_KEYS.TRADES, JSON.stringify(trades));
      this.updateStats();
      return { success: true };
    } catch (error) {
      console.error('Failed to delete trade:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Get patterns (custom only - users define their own)
   */
  getPatterns() {
    try {
      const customPatterns = localStorage.getItem(STORAGE_KEYS.PATTERNS);
      const custom = customPatterns ? JSON.parse(customPatterns) : [];
      return custom;
    } catch (error) {
      console.error('Failed to get patterns:', error);
      return [];
    }
  },

  /**
   * Add custom pattern
   */
  addPattern(name, description) {
    try {
      const customPatterns = localStorage.getItem(STORAGE_KEYS.PATTERNS);
      const patterns = customPatterns ? JSON.parse(customPatterns) : [];

      patterns.push({
        name,
        description,
        dateAdded: new Date().toISOString().split('T')[0]
      });

      localStorage.setItem(STORAGE_KEYS.PATTERNS, JSON.stringify(patterns));
      return { success: true };
    } catch (error) {
      console.error('Failed to add pattern:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Get account stats
   */
  getAccountStats() {
    try {
      const trades = this.getTrades();
      const wins = trades.filter(t => t.result === 'WIN').length;
      const losses = trades.filter(t => t.result === 'LOSS').length;
      const totalTrades = trades.length;
      const winRate = totalTrades > 0 ? ((wins / totalTrades) * 100).toFixed(1) : 0;

      return {
        totalTrades,
        wins,
        losses,
        winRate: parseFloat(winRate),
        accountValue: 50000,
        dayPnL: '+250',
        monthPnL: '+1250'
      };
    } catch (error) {
      console.error('Failed to get stats:', error);
      return {
        totalTrades: 0,
        wins: 0,
        losses: 0,
        winRate: 0
      };
    }
  },

  /**
   * Update stats (called after trade logged/deleted)
   */
  updateStats() {
    const stats = this.getAccountStats();
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
  },

  /**
   * Get weekly goals for a specific week
   */
  getWeeklyGoals(weekKey) {
    try {
      const goals = localStorage.getItem(STORAGE_KEYS.GOALS);
      const allGoals = goals ? JSON.parse(goals) : [];
      return allGoals.filter(g => g.week === weekKey) || [];
    } catch (error) {
      console.error('Failed to get weekly goals:', error);
      return [];
    }
  },

  /**
   * Add a new weekly goal
   */
  addWeeklyGoal(goal) {
    try {
      const goals = localStorage.getItem(STORAGE_KEYS.GOALS);
      const allGoals = goals ? JSON.parse(goals) : [];
      allGoals.push(goal);
      localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(allGoals));
      return { success: true };
    } catch (error) {
      console.error('Failed to add weekly goal:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Update a weekly goal
   */
  updateWeeklyGoal(id, updates) {
    try {
      const goals = localStorage.getItem(STORAGE_KEYS.GOALS);
      const allGoals = goals ? JSON.parse(goals) : [];
      const goalIndex = allGoals.findIndex(g => g.id === id);
      if (goalIndex >= 0) {
        allGoals[goalIndex] = { ...allGoals[goalIndex], ...updates };
        localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(allGoals));
        return { success: true };
      }
      return { success: false, error: 'Goal not found' };
    } catch (error) {
      console.error('Failed to update weekly goal:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Delete a weekly goal
   */
  deleteWeeklyGoal(id) {
    try {
      const goals = localStorage.getItem(STORAGE_KEYS.GOALS);
      const allGoals = goals ? JSON.parse(goals) : [];
      const filtered = allGoals.filter(g => g.id !== id);
      localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(filtered));
      return { success: true };
    } catch (error) {
      console.error('Failed to delete weekly goal:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Sync to memory (for future integration)
   */
  syncToMemory(tradeData) {
    // This would sync to the memory system in a future update
    return Promise.resolve({ success: true });
  }
};

// Initialize API on window if not already set
if (typeof window !== 'undefined' && !window.tradingAPI) {
  window.tradingAPI = LocalStorageAPI;
  console.log('✅ LocalStorage API initialized');
}

export default LocalStorageAPI;
