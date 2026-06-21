/**
 * Error Handler Utility
 * Centralized error logging, reporting, and recovery
 */

export const ErrorHandler = {
  /**
   * Log error to console and (optionally) to storage
   * @param {string} context - Where the error occurred (e.g., "TradeLogger.submit")
   * @param {Error|string} error - The error object or message
   * @param {Object} metadata - Additional context (user input, state, etc.)
   */
  log: (context, error, metadata = {}) => {
    const errorLog = {
      timestamp: new Date().toISOString(),
      context,
      message: typeof error === 'string' ? error : error.message,
      stack: error.stack,
      metadata
    };

    // Log to console in development
    console.error(`[${context}]`, error, metadata);

    // Optionally store in localStorage for debugging
    try {
      const logs = JSON.parse(localStorage.getItem('errorLogs') || '[]');
      logs.push(errorLog);
      // Keep only last 50 errors
      if (logs.length > 50) logs.shift();
      localStorage.setItem('errorLogs', JSON.stringify(logs));
    } catch (e) {
      // Don't fail if we can't log to storage
    }

    return errorLog;
  },

  /**
   * Format error message for display to user
   * @param {Error|string} error - The error
   * @returns {Object} { title, message, details }
   */
  formatForDisplay: (error) => {
    // Map common errors to user-friendly messages
    const errorMap = {
      'TypeError: trades is not iterable': {
        title: 'Data Error',
        message: 'Could not process your trades. Try refreshing the app.',
        recoverable: true
      },
      'QuotaExceededError': {
        title: 'Storage Full',
        message: 'Your browser storage is full. Please export and clear old data.',
        recoverable: false
      },
      'NetworkError': {
        title: 'Connection Error',
        message: 'Unable to connect. Check your internet connection.',
        recoverable: true
      }
    };

    const errorMessage = typeof error === 'string' ? error : error.message;

    // Check if we have a mapped error
    for (const [pattern, mapping] of Object.entries(errorMap)) {
      if (errorMessage.includes(pattern)) {
        return {
          title: mapping.title,
          message: mapping.message,
          details: errorMessage,
          recoverable: mapping.recoverable
        };
      }
    }

    // Default error message
    return {
      title: 'Something went wrong',
      message: 'An unexpected error occurred. Try again or refresh the app.',
      details: errorMessage,
      recoverable: true
    };
  },

  /**
   * Handle trade submission errors
   * @param {Error|string} error
   * @returns {Object} { title, message, action }
   */
  handleTradeError: (error) => {
    ErrorHandler.log('TradeLogger.submit', error);
    const formatted = ErrorHandler.formatForDisplay(error);
    return {
      ...formatted,
      action: 'Please check your inputs and try again'
    };
  },

  /**
   * Handle data loading errors
   * @param {Error|string} error
   * @returns {Object} { title, message, action }
   */
  handleDataError: (error) => {
    ErrorHandler.log('DataLoad', error);
    const formatted = ErrorHandler.formatForDisplay(error);
    return {
      ...formatted,
      action: 'If this continues, refresh your browser'
    };
  },

  /**
   * Handle export/import errors
   * @param {Error|string} error
   * @returns {Object} { title, message, action }
   */
  handleExportError: (error) => {
    ErrorHandler.log('Export', error);
    const formatted = ErrorHandler.formatForDisplay(error);
    return {
      ...formatted,
      action: 'Try again or select a different file'
    };
  },

  /**
   * Clear error logs
   */
  clearLogs: () => {
    try {
      localStorage.removeItem('errorLogs');
    } catch (e) {
      // Ignore
    }
  },

  /**
   * Get error logs for debugging
   * @returns {Array} Error logs
   */
  getLogs: () => {
    try {
      return JSON.parse(localStorage.getItem('errorLogs') || '[]');
    } catch {
      return [];
    }
  }
};

export default ErrorHandler;
