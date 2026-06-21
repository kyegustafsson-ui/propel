import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Custom themed dropdown — replaces native <select> so the popup respects app theme.
 * Props:
 *   value      — currently selected option value
 *   onChange   — (newValue) => void
 *   options    — array of { value, label } OR plain strings
 *   placeholder — label shown when no value matches
 *   fullWidth  — stretch to container width (for form fields)
 *   minWidth   — px (default 150)
 *   align      — 'left' | 'right' — menu alignment (default 'left')
 *   name       — passed through for form integration
 *   disabled   — bool
 *   title      — tooltip
 */
function Dropdown({
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  fullWidth = false,
  minWidth = 150,
  align = 'left',
  name,
  disabled = false,
  title
}) {
  const [open, setOpen] = useState(false);
  const [menuRect, setMenuRect] = useState({ top: 0, left: 0, width: 0 });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  // Normalize options — accept array of strings or {value,label}
  const normalized = options.map((o) =>
    typeof o === 'string' ? { value: o, label: o } : o
  );
  const current = normalized.find((o) => o.value === value);
  const displayLabel = current ? current.label : placeholder;

  // Recalculate menu position when opening
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setMenuRect({
      top: r.bottom + 6,
      left: align === 'right' ? r.right : r.left,
      width: r.width
    });
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      const inTrigger = triggerRef.current && triggerRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inTrigger && !inMenu) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  const buttonStyle = {
    background: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '8px 10px 8px 12px',
    fontSize: '14px',
    fontFamily: 'inherit',
    lineHeight: 1,
    height: '38px',
    width: fullWidth ? '100%' : undefined,
    minWidth: fullWidth ? undefined : `${minWidth}px`,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    transition: 'border-color 0.15s ease, background 0.15s ease'
  };

  const menuStyle = {
    position: 'fixed',
    top: `${menuRect.top}px`,
    [align === 'right' ? 'right' : 'left']: align === 'right'
      ? `${window.innerWidth - menuRect.left}px`
      : `${menuRect.left}px`,
    minWidth: `${menuRect.width}px`,
    background: 'var(--surface-elevated)',
    backdropFilter: 'blur(20px) saturate(1.4)',
    WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '6px',
    boxShadow: '0 12px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 var(--glass-sheen)',
    zIndex: 99999,
    animation: 'propelDropdownIn 0.12s ease',
    maxHeight: '320px',
    overflowY: 'auto'
  };

  const menuNode = open ? (
    <div ref={menuRef} role="menu" style={menuStyle}>
      <style>{`@keyframes propelDropdownIn { from { opacity: 0; transform: translateY(-4px) } to { opacity: 1; transform: translateY(0) } }`}</style>
      {normalized.map((opt) => {
        const isActive = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              onChange(opt.value);
              setOpen(false);
            }}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '8px 12px',
              background: isActive ? 'var(--accent-primary)' : 'transparent',
              color: isActive ? '#ffffff' : 'var(--text-primary)',
              border: 'none',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: isActive ? '600' : '500',
              fontFamily: 'inherit',
              cursor: 'pointer',
              transition: 'background 0.1s ease',
              display: 'block'
            }}
            onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--bg-tertiary)'; }}
            onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <div ref={rootRef} data-dropdown style={{ position: 'relative', display: fullWidth ? 'block' : 'inline-block' }}>
      <button
        ref={triggerRef}
        type="button"
        name={name}
        title={title}
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        style={buttonStyle}
        onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayLabel}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.15s ease' }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {menuNode && createPortal(menuNode, document.body)}
    </div>
  );
}

export default Dropdown;
