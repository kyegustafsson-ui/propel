import React, { useState, useEffect } from 'react';
import Icon from './Icon';
import { localDateKey } from '../utils/dashboardMetrics';
import {
  Gear as SettingsIcon,
  Palette,
  Briefcase,
  Target,
  List,
  Lightning,
  Question as HelpCircle,
  Info,
  Moon,
  Sun,
  Sparkle,
  Trash,
  PencilSimple as Edit,
  Plus,
  Download,
  FloppyDisk as Save,
  X,
  CheckCircle,
  FileText,
  ChartBar
} from 'phosphor-react';
import { useSettings } from '../hooks/useSettings';
import Dropdown from './Dropdown';
import { useAuth } from '../contexts/AuthContext';
import ExportUtils from '../utils/exportUtils';
import { supabase } from '../supabaseClient';
import pkg from '../../package.json';

// Read version from Electron's preload in production, or package.json directly
// in CRA dev mode. Either way, users always see the real number.
const getAppVersion = () => {
  try {
    if (typeof window !== 'undefined' && window.electron && typeof window.electron.getVersion === 'function') {
      return window.electron.getVersion();
    }
  } catch (_) { /* fall through */ }
  return pkg.version || 'dev';
};

/**
 * Settings Full-Screen Component - v1.1.1
 * Redesigned with vertical sidebar and full-screen modal
 * Features: Display, Accounts, Patterns (NEW), AI Mode, Help, About
 */
function Settings() {
  const { theme, themeMode, font, toggleTheme, setThemeMode, changeFont } = useSettings();
  const { user, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState('display');
  const [confirmModal, setConfirmModal] = useState({ visible: false, title: '', message: '', onConfirm: null });
  const [accounts, setAccounts] = useState(
    JSON.parse(localStorage.getItem('tradingAccounts')) || []
  );
  const [newAccountName, setNewAccountName] = useState('');

  // Pattern management
  const [customPatterns, setCustomPatterns] = useState(
    JSON.parse(localStorage.getItem('customPatterns')) || []
  );
  const [newPatternName, setNewPatternName] = useState('');
  const [newPatternDesc, setNewPatternDesc] = useState('');

  // Check if account has trades
  const getAccountTradeCount = (accountName) => {
    const trades = JSON.parse(localStorage.getItem('trades')) || [];
    return trades.filter(t => t.account === accountName).length;
  };

  // Account details management
  const [accountDetails, setAccountDetails] = useState(() => {
    const saved = localStorage.getItem('accountDetails');
    return saved ? JSON.parse(saved) : {};
  });
  const [editingAccount, setEditingAccount] = useState(null);
  const [lastBackupTime, setLastBackupTime] = useState(
    localStorage.getItem('lastBackupTime') || null
  );
  const [backupMessage, setBackupMessage] = useState('');

  // Feedback / bug report form (Help tab)
  const [feedbackType, setFeedbackType] = useState('bug');
  const [feedbackTitle, setFeedbackTitle] = useState('');
  const [feedbackBody, setFeedbackBody] = useState('');
  // 'idle' | 'submitting' | 'success' | 'error'
  const [feedbackStatus, setFeedbackStatus] = useState('idle');
  const [feedbackError, setFeedbackError] = useState('');

  useEffect(() => {
    const openTo = (e) => {
      setIsOpen(true);
      if (e.detail && e.detail.tab) setActiveSettingsTab(e.detail.tab);
    };
    window.addEventListener('propel-open-settings', openTo);
    return () => window.removeEventListener('propel-open-settings', openTo);
  }, []);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Inline laptop icons for theme picker
  const NightLaptop = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="1.6" fill="currentColor" stroke="currentColor" strokeWidth="1.4" />
      <path d="M14.2 8.3a3.2 3.2 0 1 0 2.6 4.4 3.6 3.6 0 0 1-2.6-4.4z" fill="rgba(255,255,255,0.92)" />
      <rect x="1.5" y="17.6" width="21" height="2" rx="0.7" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
  const DayLaptop = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="10" r="2.3" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <line x1="12" y1="5.8" x2="12" y2="6.9" />
        <line x1="12" y1="13.1" x2="12" y2="14.2" />
        <line x1="7.8" y1="10" x2="8.9" y2="10" />
        <line x1="15.1" y1="10" x2="16.2" y2="10" />
        <line x1="9.1" y1="7.1" x2="9.9" y2="7.9" />
        <line x1="14.1" y1="12.1" x2="14.9" y2="12.9" />
        <line x1="14.9" y1="7.1" x2="14.1" y2="7.9" />
        <line x1="9.9" y1="12.1" x2="9.1" y2="12.9" />
      </g>
      <rect x="1.5" y="17.6" width="21" height="2" rx="0.7" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
  const SystemLaptop = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.6 4h7.4v12H4.6a1.6 1.6 0 0 1-1.6-1.6V5.6A1.6 1.6 0 0 1 4.6 4z" fill="currentColor" />
      <line x1="12" y1="4" x2="12" y2="16" stroke="currentColor" strokeWidth="1.2" />
      <rect x="1.5" y="17.6" width="21" height="2" rx="0.7" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );

  const submitFeedback = async () => {
    setFeedbackError('');
    if (!feedbackTitle.trim()) {
      setFeedbackError('Please enter a short summary before sending.');
      setFeedbackStatus('error');
      return;
    }
    if (!user) {
      setFeedbackError('You need to be signed in to send feedback.');
      setFeedbackStatus('error');
      return;
    }
    setFeedbackStatus('submitting');
    try {
      const { error } = await supabase.from('feedback').insert({
        user_id: user.id,
        email: user.email,
        type: feedbackType,
        title: feedbackTitle.trim(),
        body: feedbackBody.trim() || null,
        app_version: getAppVersion(),
        platform: typeof navigator !== 'undefined' ? navigator.userAgent : null
      });
      if (error) throw error;
      setFeedbackStatus('success');
      setFeedbackTitle('');
      setFeedbackBody('');
      setFeedbackType('bug');
      setTimeout(() => setFeedbackStatus('idle'), 5000);
    } catch (err) {
      setFeedbackError(err?.message || 'Something went wrong. Please try again.');
      setFeedbackStatus('error');
    }
  };

  const createBackup = async () => {
    try {
      // v1.9: pull trades from the active data API (Supabase when logged in).
      // localStorage is a stale cache post-login — backups were exporting it.
      const trades = await window.tradingAPI.getTrades();
      const patterns = JSON.parse(localStorage.getItem('customPatterns')) || [];
      const rules = JSON.parse(localStorage.getItem('tradingRules')) || [];
      const accounts = JSON.parse(localStorage.getItem('tradingAccounts')) || [];
      const accountDetails = JSON.parse(localStorage.getItem('accountDetails')) || {};

      const backup = {
        timestamp: new Date().toISOString(),
        trades,
        patterns,
        rules,
        accounts,
        accountDetails,
        version: '1.9.0'
      };

      const dataStr = JSON.stringify(backup, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `trading-journal-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const now = new Date().toLocaleString();
      setLastBackupTime(now);
      localStorage.setItem('lastBackupTime', now);
      setBackupMessage('✓ Backup created successfully!');
      setTimeout(() => setBackupMessage(''), 3000);
    } catch (error) {
      console.error('Backup failed:', error);
      setBackupMessage('✗ Backup failed: ' + error.message);
    }
  };

  const fontOptions = [
    { value: 'jetbrains', label: 'JetBrains Mono' },
    { value: 'ibmplex', label: 'IBM Plex Mono' },
    { value: 'inter', label: 'Inter' },
    { value: 'josefin', label: 'Josefin Sans' },
    { value: 'ranade', label: 'Poppins' },
    { value: 'manrope', label: 'Manrope' },
    { value: 'sreda', label: 'Playfair' },
    { value: 'comicsans', label: 'Comic Sans MS' }
  ];

  const tabs = [
    { id: 'display', label: 'Display', icon: Palette },
    { id: 'accounts', label: 'Accounts', icon: Briefcase },
    { id: 'patterns', label: 'Confluences', icon: Target },
    { id: 'rules', label: 'Rules', icon: List },
    { id: 'data', label: 'Data & Backup', icon: Save },
    { id: 'help', label: 'Help', icon: HelpCircle },
    { id: 'about', label: 'About', icon: Info }
  ];

  // All rules state (editable - users start with no rules and can add their own)
  const [allRules, setAllRules] = useState(() => {
    const saved = localStorage.getItem('tradingRules');
    return saved ? JSON.parse(saved) : [];
  });
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const saveAccounts = (newAccounts) => {
    setAccounts(newAccounts);
    localStorage.setItem('tradingAccounts', JSON.stringify(newAccounts));
  };

  const addAccount = () => {
    if (newAccountName.trim() && !accounts.includes(newAccountName.trim())) {
      const updated = [...accounts, newAccountName.trim()];
      saveAccounts(updated);
      setNewAccountName('');
    }
  };

  const removeAccount = (accountToRemove) => {
    const updated = accounts.filter(a => a !== accountToRemove);
    saveAccounts(updated);
  };

  // Pattern management functions
  const addPattern = () => {
    if (newPatternName.trim() && !customPatterns.some(p => p.name === newPatternName.trim())) {
      const updated = [
        ...customPatterns,
        {
          id: Date.now(),
          name: newPatternName.trim(),
          description: newPatternDesc.trim(),
          dateAdded: new Date().toISOString().split('T')[0]
        }
      ];
      setCustomPatterns(updated);
      localStorage.setItem('customPatterns', JSON.stringify(updated));
      setNewPatternName('');
      setNewPatternDesc('');
    }
  };

  const removePattern = (patternId) => {
    const updated = customPatterns.filter(p => p.id !== patternId);
    setCustomPatterns(updated);
    localStorage.setItem('customPatterns', JSON.stringify(updated));
  };

  const editPattern = (patternId, newName, newDesc) => {
    const updated = customPatterns.map(p =>
      p.id === patternId ? { ...p, name: newName, description: newDesc } : p
    );
    setCustomPatterns(updated);
    localStorage.setItem('customPatterns', JSON.stringify(updated));
  };

  // Rule management functions
  const addRule = () => {
    if (newRuleName.trim() && !allRules.some(r => r.name === newRuleName.trim())) {
      const updated = [
        ...allRules,
        {
          id: Date.now(),
          name: newRuleName.trim(),
          description: newRuleDesc.trim()
        }
      ];
      setAllRules(updated);
      localStorage.setItem('tradingRules', JSON.stringify(updated));
      setNewRuleName('');
      setNewRuleDesc('');
    }
  };

  const removeRule = (ruleId) => {
    const updated = allRules.filter(r => r.id !== ruleId);
    setAllRules(updated);
    localStorage.setItem('tradingRules', JSON.stringify(updated));
  };

  const startEditRule = (rule) => {
    setEditingId(rule.id);
    setEditName(rule.name);
    setEditDesc(rule.description);
  };

  const saveEditRule = () => {
    if (editName.trim()) {
      const updated = allRules.map(r =>
        r.id === editingId ? { ...r, name: editName.trim(), description: editDesc.trim() } : r
      );
      setAllRules(updated);
      localStorage.setItem('tradingRules', JSON.stringify(updated));
      setEditingId(null);
      setEditName('');
      setEditDesc('');
    }
  };

  const cancelEditRule = () => {
    setEditingId(null);
    setEditName('');
    setEditDesc('');
  };

  const allPatterns = customPatterns.map(p => p.name);

  return (
    <>
      {/* Settings button now lives inside App.jsx header — opens via 'propel-open-settings' event */}

      {/* Floating Settings Modal */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            // Removed backdrop-filter blur here. It stacked with the modal card's
            // own blur(28px), creating two GPU compositing layers over the whole
            // viewport. Every hover, keystroke, and re-render forced both to
            // re-composite. A solid dark overlay reads the same visually and
            // cuts the modal lag substantially.
            background: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: '24px',
            animation: 'propelFadeIn 0.18s ease'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <style>{`
            @keyframes propelFadeIn { from { opacity: 0 } to { opacity: 1 } }
            @keyframes propelScaleIn { from { opacity: 0; transform: scale(0.96) } to { opacity: 1; transform: scale(1) } }
          `}</style>
          <div
            style={{
              display: 'flex',
              width: 'min(960px, 100%)',
              height: 'min(640px, 100%)',
              background: 'var(--surface-elevated)',
              
              
              border: '1px solid var(--border-color)',
              borderRadius: '14px',
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
              animation: 'propelScaleIn 0.18s ease'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Sidebar with Vertical Tabs */}
            <div
              style={{
                width: '200px',
                flexShrink: 0,
                background: 'var(--surface-elevated-2)',
                borderRight: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                padding: '20px 0',
                overflowY: 'auto'
              }}
            >
              <h2 style={{ color: 'var(--text-primary)', padding: '0 20px', marginBottom: '20px', fontSize: '15px', fontWeight: '500', letterSpacing: '0.3px' }}>
                Settings
              </h2>

              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveSettingsTab(tab.id)}
                  style={{
                    width: '100%',
                    padding: '14px 20px',
                    background: activeSettingsTab === tab.id ? 'var(--bg-tertiary)' : 'transparent',
                    border: activeSettingsTab === tab.id ? `2px solid var(--accent-primary)` : 'none',
                    borderLeft: activeSettingsTab === tab.id ? '4px solid var(--accent-primary)' : '4px solid transparent',
                    color: activeSettingsTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontWeight: activeSettingsTab === tab.id ? '600' : '500',
                    fontSize: '14px',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                  onMouseEnter={(e) => {
                    if (activeSettingsTab !== tab.id) {
                      e.target.style.background = 'var(--bg-tertiary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeSettingsTab !== tab.id) {
                      e.target.style.background = 'transparent';
                    }
                  }}
                >
                  <Icon as={tab.icon} size={18} />
                  {tab.label}
                </button>
              ))}

              {/* Signed-in user footer */}
              {user && (
                <div style={{ marginTop: 'auto', padding: '16px 20px 0', borderTop: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', marginBottom: '6px', fontWeight: '500' }}>Signed in as</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-primary)', marginBottom: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={user.email}>{user.email}</div>
                  <button
                    type="button"
                    onClick={async () => { await signOut(); setIsOpen(false); }}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      background: 'transparent',
                      color: 'var(--accent-danger)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '500',
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-danger)'; e.currentTarget.style.background = 'rgba(251, 113, 133, 0.08)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.background = 'transparent'; }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>

            {/* Main Content Area */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}
            >
              {/* Header */}
              <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1 style={{ color: 'var(--text-primary)', fontSize: '18px', margin: 0, fontWeight: '500', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Icon as={tabs.find(t => t.id === activeSettingsTab)?.icon} size={20} />
                  {tabs.find(t => t.id === activeSettingsTab)?.label}
                </h1>
                <button
                  onClick={() => setIsOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: '4px 8px',
                    transition: 'color 0.15s ease',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.color = 'var(--text-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.color = 'var(--text-secondary)';
                  }}
                >
                  <Icon as={X} size={22} />
                </button>
              </div>

              {/* Scrollable Content */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '22px 24px' }}>
                {/* Display Tab */}
                {activeSettingsTab === 'display' && (
                  <div style={{ maxWidth: '700px' }}>
                    <div style={{ marginBottom: '28px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '14px' }}>Theme</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                        {[
                          { id: 'night', label: 'Night', IconCmp: NightLaptop, sub: 'Dark surfaces' },
                          { id: 'day', label: 'Day', IconCmp: DayLaptop, sub: 'Light surfaces' },
                          { id: 'system', label: 'System', IconCmp: SystemLaptop, sub: 'Match OS' }
                        ].map((opt) => {
                          const active = themeMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              onClick={() => setThemeMode(opt.id)}
                              style={{
                                padding: '14px 12px',
                                background: active ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                                border: active ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-color)',
                                color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: active ? '600' : '500',
                                fontSize: '13px',
                                transition: 'all 0.15s ease',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                textTransform: 'none',
                                letterSpacing: '0'
                              }}
                            >
                              <opt.IconCmp size={26} />
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                                <span>{opt.label}</span>
                                <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', fontWeight: '400' }}>{opt.sub}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', marginBottom: '16px' }}>Font Family</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        {fontOptions.map((option) => {
                          const fontMap = {
                            jetbrains: "'JetBrains Mono', monospace",
                            ibmplex: "'IBM Plex Mono', monospace",
                            inter: "'Inter', sans-serif",
                            josefin: "'Josefin Sans', sans-serif",
                            ranade: "'Poppins', sans-serif",
                            manrope: "'Manrope', sans-serif",
                            sreda: "'Playfair Display', serif",
                            comicsans: "'Comic Sans MS', cursive"
                          };
                          return (
                            <button
                              key={option.value}
                              onClick={() => changeFont(option.value)}
                              style={{
                                padding: '12px 16px',
                                background: font === option.value ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                                border: `1px solid ${font === option.value ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                                color: font === option.value ? 'white' : 'var(--text-primary)',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontWeight: font === option.value ? '600' : '500',
                                fontSize: '14px',
                                fontFamily: fontMap[option.value],
                                transition: 'all 0.15s ease'
                              }}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Accounts Tab - Enhanced */}
                {activeSettingsTab === 'accounts' && (
                  <div style={{ maxWidth: '900px' }}>
                    <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', marginBottom: '20px' }}>Your Trading Accounts</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {accounts.map((accountName) => {
                        const details = accountDetails[accountName] || {
                          size: '',
                          maxDrawdown: '',
                          type: 'LIVE',
                          profitTarget: '',
                          consistencyRule: 80
                        };

                        return (
                          <div
                            key={accountName}
                            style={{
                              background: editingAccount === accountName ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                              border: editingAccount === accountName ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                              borderRadius: '8px',
                              padding: '16px',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {/* Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: editingAccount === accountName ? '16px' : '0' }}>
                              <div>
                                <h4 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', margin: '0 0 4px 0' }}>
                                  {accountName}
                                </h4>
                                {editingAccount !== accountName && details.size && (
                                  <p style={{ color: 'var(--text-secondary)', fontSize: '12px', margin: 0 }}>
                                    ${parseFloat(details.size).toLocaleString()} • {details.type}
                                  </p>
                                )}
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingAccount(editingAccount === accountName ? null : accountName);
                                  }}
                                  style={{
                                    background: editingAccount === accountName ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                                    color: editingAccount === accountName ? 'white' : 'var(--text-primary)',
                                    border: 'none',
                                    borderRadius: '4px',
                                    padding: '6px 12px',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: '500',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onMouseEnter={(e) => {
                                    if (editingAccount !== accountName) {
                                      e.target.style.background = 'var(--border-color)';
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (editingAccount !== accountName) {
                                      e.target.style.background = 'var(--bg-tertiary)';
                                    }
                                  }}
                                >
                                  {editingAccount === accountName ? 'Done' : 'Edit'}
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const tradeCount = getAccountTradeCount(accountName);
                                    if (tradeCount > 0) {
                                      alert(`Cannot delete account "${accountName}" - it has ${tradeCount} logged trade${tradeCount !== 1 ? 's' : ''}. Delete all trades first.`);
                                      return;
                                    }
                                    removeAccount(accountName);
                                  }}
                                  style={{
                                    background: 'var(--accent-danger)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    padding: '6px 12px',
                                    cursor: getAccountTradeCount(accountName) > 0 ? 'not-allowed' : 'pointer',
                                    fontSize: '12px',
                                    fontWeight: '500',
                                    opacity: getAccountTradeCount(accountName) > 0 ? 0.5 : 1
                                  }}
                                  title={getAccountTradeCount(accountName) > 0 ? `Account has ${getAccountTradeCount(accountName)} trade(s) - cannot delete` : ''}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>

                            {/* Edit Form */}
                            {editingAccount === accountName && (
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                                <div>
                                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '500' }}>Account Size ($)</label>
                                  <input
                                    type="number"
                                    value={accountDetails[accountName]?.size || ''}
                                    onChange={(e) => {
                                      const updated = { ...accountDetails };
                                      updated[accountName] = { ...details, size: e.target.value };
                                      setAccountDetails(updated);
                                      localStorage.setItem('accountDetails', JSON.stringify(updated));
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    placeholder="e.g., 50000"
                                    style={{
                                      width: '100%',
                                      background: 'var(--bg-secondary)',
                                      color: 'var(--text-primary)',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '6px',
                                      padding: '10px 12px',
                                      fontSize: '14px',
                                      fontFamily: 'inherit'
                                    }}
                                  />
                                </div>

                                <div>
                                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '500' }}>Max Drawdown ($)</label>
                                  <input
                                    type="number"
                                    value={accountDetails[accountName]?.maxDrawdown || ''}
                                    onChange={(e) => {
                                      const updated = { ...accountDetails };
                                      updated[accountName] = { ...details, maxDrawdown: e.target.value };
                                      setAccountDetails(updated);
                                      localStorage.setItem('accountDetails', JSON.stringify(updated));
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    placeholder="e.g., 2000"
                                    style={{
                                      width: '100%',
                                      background: 'var(--bg-secondary)',
                                      color: 'var(--text-primary)',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '6px',
                                      padding: '10px 12px',
                                      fontSize: '14px',
                                      fontFamily: 'inherit'
                                    }}
                                  />
                                </div>

                                <div>
                                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '500' }}>Account Type</label>
                                  <Dropdown
                                    value={accountDetails[accountName]?.type || 'LIVE'}
                                    onChange={(v) => {
                                      const updated = { ...accountDetails };
                                      updated[accountName] = { ...details, type: v };
                                      setAccountDetails(updated);
                                      localStorage.setItem('accountDetails', JSON.stringify(updated));
                                    }}
                                    options={[
                                      { value: 'LIVE', label: 'Live' },
                                      { value: 'XFA', label: 'XFA' },
                                      { value: 'EVAL', label: 'Evaluation' }
                                    ]}
                                    fullWidth
                                  />
                                </div>

                                <div>
                                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '500' }}>Consistency Rule (%)</label>
                                  <input
                                    type="number"
                                    value={accountDetails[accountName]?.consistencyRule || ''}
                                    onChange={(e) => {
                                      const value = e.target.value === '' ? 0 : parseInt(e.target.value);
                                      const updated = { ...accountDetails };
                                      updated[accountName] = { ...accountDetails[accountName], consistencyRule: value };
                                      setAccountDetails(updated);
                                      localStorage.setItem('accountDetails', JSON.stringify(updated));
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    placeholder="40"
                                    style={{
                                      width: '100%',
                                      background: 'var(--bg-secondary)',
                                      color: 'var(--text-primary)',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '6px',
                                      padding: '10px 12px',
                                      fontSize: '14px',
                                      fontFamily: 'inherit'
                                    }}
                                  />
                                </div>

                                {(accountDetails[accountName]?.type || details.type) === 'XFA' && (
                                  <div>
                                    <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '500' }}>Days Between Payouts</label>
                                    <input
                                      type="number"
                                      min="1"
                                      value={accountDetails[accountName]?.payoutDays || ''}
                                      onChange={(e) => {
                                        const updated = { ...accountDetails };
                                        updated[accountName] = {
                                          ...details,
                                          payoutDays: e.target.value,
                                          // starting a countdown implies a cycle start date
                                          payoutResetAt: accountDetails[accountName]?.payoutResetAt || localDateKey()
                                        };
                                        setAccountDetails(updated);
                                        localStorage.setItem('accountDetails', JSON.stringify(updated));
                                      }}
                                      onClick={(e) => e.stopPropagation()}
                                      placeholder="e.g., 14"
                                      style={{
                                        width: '100%',
                                        background: 'var(--bg-secondary)',
                                        color: 'var(--text-primary)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        padding: '10px 12px',
                                        fontSize: '14px',
                                        fontFamily: 'inherit'
                                      }}
                                    />
                                    {accountDetails[accountName]?.payoutDays && (() => {
                                      const resetAt = accountDetails[accountName]?.payoutResetAt;
                                      const elapsed = resetAt ? Math.floor((Date.now() - new Date(resetAt + 'T00:00:00')) / 86400000) : 0;
                                      const left = Math.max(0, Number(accountDetails[accountName].payoutDays) - elapsed);
                                      return (
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
                                          <span style={{ fontSize: '12px', color: left === 0 ? 'var(--accent-success)' : 'var(--text-secondary)' }}>
                                            {left === 0 ? '✓ Payout eligible' : `${left} day${left === 1 ? '' : 's'} until payout`}
                                            <span style={{ color: 'var(--text-muted)' }}> · cycle started {resetAt}</span>
                                          </span>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              const updated = { ...accountDetails };
                                              updated[accountName] = { ...details, payoutResetAt: localDateKey() };
                                              setAccountDetails(updated);
                                              localStorage.setItem('accountDetails', JSON.stringify(updated));
                                            }}
                                            title="Click after taking a payout — restarts the countdown from today"
                                            style={{
                                              background: 'transparent',
                                              border: '1px solid var(--border-color)',
                                              color: 'var(--text-secondary)',
                                              borderRadius: '6px',
                                              padding: '4px 10px',
                                              fontSize: '11px',
                                              fontWeight: 500
                                            }}
                                          >
                                            Took a payout — reset
                                          </button>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                )}

                                {(accountDetails[accountName]?.type || details.type) === 'EVAL' && (
                                  <div>
                                    <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '500' }}>Profit Target ($)</label>
                                    <input
                                      type="number"
                                      value={accountDetails[accountName]?.profitTarget || ''}
                                      onChange={(e) => {
                                        const updated = { ...accountDetails };
                                        updated[accountName] = { ...details, profitTarget: e.target.value };
                                        setAccountDetails(updated);
                                        localStorage.setItem('accountDetails', JSON.stringify(updated));
                                      }}
                                      onClick={(e) => e.stopPropagation()}
                                      placeholder="e.g., 5000"
                                      style={{
                                        width: '100%',
                                        background: 'var(--bg-secondary)',
                                        color: 'var(--text-primary)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        padding: '10px 12px',
                                        fontSize: '14px',
                                        fontFamily: 'inherit'
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* Add New Account */}
                      <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border-color)' }}>
                        <h4 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '12px' }}>Add New Account</h4>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input
                            type="text"
                            value={newAccountName}
                            onChange={(e) => setNewAccountName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && addAccount()}
                            placeholder="Account name"
                            style={{
                              flex: 1,
                              background: 'var(--bg-tertiary)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '6px',
                              padding: '10px 12px',
                              fontSize: '14px',
                              fontFamily: 'inherit'
                            }}
                          />
                          <button
                            onClick={addAccount}
                            style={{
                              padding: '10px 20px',
                              background: 'var(--accent-primary)',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontWeight: '500',
                              fontSize: '14px'
                            }}
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Patterns Tab - NEW */}
                {activeSettingsTab === 'patterns' && (
                  <div style={{ maxWidth: '700px' }}>
                    <div style={{ background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '6px', padding: '12px', marginBottom: '24px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <Icon as={Info} size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <div>Add your own confluences below. These are the setups you tag on each trade, so the app can track which ones actually work for you.</div>
                    </div>

                    <div style={{ marginBottom: '28px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', marginBottom: '16px' }}>Add Custom Confluence</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <input
                          type="text"
                          value={newPatternName}
                          onChange={(e) => setNewPatternName(e.target.value)}
                          placeholder="Confluence name (e.g., London open sweep)"
                          style={{
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            padding: '12px 16px',
                            fontSize: '14px',
                            fontFamily: 'inherit'
                          }}
                        />
                        <textarea
                          value={newPatternDesc}
                          onChange={(e) => setNewPatternDesc(e.target.value)}
                          placeholder="Description (optional): What makes this confluence work for you?"
                          rows="3"
                          style={{
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            padding: '12px 16px',
                            fontSize: '14px',
                            fontFamily: 'inherit',
                            resize: 'vertical'
                          }}
                        />
                        <button
                          onClick={addPattern}
                          style={{
                            padding: '12px 24px',
                            background: 'var(--accent-primary)',
                            color: 'white',
                            border: '1px solid var(--accent-primary)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '14px'
                          }}
                        >
                          Add Confluence
                        </button>
                      </div>
                    </div>

                    {customPatterns.length > 0 && (
                      <div>
                        <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', marginBottom: '16px' }}>Your Custom Patterns</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {customPatterns.map((pattern) => (
                            <div
                              key={pattern.id}
                              style={{
                                padding: '16px',
                                background: 'var(--bg-tertiary)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '6px'
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                                <div>
                                  <h4 style={{ color: 'var(--text-primary)', margin: '0 0 4px 0', fontSize: '14px', fontWeight: '500' }}>
                                    {pattern.name}
                                  </h4>
                                  <p style={{ color: 'var(--text-secondary)', fontSize: '12px', margin: 0, lineHeight: '1.5' }}>
                                    {pattern.description || 'No description'}
                                  </p>
                                  <span style={{ color: 'var(--text-tertiary)', fontSize: '11px' }}>Added {pattern.dateAdded}</span>
                                </div>
                                <button
                                  onClick={() => removePattern(pattern.id)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--accent-danger)',
                                    cursor: 'pointer',
                                    padding: '4px 8px',
                                    transition: 'all 0.15s ease',
                                    display: 'flex',
                                    alignItems: 'center'
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.background = 'rgba(239, 68, 68, 0.1)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.background = 'none';
                                  }}
                                  title="Delete"
                                >
                                  <Icon as={Trash} size={18} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Rules Tab */}
                {activeSettingsTab === 'rules' && (
                  <div style={{ maxWidth: '700px' }}>
                    <div style={{ background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '6px', padding: '12px', marginBottom: '24px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <Icon as={List} size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <div>Create your own rules to enforce discipline. Add 1-2 you actually enforce — quality over quantity.</div>
                    </div>

                    {/* Add New Rule Section */}
                    <div style={{ marginBottom: '28px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Icon as={Plus} size={18} /> Add New Rule
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <input
                          type="text"
                          value={newRuleName}
                          onChange={(e) => setNewRuleName(e.target.value)}
                          placeholder="Rule name (e.g., No trades after 2pm)"
                          style={{
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            padding: '12px 16px',
                            fontSize: '14px',
                            fontFamily: 'inherit'
                          }}
                        />
                        <textarea
                          value={newRuleDesc}
                          onChange={(e) => setNewRuleDesc(e.target.value)}
                          placeholder="Description (why is this rule important?)"
                          rows="3"
                          style={{
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            padding: '12px 16px',
                            fontSize: '14px',
                            fontFamily: 'inherit',
                            resize: 'vertical'
                          }}
                        />
                        <button
                          onClick={addRule}
                          style={{
                            padding: '12px 24px',
                            background: 'var(--accent-primary)',
                            color: 'white',
                            border: '1px solid var(--accent-primary)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '14px'
                          }}
                        >
                          Add Rule
                        </button>
                      </div>
                    </div>

                    {/* All Rules Section */}
                    <div>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Icon as={List} size={18} /> Your Rules ({allRules.length})
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {allRules.map((rule) => (
                          <div
                            key={rule.id}
                            style={{
                              padding: '16px',
                              background: 'var(--bg-tertiary)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '6px'
                            }}
                          >
                            {editingId === rule.id ? (
                              // Edit Mode
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <input
                                  type="text"
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  style={{
                                    background: 'var(--bg-secondary)',
                                    color: 'var(--text-primary)',
                                    border: '1px solid var(--accent-primary)',
                                    borderRadius: '6px',
                                    padding: '10px 12px',
                                    fontSize: '14px',
                                    fontFamily: 'inherit'
                                  }}
                                />
                                <textarea
                                  value={editDesc}
                                  onChange={(e) => setEditDesc(e.target.value)}
                                  rows="2"
                                  style={{
                                    background: 'var(--bg-secondary)',
                                    color: 'var(--text-primary)',
                                    border: '1px solid var(--accent-primary)',
                                    borderRadius: '6px',
                                    padding: '10px 12px',
                                    fontSize: '14px',
                                    fontFamily: 'inherit',
                                    resize: 'vertical'
                                  }}
                                />
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    onClick={saveEditRule}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      background: 'var(--accent-success)',
                                      color: 'white',
                                      border: 'none',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      fontWeight: '500',
                                      fontSize: '13px'
                                    }}
                                  >
                                    Save
                                  </button>
                                  <button
                                    onClick={cancelEditRule}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      background: 'var(--bg-secondary)',
                                      color: 'var(--text-primary)',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      fontWeight: '500',
                                      fontSize: '13px'
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              // View Mode
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                <div style={{ flex: 1 }}>
                                  <h4 style={{ color: 'var(--text-primary)', margin: '0 0 4px 0', fontSize: '14px', fontWeight: '500' }}>
                                    {rule.name}
                                  </h4>
                                  <p style={{ color: 'var(--text-secondary)', fontSize: '12px', margin: 0, lineHeight: '1.5' }}>
                                    {rule.description || 'No description'}
                                  </p>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', marginLeft: '12px' }}>
                                  <button
                                    onClick={() => startEditRule(rule)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: 'var(--accent-primary)',
                                      cursor: 'pointer',
                                      padding: '4px 8px',
                                      transition: 'all 0.15s ease',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                    onMouseEnter={(e) => {
                                      e.target.style.background = 'rgba(59, 130, 246, 0.1)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.target.style.background = 'none';
                                    }}
                                    title="Edit"
                                  >
                                    <Icon as={Edit} size={18} />
                                  </button>
                                  <button
                                    onClick={() => removeRule(rule.id)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: 'var(--accent-danger)',
                                      cursor: 'pointer',
                                      padding: '4px 8px',
                                      transition: 'all 0.15s ease',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                    onMouseEnter={(e) => {
                                      e.target.style.background = 'rgba(239, 68, 68, 0.1)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.target.style.background = 'none';
                                    }}
                                    title="Delete"
                                  >
                                    <Icon as={Trash} size={18} />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Data & Backup Tab */}
                {activeSettingsTab === 'data' && (
                  <div style={{ maxWidth: '700px' }}>
                    <div style={{ marginBottom: '24px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', marginBottom: '12px' }}>Data Backup</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.6', marginBottom: '16px' }}>
                        Your trading data is stored locally on your computer. Regular backups protect against data loss.
                      </p>
                    </div>

                    {/* Backup Status Card */}
                    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', marginBottom: '24px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Last Backup</div>
                          <div style={{ fontSize: '14px', color: 'var(--text-primary)', fontWeight: '500' }}>
                            {lastBackupTime ? lastBackupTime : 'No backups yet'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Data Status</div>
                          <div style={{ fontSize: '14px', color: 'var(--accent-success)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Icon as={CheckCircle} size={14} /> Secure
                          </div>
                        </div>
                      </div>

                      {backupMessage && (
                        <div style={{ fontSize: '12px', color: backupMessage.includes('✓') ? 'var(--accent-success)' : 'var(--accent-danger)', marginBottom: '12px', padding: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px' }}>
                          {backupMessage}
                        </div>
                      )}

                      <button
                        onClick={createBackup}
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          background: 'var(--accent-primary)',
                          color: 'white',
                          border: '1px solid var(--accent-primary)',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '500',
                          fontSize: '13px',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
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
                        <Icon as={Save} size={16} /> Backup Now
                      </button>
                    </div>

                    {/* What Gets Backed Up */}
                    <div style={{ marginBottom: '24px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '12px' }}>Backup Includes</h3>
                      <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '2' }}>
                        <li>✓ All logged trades</li>
                        <li>✓ Account configurations</li>
                        <li>✓ Custom patterns</li>
                        <li>✓ Trading rules</li>
                        <li>✓ UI preferences (theme, font)</li>
                        <li>✓ Goal settings</li>
                      </ul>
                    </div>

                    {/* Storage Info */}
                    <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '12px', fontWeight: '500', marginBottom: '8px', textTransform: 'uppercase' }}>Storage Details</h3>
                      <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '11px', lineHeight: '1.8' }}>
                        <li><strong>Location:</strong> Local app data folder</li>
                        <li><strong>Format:</strong> JSON (human-readable)</li>
                        <li><strong>Backup File:</strong> trading-journal-backup-YYYY-MM-DD.json</li>
                        <li><strong>Automatic:</strong> Manual backups (create as needed)</li>
                        <li><strong>Privacy:</strong> All data stays on your computer</li>
                      </ul>
                    </div>
                  </div>
                )}

                {/* Help Tab */}
                {activeSettingsTab === 'help' && (
                  <div style={{ maxWidth: '900px' }}>
                    {/* Report a bug / send feedback */}
                    <div style={{
                      marginBottom: '28px',
                      padding: '20px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px'
                    }}>
                      <h3 style={{
                        color: 'var(--text-primary)',
                        fontSize: '15px',
                        fontWeight: '500',
                        marginBottom: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        <Icon as={HelpCircle} size={18} /> Report a bug or send feedback
                      </h3>
                      <p style={{
                        color: 'var(--text-secondary)',
                        fontSize: '12px',
                        lineHeight: '1.6',
                        margin: '0 0 16px 0'
                      }}>
                        Goes straight to the developer. Your app version and OS are attached automatically.
                      </p>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <label style={{
                            fontSize: '12px',
                            color: 'var(--text-secondary)',
                            display: 'block',
                            marginBottom: '6px',
                            fontWeight: '500'
                          }}>Type</label>
                          <Dropdown
                            value={feedbackType}
                            onChange={setFeedbackType}
                            options={[
                              { value: 'bug', label: 'Bug report' },
                              { value: 'feedback', label: 'General feedback' },
                              { value: 'idea', label: 'Feature idea' }
                            ]}
                            fullWidth
                          />
                        </div>

                        <input
                          type="text"
                          value={feedbackTitle}
                          onChange={(e) => setFeedbackTitle(e.target.value)}
                          placeholder="Short summary (e.g., 'Stop loss field resets when I switch tabs')"
                          maxLength={200}
                          style={{
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            padding: '10px 12px',
                            fontSize: '13px',
                            fontFamily: 'inherit'
                          }}
                        />

                        <textarea
                          value={feedbackBody}
                          onChange={(e) => setFeedbackBody(e.target.value)}
                          placeholder="What happened? What were you expecting? Steps to reproduce if it's a bug."
                          rows="4"
                          style={{
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            padding: '10px 12px',
                            fontSize: '13px',
                            fontFamily: 'inherit',
                            resize: 'vertical',
                            lineHeight: '1.5'
                          }}
                        />

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <button
                            onClick={submitFeedback}
                            disabled={feedbackStatus === 'submitting'}
                            style={{
                              padding: '10px 20px',
                              background: feedbackStatus === 'submitting' ? 'var(--bg-tertiary)' : 'var(--accent-primary)',
                              color: 'white',
                              border: '1px solid var(--accent-primary)',
                              borderRadius: '6px',
                              cursor: feedbackStatus === 'submitting' ? 'not-allowed' : 'pointer',
                              fontWeight: '500',
                              fontSize: '13px',
                              opacity: feedbackStatus === 'submitting' ? 0.6 : 1,
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {feedbackStatus === 'submitting' ? 'Sending…' : 'Send'}
                          </button>

                          {feedbackStatus === 'success' && (
                            <span style={{
                              fontSize: '12px',
                              color: 'var(--accent-success)',
                              fontWeight: '500',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}>
                              <Icon as={CheckCircle} size={14} /> Thanks — got it.
                            </span>
                          )}
                          {feedbackStatus === 'error' && (
                            <span style={{
                              fontSize: '12px',
                              color: 'var(--accent-danger)',
                              fontWeight: '500'
                            }}>
                              {feedbackError}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                      <div>
                        <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icon as={FileText} size={16} /> Log Trade
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.6', marginBottom: '16px' }}>
                          Record your trades using the 7-slide form: date/time, patterns, entry, risk management, exit, screenshot, and psychology. You can attach chart screenshots to trades for reference.
                        </p>

                        <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icon as={HelpCircle} size={16} /> Keyboard Shortcuts
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.6', marginBottom: '16px' }}>
                          <strong>Ctrl+L</strong> (Log Trade), <strong>Ctrl+D</strong> (Dashboard), <strong>Ctrl+G</strong> (Goals). Use <strong>Cmd</strong> on Mac.
                        </p>

                        <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icon as={ChartBar} size={16} /> Dashboard
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.6', marginBottom: '16px' }}>
                          View statistics, win rate trends, P&L curve, and pattern performance. Export as CSV or JSON backup for data analysis.
                        </p>
                      </div>

                      <div>
                        <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icon as={Target} size={16} /> Confluences
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.6', marginBottom: '16px' }}>
                          Define your own confluences in the Confluences tab. Track which ones work best for you with detailed analytics.
                        </p>

                        <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icon as={Briefcase} size={16} /> Accounts
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.6', marginBottom: '16px' }}>
                          Manage multiple trading accounts (Live, Demo, Paper, etc). Switch accounts when logging trades to track performance separately.
                        </p>

                        <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icon as={Target} size={16} /> Goals
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.6' }}>
                          Set daily and weekly goals. Track progress and maintain discipline with goal-based performance tracking.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* About Tab */}
                {activeSettingsTab === 'about' && (
                  <div style={{ maxWidth: '700px' }}>
                    <div style={{ marginBottom: '24px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '500', marginBottom: '8px' }}>
                        Propel
                      </h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>
                        <strong>Version {getAppVersion()}</strong>
                      </p>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.6', marginBottom: '16px' }}>
                        Professional trading analysis with pattern recognition, rule compliance auditing, and AI-powered insights to optimize your trading edge.
                      </p>
                    </div>

                    <div style={{ marginBottom: '24px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '12px' }}>Features</h3>
                      <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '2' }}>
                        <li>7-slide trade logger with chart screenshots</li>
                        <li>Custom confluence management</li>
                        <li>Rule compliance auditing</li>
                        <li>Advanced analytics & charts</li>
                        <li>Confluence decay warnings & combos</li>
                        <li>Monthly stats breakdown</li>
                        <li>Trade export (CSV/JSON backup)</li>
                        <li>Keyboard shortcuts</li>
                        <li>AI trade analysis (optional)</li>
                        <li>Dark/light theme & 5 fonts</li>
                        <li>Multiple trading accounts</li>
                      </ul>
                    </div>

                    <div style={{ marginBottom: '24px' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', marginBottom: '12px' }}>Data Management</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.6', marginBottom: '16px' }}>
                        Trades sync to your account via Supabase (encrypted in transit, isolated per user by Row Level Security). Insights are computed locally in the app — never on a server. Export your data anytime.
                      </p>

                      {/* Export Options */}
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                        <button
                          onClick={() => {
                            const trades = JSON.parse(localStorage.getItem('trades')) || [];
                            ExportUtils.exportTradesAsCSV(trades);
                          }}
                          style={{
                            flex: 1,
                            padding: '12px 16px',
                            background: 'var(--accent-primary)',
                            color: 'white',
                            border: '1px solid var(--accent-primary)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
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
                          title="Export trades as CSV file"
                          style={{
                            flex: 1,
                            padding: '12px 16px',
                            background: 'var(--accent-primary)',
                            color: 'white',
                            border: '1px solid var(--accent-primary)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '13px',
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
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
                          <Icon as={Download} size={16} /> Export CSV
                        </button>
                        <button
                          onClick={() => {
                            const trades = JSON.parse(localStorage.getItem('trades')) || [];
                            const patterns = JSON.parse(localStorage.getItem('customPatterns')) || [];
                            const rules = JSON.parse(localStorage.getItem('tradingRules')) || [];
                            const accounts = JSON.parse(localStorage.getItem('tradingAccounts')) || [];
                            ExportUtils.exportAsJSON({
                              trades,
                              patterns,
                              rules,
                              accounts,
                              customPatterns: patterns
                            });
                          }}
                          style={{
                            flex: 1,
                            padding: '12px 16px',
                            background: 'var(--accent-primary)',
                            color: 'white',
                            border: '1px solid var(--accent-primary)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '13px',
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.background = 'var(--accent-hover)';
                            e.target.style.borderColor = 'var(--accent-hover)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.background = 'var(--accent-primary)';
                            e.target.style.borderColor = 'var(--accent-primary)';
                          }}
                          title="Export complete backup as JSON"
                        >
                          <Icon as={Save} size={16} /> Export Backup
                        </button>
                      </div>

                      {/* Danger Zone */}
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '12px', fontWeight: '500', color: 'var(--accent-danger)' }}>
                          ⚠️ Danger Zone
                        </p>
                        <button
                          onClick={() => {
                            setConfirmModal({
                              visible: true,
                              title: 'Delete ALL data?',
                              message: 'This will permanently delete all trades, patterns, rules, and settings. This cannot be undone.',
                              onConfirm: async () => {
                                // Delete from Supabase FIRST — otherwise hydrateFromCloud
                                // repopulates localStorage on reload and the button appears
                                // to do nothing. RLS enforces user scope, but we filter
                                // by user_id explicitly too as a belt-and-braces guard.
                                try {
                                  if (user?.id) {
                                    const uid = user.id;
                                    const results = await Promise.all([
                                      supabase.from('trades').delete().eq('user_id', uid),
                                      supabase.from('patterns').delete().eq('user_id', uid),
                                      supabase.from('rules').delete().eq('user_id', uid),
                                      supabase.from('accounts').delete().eq('user_id', uid)
                                    ]);
                                    const failed = results.find((r) => r.error);
                                    if (failed) throw failed.error;
                                  }
                                  localStorage.clear();
                                  setConfirmModal({ visible: false, title: '', message: '', onConfirm: null });
                                  window.location.reload();
                                } catch (err) {
                                  // eslint-disable-next-line no-console
                                  console.error('[settings] clear all failed:', err);
                                  window.alert('Failed to clear cloud data: ' + (err?.message || err));
                                  setConfirmModal({ visible: false, title: '', message: '', onConfirm: null });
                                }
                              }
                            });
                          }}
                          style={{
                            width: '100%',
                            padding: '12px 16px',
                            background: 'var(--accent-danger)',
                            color: 'white',
                            border: '1px solid var(--accent-danger)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '13px',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.background = '#dc2626';
                            e.target.style.borderColor = '#dc2626';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.background = 'var(--accent-danger)';
                            e.target.style.borderColor = 'var(--accent-danger)';
                          }}
                        >
                          <Icon as={Trash} size={14} style={{ marginRight: '6px' }} /> Clear All Data
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal.visible && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.55)',
            
            
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000
          }}
          onClick={() => setConfirmModal({ visible: false, title: '', message: '', onConfirm: null })}
        >
          <div
            style={{
              background: 'var(--surface-elevated)',
              
              
              border: '1px solid var(--border-color)',
              borderRadius: '14px',
              padding: '24px',
              maxWidth: '420px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '500', margin: '0 0 12px 0' }}>
              {confirmModal.title}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', margin: '0 0 24px 0' }}>
              {confirmModal.message}
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setConfirmModal({ visible: false, title: '', message: '', onConfirm: null })}
                style={{
                  padding: '10px 16px',
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '13px',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = 'var(--border-color)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'var(--bg-tertiary)';
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (confirmModal.onConfirm) confirmModal.onConfirm();
                }}
                style={{
                  padding: '10px 16px',
                  background: 'var(--accent-danger)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '13px',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#dc2626';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'var(--accent-danger)';
                }}
              >
                Delete All
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Settings;
