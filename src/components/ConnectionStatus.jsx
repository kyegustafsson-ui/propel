import React from 'react';

/**
 * ConnectionStatus — small status pill for the header.
 *
 * Three states with distinct color + icon:
 *   - online       → green dot, "Synced"
 *   - reconnecting → amber spinner, "Reconnecting…"
 *   - offline      → red dot, "Offline" + click-to-retry
 *
 * Receives status as props so App owns the single source of truth — avoids
 * duplicate heartbeats from multiple useConnectionStatus() consumers.
 */
function ConnectionStatus({ status, onRefresh }) {

  const config = {
    online: {
      color: 'var(--accent-success)',
      bg: 'rgba(110, 231, 183, 0.12)',
      border: 'rgba(110, 231, 183, 0.32)',
      label: 'Synced',
      title: 'Connected. Click to refresh.'
    },
    reconnecting: {
      color: 'var(--accent-warning)',
      bg: 'rgba(252, 211, 77, 0.12)',
      border: 'rgba(252, 211, 77, 0.32)',
      label: 'Reconnecting',
      title: 'Retrying connection…'
    },
    offline: {
      color: 'var(--accent-danger)',
      bg: 'rgba(251, 113, 133, 0.12)',
      border: 'rgba(251, 113, 133, 0.36)',
      label: 'Offline',
      title: 'No connection to Propel cloud. Click to retry.'
    }
  };
  const c = config[status] || config.online;

  return (
    <button
      type="button"
      onClick={onRefresh}
      title={c.title}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 10px',
        background: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: '999px',
        color: c.color,
        fontSize: '11px',
        fontWeight: 600,
        fontFamily: 'inherit',
        letterSpacing: '0.3px',
        textTransform: 'uppercase',
        cursor: 'pointer',
        lineHeight: 1,
        height: '28px',
        transition: 'all 0.15s ease'
      }}
    >
      <span style={{
        display: 'inline-block',
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        background: c.color,
        animation: status === 'reconnecting' ? 'pulse 1s infinite' : 'none'
      }} />
      {c.label}
      <style>{`@keyframes pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.35 } }`}</style>
    </button>
  );
}

export default ConnectionStatus;
