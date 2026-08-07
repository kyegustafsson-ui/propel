import React, { useEffect, useState } from 'react';
import Icon from './Icon';
import { ArrowsClockwise, DownloadSimple, X, Lightning } from 'phosphor-react';

/**
 * UpdateBanner — floating notification for the auto-updater lifecycle.
 *
 * Wired to events forwarded by main.js via the preload bridge:
 *   - 'update-available'  → "Downloading v1.8.0..."
 *   - 'download-progress' → progress bar
 *   - 'update-downloaded' → "Update ready! [Restart now]"
 *   - 'update-error'      → "Update failed: ..."
 *
 * Web build (no window.electron): renders nothing.
 */
function UpdateBanner() {
  const [state, setState] = useState({
    phase: 'idle', // idle | downloading | ready | error
    version: null,
    percent: 0,
    error: null,
    dismissed: false
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.electron) return;

    const electron = window.electron;

    if (electron.onUpdateAvailable) {
      electron.onUpdateAvailable((_event, info) => {
        setState((s) => ({ ...s, phase: 'downloading', version: info?.version, dismissed: false }));
      });
    }
    if (electron.onDownloadProgress) {
      electron.onDownloadProgress((_event, info) => {
        setState((s) => ({ ...s, phase: 'downloading', percent: info?.percent ?? 0 }));
      });
    }
    if (electron.onUpdateDownloaded) {
      electron.onUpdateDownloaded((_event, info) => {
        setState((s) => ({ ...s, phase: 'ready', version: info?.version, percent: 100 }));
      });
    }
    if (electron.onUpdateError) {
      electron.onUpdateError((_event, message) => {
        // Don't surface update errors in the UI — they're not actionable for
        // users and electron-updater dumps the full HTTP response into msg,
        // which looks like garbage. Log for devs, stay hidden.
        // eslint-disable-next-line no-console
        console.warn('[updater] error:', String(message).slice(0, 200));
      });
    }
  }, []);

  // Hide if dismissed, idle, errored, or web build (no electron bridge)
  if (state.dismissed || state.phase === 'idle' || state.phase === 'error') return null;
  if (typeof window !== 'undefined' && !window.electron) return null;

  const handleRestart = () => {
    if (window.electron && window.electron.restartApp) {
      window.electron.restartApp();
    }
  };

  const handleDismiss = () => setState((s) => ({ ...s, dismissed: true }));

  const baseStyle = {
    position: 'fixed',
    right: '20px',
    bottom: '20px',
    zIndex: 9998,
    minWidth: '320px',
    maxWidth: '380px',
    background: 'var(--surface-elevated)',
    backdropFilter: 'blur(24px) saturate(1.4)',
    WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '14px 16px',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), inset 0 1px 0 var(--glass-sheen)',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-family)',
    fontSize: '13px',
    animation: 'slideInUp 0.3s ease'
  };

  return (
    <div style={baseStyle} role="status">
      <style>{`@keyframes slideInUp { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: translateY(0) } }`}</style>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
          background: state.phase === 'error' ? 'rgba(251, 113, 133, 0.15)' : 'rgba(96, 136, 251, 0.15)',
          color: state.phase === 'error' ? 'var(--accent-danger)' : 'var(--accent-primary)'
        }}>
          {state.phase === 'downloading' && <Icon as={DownloadSimple} size={18} />}
          {state.phase === 'ready' && <Icon as={Lightning} size={18} weight="fill" />}
          {state.phase === 'error' && <Icon as={ArrowsClockwise} size={18} />}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {state.phase === 'downloading' && (
            <>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>
                Downloading update{state.version ? ` v${state.version}` : ''}…
              </div>
              <div style={{ height: '4px', background: 'var(--bg-tertiary)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${Math.max(2, Math.round(state.percent))}%`,
                  background: 'var(--accent-primary)',
                  transition: 'width 0.2s ease'
                }} />
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {Math.round(state.percent)}%
              </div>
            </>
          )}

          {state.phase === 'ready' && (
            <>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>
                Update ready{state.version ? ` (v${state.version})` : ''}
              </div>
              <div style={{ color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Restart Propel to apply the new version.
              </div>
              <button
                onClick={handleRestart}
                style={{
                  padding: '8px 14px',
                  background: 'var(--accent-primary)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  fontFamily: 'inherit'
                }}
              >
                Restart now
              </button>
            </>
          )}

          {state.phase === 'error' && (
            <>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>Update failed</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                {state.error || 'Could not check for updates. Will retry later.'}
              </div>
            </>
          )}
        </div>

        <button
          onClick={handleDismiss}
          aria-label="Dismiss"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-tertiary)',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <Icon as={X} size={14} />
        </button>
      </div>
    </div>
  );
}

export default UpdateBanner;
