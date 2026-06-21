/**
 * @typedef {Object} Trade
 * @property {string} date - Trade date (YYYY-MM-DD)
 * @property {string} time - Trade time (HH:MM)
 * @property {string} symbol - Trading symbol (e.g., 'NQ', 'ES')
 * @property {string} direction - Trade direction ('Long' or 'Short')
 * @property {number} entryPrice - Entry price
 * @property {number} exitPrice - Exit price
 * @property {number} risk - Risk amount in points/dollars
 * @property {number} reward - Reward amount in points/dollars
 * @property {number} riskReward - Risk-reward ratio
 * @property {string} result - Trade result ('Win', 'Loss', 'Break Even')
 * @property {number} pnl - Profit/loss amount
 * @property {string[]} patterns - Chart patterns used
 * @property {string} account - Trading account name
 * @property {boolean} screenshot - Whether screenshot was attached
 * @property {string} notes - Trade notes
 */

/**
 * @typedef {Object} ExportData
 * @property {Trade[]} trades - Array of trades
 * @property {Object[]} patterns - Array of custom patterns
 * @property {Object[]} rules - Array of trading rules
 * @property {string[]} accounts - Array of account names
 * @property {Object[]} customPatterns - Custom patterns (alias for patterns)
 */

/**
 * Export Utilities - Data backup and export functions
 * Supports CSV and JSON formats for trades, patterns, rules, and complete data dumps
 */

export const ExportUtils = {
  /**
   * Export trades to CSV format
   * @param {Trade[]} trades - Array of trade objects to export
   * @returns {string} CSV formatted string with headers and trade data
   */
  exportTradesToCSV: (trades) => {
    if (!trades || trades.length === 0) {
      return 'No trades to export';
    }

    // CSV Header
    const headers = [
      'Date',
      'Time',
      'Symbol',
      'Direction',
      'Entry',
      'Exit',
      'Risk',
      'Reward',
      'Risk/Reward',
      'Result',
      'P&L',
      'Patterns',
      'Account',
      'Screenshot',
      'Notes'
    ];

    // CSV Body - map trades to rows
    const rows = trades.map((trade) => [
      trade.date || '',
      trade.time || '',
      trade.symbol || '',
      trade.direction || '',
      trade.entryPrice || '',
      trade.exitPrice || '',
      trade.risk || '',
      trade.reward || '',
      trade.riskReward || '',
      trade.result || '',
      trade.pnl || '',
      (trade.patterns || []).join(';'),
      trade.account || '',
      trade.screenshot ? 'Yes' : 'No',
      trade.notes || ''
    ]);

    // Combine headers and rows
    const csv = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    return csv;
  },

  /**
   * Export all data to JSON format
   * @param {ExportData} data - Object containing all export data
   * @returns {string} JSON formatted string with version and export metadata
   */
  exportToJSON: (data) => {
    const exportData = {
      version: '1.2.0',
      exportDate: new Date().toISOString(),
      data: {
        trades: data.trades || [],
        patterns: data.patterns || [],
        rules: data.rules || [],
        accounts: data.accounts || [],
        customPatterns: data.customPatterns || []
      }
    };

    return JSON.stringify(exportData, null, 2);
  },

  /**
   * Download file to user's computer via data URL
   * @param {string} content - File content as string
   * @param {string} filename - Filename for download (including extension)
   * @param {string} [mimeType='text/plain'] - MIME type of file
   * @returns {void}
   */
  downloadFile: (content, filename, mimeType = 'text/plain') => {
    const element = document.createElement('a');
    element.setAttribute('href', `data:${mimeType};charset=utf-8,${encodeURIComponent(content)}`);
    element.setAttribute('download', filename);
    element.style.display = 'none';

    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  },

  /**
   * Export trades as CSV file with timestamp
   * @param {Trade[]} trades - Array of trade objects to export
   * @returns {void} Triggers browser download
   */
  exportTradesAsCSV: (trades) => {
    const csv = ExportUtils.exportTradesToCSV(trades);
    const timestamp = new Date().toISOString().split('T')[0];
    ExportUtils.downloadFile(csv, `trading-journal-${timestamp}.csv`, 'text/csv');
  },

  /**
   * Export all data as JSON backup file
   * @param {ExportData} data - Complete export data object
   * @returns {void} Triggers browser download
   */
  exportAsJSON: (data) => {
    const json = ExportUtils.exportToJSON(data);
    const timestamp = new Date().toISOString().split('T')[0];
    ExportUtils.downloadFile(json, `trading-journal-backup-${timestamp}.json`, 'application/json');
  },

  /**
   * Import data from JSON backup file
   * @param {File} file - File object from file input
   * @param {(data: ExportData|null, error: string|null) => void} callback - Callback with parsed data or error
   * @returns {void}
   */
  importFromJSON: (file, callback) => {
    if (!file) {
      callback(null, 'No file selected');
      return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);

        // Validate structure
        if (!json.data || !json.data.trades) {
          callback(null, 'Invalid backup file format');
          return;
        }

        callback(json.data, null);
      } catch (error) {
        callback(null, `Error reading file: ${error.message}`);
      }
    };

    reader.onerror = () => {
      callback(null, 'Error reading file');
    };

    reader.readAsText(file);
  },

  /**
   * Create a timestamped backup string for display
   * @returns {string} Human-readable timestamp (e.g., '5/19/2026, 2:30:45 PM')
   */
  getBackupTimestamp: () => {
    return new Date().toLocaleString();
  }
};

export default ExportUtils;
