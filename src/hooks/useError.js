import { useState, useCallback } from 'react';
import ErrorHandler from '../utils/errorHandler';

/**
 * @typedef {Object} ErrorState
 * @property {boolean} isOpen - Whether error modal is visible
 * @property {string} title - Error title/heading
 * @property {string} message - Error message text
 * @property {any} [details] - Detailed error information (stack trace, etc)
 * @property {any} [error] - Raw error object (alias for details)
 * @property {(() => void)|null} [onRetry] - Optional retry callback
 */

/**
 * @typedef {Object} UseErrorReturn
 * @property {ErrorState} error - Current error state
 * @property {(errorData: any, context?: string, retryFn?: (() => void)|null) => void} showError - Show error with context
 * @property {() => void} clearError - Close error modal and reset state
 * @property {(errorData: any, retryFn?: (() => void)|null) => void} showTradeError - Show trade-specific error
 * @property {(errorData: any, retryFn?: (() => void)|null) => void} showDataError - Show data loading error
 */

/**
 * useError Hook - Manage error state and display in components
 * @returns {UseErrorReturn} Error state and control methods
 *
 * Usage:
 *   const { error, showError, clearError } = useError();
 *   return (
 *     <>
 *       <ErrorModal isOpen={error.isOpen} {...error} onClose={clearError} />
 *       ...
 *     </>
 *   );
 */
export const useError = () => {
  const [error, setError] = useState({
    isOpen: false,
    title: '',
    message: '',
    details: null,
    onRetry: null
  });

  const showError = useCallback(
    (errorData, context = 'App', retryFn = null) => {
      // Log the error
      ErrorHandler.log(context, errorData);

      // Format for display
      const formatted = ErrorHandler.formatForDisplay(errorData);

      // Show error modal
      setError({
        isOpen: true,
        title: formatted.title,
        message: formatted.message,
        details: formatted.details,
        error: formatted.details,
        onRetry: retryFn
      });
    },
    []
  );

  const clearError = useCallback(() => {
    setError({
      isOpen: false,
      title: '',
      message: '',
      details: null,
      onRetry: null
    });
  }, []);

  const showTradeError = useCallback(
    (errorData, retryFn = null) => {
      showError(errorData, 'TradeLogger', retryFn);
    },
    [showError]
  );

  const showDataError = useCallback(
    (errorData, retryFn = null) => {
      showError(errorData, 'DataLoad', retryFn);
    },
    [showError]
  );

  return {
    error,
    showError,
    clearError,
    showTradeError,
    showDataError
  };
};

export default useError;
