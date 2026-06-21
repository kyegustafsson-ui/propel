import React from 'react';
import Icon from './Icon';
import { Warning } from 'phosphor-react';

/**
 * ErrorModal Component - Professional error display replacing alert()
 * Shows errors with context, action buttons, and recovery options
 */
function ErrorModal({ isOpen, title, message, error, onClose, onRetry, retryLabel }) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(10px) saturate(1.2)',
        WebkitBackdropFilter: 'blur(10px) saturate(1.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--surface-elevated)',
          backdropFilter: 'blur(24px) saturate(1.4)',
          WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
          border: '1px solid var(--border-color)',
          borderRadius: '14px',
          padding: '24px',
          maxWidth: '500px',
          width: '90%',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 var(--glass-sheen)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px', gap: '12px' }}>
          <Icon as={Warning} size={24} style={{ color: 'var(--accent-danger)', flexShrink: 0 }} />
          <h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '18px', fontWeight: '700' }}>
            {title || 'Error'}
          </h2>
        </div>

        {/* Message */}
        <p
          style={{
            color: 'var(--text-secondary)',
            fontSize: '14px',
            lineHeight: '1.6',
            marginBottom: '16px',
            margin: 0
          }}
        >
          {message}
        </p>

        {/* Error Details (if provided) */}
        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '4px',
              padding: '12px',
              marginBottom: '16px',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '12px',
              color: 'var(--text-tertiary)',
              overflow: 'auto',
              maxHeight: '120px'
            }}
          >
            {typeof error === 'string' ? error : error.message || JSON.stringify(error)}
          </div>
        )}

        {/* Footer Buttons */}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          {onRetry && (
            <button
              onClick={onRetry}
              style={{
                padding: '10px 16px',
                background: 'var(--accent-primary)',
                color: 'white',
                border: '1px solid var(--accent-primary)',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '13px',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'var(--accent-hover)';
                e.target.style.borderColor = 'var(--accent-hover)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'var(--accent-primary)';
                e.target.style.borderColor = 'var(--accent-primary)';
              }}
            >
              {retryLabel || 'Retry'}
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              padding: '10px 16px',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = 'var(--border-secondary)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'var(--bg-tertiary)';
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ErrorModal;
