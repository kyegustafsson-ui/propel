import React from 'react';
import { useAuth } from '../contexts/AuthContext';

/**
 * LockedScreen — replaces the entire app UI when profiles.is_locked = true.
 * User can't trade, can't see their dashboard, can only see the lock reason
 * and sign out. Admin has to flip the flag back in the Admin panel.
 */
function LockedScreen({ reason }) {
  const { signOut, user } = useAuth();

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      background: 'linear-gradient(180deg, #1a0a14 0%, #0a050c 38%, #000000 70%)',
      fontFamily: "'Inter', system-ui, sans-serif",
      color: '#ffffff'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '460px',
        padding: '36px',
        background: 'rgba(255, 255, 255, 0.06)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        borderRadius: '14px',
        backdropFilter: 'blur(20px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
        textAlign: 'center'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'rgba(251, 113, 133, 0.14)',
          border: '1px solid rgba(251, 113, 133, 0.32)',
          color: '#fb7185',
          marginBottom: '20px',
          fontSize: '28px'
        }}>
          ⚠
        </div>

        <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>
          Account locked
        </h1>
        <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.68)', margin: '0 0 18px 0', lineHeight: 1.5 }}>
          {user?.email && <>This account (<strong style={{ color: '#ffffff' }}>{user.email}</strong>) has been locked by an administrator.</>}
        </p>

        {reason && (
          <div style={{
            padding: '14px 16px',
            background: 'rgba(0, 0, 0, 0.3)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '10px',
            fontSize: '13px',
            color: 'rgba(255, 255, 255, 0.85)',
            margin: '0 0 22px 0',
            lineHeight: 1.5,
            textAlign: 'left'
          }}>
            <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, marginBottom: '6px' }}>
              Reason
            </div>
            {reason}
          </div>
        )}

        <p style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.55)', margin: '0 0 22px 0' }}>
          Contact <a href="mailto:hello@propel.app" style={{ color: '#6088fb', textDecoration: 'none' }}>hello@propel.app</a> to dispute or request re-activation.
        </p>

        <button
          type="button"
          onClick={signOut}
          style={{
            width: '100%',
            padding: '12px 16px',
            background: 'transparent',
            color: '#ffffff',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            fontFamily: 'inherit',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export default LockedScreen;
