import React from 'react';

/**
 * Error Boundary Component
 * Catches errors and displays user-friendly messages
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // Report to Sentry if configured. Safe no-op if SDK not loaded or DSN unset.
    try {
      // eslint-disable-next-line global-require
      const Sentry = require('@sentry/electron/renderer');
      Sentry.captureException(error, {
        extra: { componentStack: errorInfo && errorInfo.componentStack }
      });
    } catch (_) {
      // Sentry not available — silent skip.
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          background: 'var(--bg-primary)',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '40px',
            maxWidth: '500px',
            textAlign: 'center'
          }}>
            <div style={{
              fontSize: '48px',
              marginBottom: '16px'
            }}>
              ⚠️
            </div>
            <h2 style={{ color: 'var(--text-primary)', marginBottom: '12px' }}>
              Oops, something went wrong
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.6' }}>
              The app encountered an error. Try refreshing the page or clearing your browser data.
            </p>
            {process.env.NODE_ENV === 'development' && (
              <details style={{ marginBottom: '20px', textAlign: 'left' }}>
                <summary style={{ cursor: 'pointer', color: 'var(--accent-danger)', fontWeight: '600' }}>
                  Error details (dev only)
                </summary>
                <pre style={{
                  marginTop: '12px',
                  padding: '12px',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  overflow: 'auto',
                  maxHeight: '200px'
                }}>
                  {this.state.error?.toString()}
                </pre>
              </details>
            )}
            <button
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: 'var(--accent-primary)',
                color: 'white',
                border: '1px solid var(--accent-primary)',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '14px'
              }}
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
