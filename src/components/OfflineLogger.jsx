import React from 'react';
import Icon from './Icon';
import { WifiSlash, ArrowsClockwise } from 'phosphor-react';

/**
 * OfflineLogger — replaces the trade logger UI when the user has no
 * connection. Avoids the dumb UX of letting them fill out 7 slides only
 * to be told "Reconnect to save" at the end.
 *
 * Dashboard, profile, monthly stats etc. still work because they read
 * from already-loaded data — only NEW writes need a connection.
 */
function OfflineLogger({ status, onRetry }) {
  const isReconnecting = status === 'reconnecting';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '60px 24px',
      minHeight: '60vh',
      textAlign: 'center'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '72px',
        height: '72px',
        borderRadius: '50%',
        background: 'rgba(251, 113, 133, 0.12)',
        border: '1px solid rgba(251, 113, 133, 0.32)',
        color: 'var(--accent-danger)',
        marginBottom: '24px'
      }}>
        <Icon as={WifiSlash} size={32} />
      </div>

      <h2 style={{
        fontSize: '22px',
        fontWeight: 700,
        color: 'var(--text-primary)',
        marginBottom: '10px',
        fontFamily: "'Inter', system-ui, sans-serif",
        letterSpacing: '-0.5px'
      }}>
        You&apos;re offline
      </h2>
      <p style={{
        fontSize: '14px',
        color: 'var(--text-secondary)',
        maxWidth: '380px',
        lineHeight: 1.6,
        marginBottom: '24px'
      }}>
        Propel needs a connection to log new trades — saving a trade you can&apos;t actually save would
        just lose your work. Your dashboard, profile, and existing trades still work from the last sync.
      </p>

      <button
        type="button"
        onClick={onRetry}
        disabled={isReconnecting}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 18px',
          background: 'var(--accent-primary)',
          color: '#ffffff',
          border: 'none',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: 600,
          fontFamily: 'inherit',
          cursor: isReconnecting ? 'wait' : 'pointer',
          opacity: isReconnecting ? 0.7 : 1,
          transition: 'opacity 0.15s ease'
        }}
      >
        <Icon as={ArrowsClockwise} size={14} />
        {isReconnecting ? 'Reconnecting…' : 'Try again'}
      </button>
    </div>
  );
}

export default OfflineLogger;
