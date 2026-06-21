/**
 * @typedef {Object} Rule
 * @property {number} id - Rule ID
 * @property {string} name - Rule name
 * @property {string} description - Rule description
 */

/**
 * @typedef {Object} TradeData
 * @property {string} emotion - Trader's emotional state (e.g., 'Calm', 'Anxious')
 * @property {string} date - Trade date in YYYY-MM-DD format
 * @property {string[]} patterns - Array of chart patterns used (e.g., ['IFVG', 'FVG'])
 * @property {number} entryPrice - Entry price
 * @property {number} stopLoss - Stop loss price level
 * @property {number} takeProfit - Take profit target price
 * @property {boolean} [poorDelivery] - Indicates poor delivery conditions on 3m
 * @property {boolean} [newsEvent] - Indicates high-impact news event
 * @property {boolean} [hasNewsEvent] - Indicates event on news calendar
 * @property {number} [riskReward] - Calculated risk-reward ratio (output)
 */

/**
 * @typedef {Object} ComplianceReport
 * @property {number} rulesPassed - Number of rules without violations
 * @property {number} rulesTotal - Total number of rules
 * @property {string[]} violations - Array of violation messages
 * @property {string} score - Compliance score as percentage (e.g., '89')
 */

/**
 * @type {Rule[]}
 */
const RULES = [
  { id: 1, name: 'Clear HTF Structure', description: 'HTF must be clean, not choppy' },
  { id: 2, name: 'Trade with Structure Only', description: 'Trade aligned with HTF structure' },
  { id: 3, name: 'Confirmation Across All TFs', description: 'Multi-timeframe alignment required' },
  { id: 4, name: 'No Choppy Conditions', description: 'Good delivery on 3m, no poor wicks' },
  { id: 5, name: 'Check Economic Calendar', description: 'Avoid high-impact news events' },
  { id: 6, name: 'No Emotional Entries', description: 'Calm and collected emotion state' },
  { id: 7, name: 'No No-News Mondays', description: 'Skip Mondays without calendar events' },
  { id: 8, name: 'Max 1 Trade Per Day', description: 'One trade per day rule' },
  { id: 9, name: 'ES/NQ Correlation', description: 'Check correlation before entry' }
];

/**
 * Trading rules engine
 * Audits trades against user-defined trading rules
 * Flags violations automatically during trade entry
 */
const RulesEngine = {
  /**
   * Audits a trade against all trading rules
   * @param {TradeData} tradeData - The trade data to audit
   * @returns {string[]} Array of violation messages
   */
  auditTrade: (tradeData) => {
    const violations = [];

    // Rule 6: Check emotion - if not calm, flag
    if (tradeData.emotion && tradeData.emotion !== 'Calm' && tradeData.emotion !== 'Calm & Collected') {
      violations.push('Rule 6: Emotional entry detected');
    }

    // Rule 4: Poor delivery check - user should indicate via UI
    if (tradeData.poorDelivery) {
      violations.push('Rule 4: Poor delivery conditions (3m wicks)');
    }

    // Rule 5: Economic calendar check - user should handle
    if (tradeData.newsEvent) {
      violations.push('Rule 5: High-impact news event detected');
    }

    // Rule 7: No-news Monday check
    const entryDate = new Date(tradeData.date);
    if (entryDate.getDay() === 1 && !tradeData.hasNewsEvent) {
      violations.push('Rule 7: Trading on no-news Monday');
    }

    // Rule 8: Multiple trades per day - this would need database lookup
    // Handled at submission level

    // Rule 2 & 3: Pattern validation
    const validPatterns = ['CISD', 'IFVG', 'FVG', 'ATH', 'EQH', 'EQL', 'Data High', 'Displacement'];
    if (!tradeData.patterns || tradeData.patterns.length === 0) {
      violations.push('Rule 3: No patterns selected');
    } else if (tradeData.patterns.some(p => !validPatterns.includes(p))) {
      violations.push('Rule 3: Invalid pattern detected');
    }

    // Risk validation
    const risk = Math.abs(tradeData.entryPrice - tradeData.stopLoss);
    const reward = Math.abs(tradeData.takeProfit - tradeData.entryPrice);
    if (risk > 0 && reward > 0) {
      tradeData.riskReward = (reward / risk).toFixed(2);
    }

    return violations;
  },

  /**
   * Checks rule compliance for a logged trade
   * @param {Object} trade - The trade object with violations
   * @param {string[]|string} trade.violations - Violations as array or JSON string
   * @returns {ComplianceReport} Compliance report with passed/failed rules and score
   */
  checkRuleCompliance: (trade) => {
    let violations = [];
    if (trade.violations) {
      if (typeof trade.violations === 'string') {
        try {
          violations = JSON.parse(trade.violations);
        } catch (e) {
          violations = [];
        }
      } else if (Array.isArray(trade.violations)) {
        violations = trade.violations;
      }
    }
    return {
      rulesPassed: RULES.length - violations.length,
      rulesTotal: RULES.length,
      violations: violations,
      score: ((RULES.length - violations.length) / RULES.length * 100).toFixed(0)
    };
  }
};

export default RulesEngine;
