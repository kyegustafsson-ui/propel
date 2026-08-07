import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';

// Sentry renderer init — inherits DSN + config from the main process via IPC,
// so we don't need to pass a DSN here. Safe no-op if the main process didn't
// init (no DSN set). Wrapped in try/catch so a Sentry problem never blocks the
// React root from mounting.
try {
  // eslint-disable-next-line global-require
  const { init: sentryInit } = require('@sentry/electron/renderer');
  sentryInit({});
} catch (e) {
  // eslint-disable-next-line no-console
  console.warn('[sentry] renderer init skipped:', e && e.message);
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
