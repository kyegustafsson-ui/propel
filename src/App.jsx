import React, { useState, useEffect, lazy, Suspense } from 'react';
import './App.css';
import TradeLoggerSlides from './components/TradeLoggerSlides';
// PERF #4: lazy-load every tab except the default Log Trade view so the cold
// start doesn't pay the parse + render cost for dashboards/profiles/charts
// that may never be opened in a given session.
const Dashboard = lazy(() => import('./components/Dashboard'));
const TraderProfile = lazy(() => import('./components/TraderProfile'));
const VisualData = lazy(() => import('./components/VisualData'));
const GoalTracker = lazy(() => import('./components/GoalTracker'));
const WeeklyGoals = lazy(() => import('./components/WeeklyGoals'));
const Consistency = lazy(() => import('./components/Consistency'));
const Settings = lazy(() => import('./components/Settings'));
import UpdateBanner from './components/UpdateBanner';
import ConnectionStatus from './components/ConnectionStatus';
import OfflineLogger from './components/OfflineLogger';
import { useConnectionStatus } from './hooks/useConnectionStatus';
import ErrorBoundary from './components/ErrorBoundary';
import ErrorModal from './components/ErrorModal';
import Icon from './components/Icon';
import { FileText, ChartBar, TrendUp, Target, Circle, Brain, Gear, ShieldCheck } from 'phosphor-react';
import RulesEngine from './utils/rulesEngine';
import useError from './hooks/useError';
import { ThemeProvider } from './ThemeContext';
import { useAuth } from './contexts/AuthContext';
import Auth from './components/Auth';
import useAdmin from './hooks/useAdmin';
import LockedScreen from './components/LockedScreen';
const Admin = lazy(() => import('./components/Admin'));
import './utils/localStorageAPI';
import { activateSupabaseAPI } from './utils/supabaseAPI';
import useFirstLoginMigration from './hooks/useFirstLoginMigration';
import { enablePreferencesSync, hydrateFromCloud } from './utils/preferencesSync';

function App() {
  const { user, loading } = useAuth();
  const [hydrated, setHydrated] = useState(!user);

  // Synchronously bind Supabase as the data backend BEFORE AppContent mounts,
  // so its first loadData() hits the cloud, not localStorage. Idempotent.
  if (user) activateSupabaseAPI();

  // After login: hydrate localStorage with cloud preferences, then enable the
  // dual-write proxy so subsequent local writes are mirrored to Supabase.
  // Pull THEN enable so the hydrate writes don't bounce back to the cloud.
  useEffect(() => {
    if (!user) { setHydrated(false); return; }
    let cancelled = false;
    (async () => {
      await hydrateFromCloud();
      if (cancelled) return;
      enablePreferencesSync();
      setHydrated(true);
    })();
    return () => { cancelled = true; };
  }, [user]);

  // First-login uploader — runs once per user when they have local data to migrate
  const migration = useFirstLoginMigration(user);

  if (loading) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(180deg, #0a1736 0%, #050a1c 18%, #000000 50%)',
        color: 'rgba(255, 255, 255, 0.7)', fontFamily: "'Inter', system-ui, sans-serif", fontSize: '14px'
      }}>Loading…</div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  // Block on hydrate so AppContent doesn't render with stale localStorage from
  // a previous user's session before cloud data lands.
  if (!hydrated) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(180deg, #0a1736 0%, #050a1c 18%, #000000 50%)',
        color: 'rgba(255, 255, 255, 0.7)', fontFamily: "'Inter', system-ui, sans-serif", fontSize: '14px'
      }}>Syncing your account…</div>
    );
  }

  // While we're checking for / uploading local data, block the main app so the
  // user doesn't see an empty dashboard before their data appears.
  if (migration.status === 'checking' || migration.status === 'uploading') {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(180deg, #0a1736 0%, #050a1c 18%, #000000 50%)',
        color: '#ffffff', fontFamily: "'Inter', system-ui, sans-serif", gap: '12px'
      }}>
        <div style={{ fontSize: '15px', fontWeight: 600 }}>
          {migration.status === 'checking' ? 'Checking for local data…' : 'Uploading your local data to the cloud…'}
        </div>
        <div style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.6)' }}>One-time only. Hang tight.</div>
      </div>
    );
  }

  return <AppContent />;
}

function AppContent() {
  // Single connection-status owner — passed to ConnectionStatus badge AND used
  // to gate the Log Trade view so users don't fill out 7 slides only to fail.
  const connection = useConnectionStatus();
  const { user } = useAuth();
  const admin = useAdmin(user);

  // Locked-account gate. Replaces the whole app with the lock screen so a
  // locked user can't trade, can't see their dashboard, can only sign out.
  // Admin flips is_locked back via the Admin → Users panel to restore access.
  if (admin.isLocked) {
    return <LockedScreen reason={admin.profile?.locked_reason} />;
  }
  const [activeTab, setActiveTab] = useState('logger');
  const [goalsSubTab, setGoalsSubTab] = useState('daily');
  const [trades, setTrades] = useState([]);
  const [patterns, setPatterns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const { error: errorState, clearError } = useError();
  const [notification, setNotification] = useState(null);
  const [accounts, setAccounts] = useState(() =>
    JSON.parse(localStorage.getItem('tradingAccounts')) || []
  );
  const [activeAccount, setActiveAccount] = useState(() => localStorage.getItem('activeAccount') || '__ALL__');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Close account dropdown on click outside / escape
  useEffect(() => {
    if (!accountMenuOpen) return;
    const onClick = (e) => {
      if (!e.target.closest || !e.target.closest('[data-account-dropdown]')) {
        setAccountMenuOpen(false);
      }
    };
    const onKey = (e) => { if (e.key === 'Escape') setAccountMenuOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [accountMenuOpen]);

  // Trades filtered by active account selection
  const accountFilteredTrades = activeAccount === '__ALL__'
    ? trades
    : trades.filter((t) => t.account === activeAccount);

  // Real trades exclude hindsight/missed-setup logs (used in stats everywhere)
  const filteredTrades = accountFilteredTrades.filter((t) => !t.missed);
  // Missed (hindsight) trades — surfaced only in the Dashboard "Missed" tab
  const missedTrades = accountFilteredTrades.filter((t) => t.missed);

  // Stats filtered for current account scope (lightweight recomputation from filteredTrades)
  const scopedStats = (() => {
    if (activeAccount === '__ALL__') {
      // Even on All Accounts, exclude missed from the precomputed stats
      const realCount = trades.filter((t) => !t.missed).length;
      if (realCount === filteredTrades.length) return stats;
      // fall through to recompute below
    }
    const total = filteredTrades.length;
    const wins = filteredTrades.filter((t) => t.result === 'WIN').length;
    const losses = filteredTrades.filter((t) => t.result === 'LOSS').length;
    return {
      ...(stats || {}),
      totalTrades: total,
      wins,
      losses,
      winRate: total ? Math.round((wins / total) * 100) : 0
    };
  })();

  useEffect(() => {
    loadData();

    // Auto-backup on app startup
    const createAutoBackup = () => {
      try {
        const trades = JSON.parse(localStorage.getItem('trading_app_trades')) || [];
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
          version: '1.2.3'
        };

        // Store in localStorage for recovery reference
        localStorage.setItem('lastAutoBackup', JSON.stringify(backup));
        localStorage.setItem('lastBackupTime', new Date().toLocaleString());
      } catch (error) {
        console.error('Auto-backup failed:', error);
      }
    };

    createAutoBackup();

    // On startup: if data is missing, restore from the newest disk backup
    // before falling back to seeded sample trades.
    (async () => {
      try {
        const existingTrades = JSON.parse(localStorage.getItem('trading_app_trades')) || [];
        if (existingTrades.length === 0) {
          let restored = false;
          if (window.electron && window.electron.backup && window.electron.backup.latest) {
            try {
              const res = await window.electron.backup.latest();
              const d = res && res.success ? res.data : null;
              if (d && Array.isArray(d.trades) && d.trades.length) {
                localStorage.setItem('trading_app_trades', JSON.stringify(d.trades));
                if (d.patterns) localStorage.setItem('customPatterns', JSON.stringify(d.patterns));
                if (d.rules) localStorage.setItem('tradingRules', JSON.stringify(d.rules));
                if (d.accounts) localStorage.setItem('tradingAccounts', JSON.stringify(d.accounts));
                if (d.accountDetails) localStorage.setItem('accountDetails', JSON.stringify(d.accountDetails));
                if (d.goals) localStorage.setItem('trading_app_goals', JSON.stringify(d.goals));
                restored = true;
                console.log('Restored trades from disk backup.');
              }
            } catch (e) {
              console.error('Backup restore failed:', e);
            }
          }
          // New users start with an empty trades list — no fake sample data.
          // (Previously seeded 10 sample trades from makeSampleTrades(10) here;
          // pre-cloud-sync behavior, killed 2026-08 because new signups were
          // seeing fake trades on first launch.)
          loadData();
        }
      } catch (initErr) {
        console.error('Startup data init failed:', initErr);
      }
    })();
    // PERF #1: removed setInterval(loadData, 5000). It refetched all trades
    // every 5 seconds forever — wasted bandwidth, CPU, battery. Now we reload
    // only on:
    //   - app startup (the loadData() above)
    //   - after writes (handleTradeLocked / handleDeleteTrade already call it)
    //   - window regaining focus (in case another device added a trade)
    const onFocus = () => loadData();
    window.addEventListener('focus', onFocus);

    // Keyboard shortcuts
    const handleKeyPress = (e) => {
      // Ctrl+L or Cmd+L = Log Trade
      if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
        e.preventDefault();
        setActiveTab('logger');
      }
      // Ctrl+D or Cmd+D = Dashboard
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        setActiveTab('dashboard');
      }
      // Ctrl+G or Cmd+G = Goals
      if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
        e.preventDefault();
        setActiveTab('goals');
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, []);

  const gatherData = () => ({
    timestamp: new Date().toISOString(),
    trades: JSON.parse(localStorage.getItem('trading_app_trades')) || [],
    patterns: JSON.parse(localStorage.getItem('customPatterns')) || [],
    rules: JSON.parse(localStorage.getItem('tradingRules')) || [],
    accounts: JSON.parse(localStorage.getItem('tradingAccounts')) || [],
    accountDetails: JSON.parse(localStorage.getItem('accountDetails')) || {},
    goals: JSON.parse(localStorage.getItem('trading_app_goals')) || [],
    version: '1.5.0'
  });

  const saveBackup = () => {
    try {
      if (window.electron && window.electron.backup && window.electron.backup.save) {
        window.electron.backup.save(gatherData());
      }
    } catch (e) {
      console.error('Backup save failed:', e);
    }
  };

  const loadData = async () => {
    try {
      const tradeList = await window.tradingAPI.getTrades();
      const patternList = await window.tradingAPI.getPatterns();
      const accountStats = await window.tradingAPI.getAccountStats();
      const accountList = JSON.parse(localStorage.getItem('tradingAccounts')) || [];

      setTrades(tradeList || []);
      setPatterns(patternList || []);
      setStats(accountStats || {});
      setAccounts(accountList);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const handleTradeLocked = async (tradeData) => {
    setLoading(true);
    try {
      const violations = RulesEngine.auditTrade(tradeData);
      const enhancedTradeData = { ...tradeData, violations };

      const logResult = await window.tradingAPI.logTrade(enhancedTradeData);
      if (logResult.success) {
        const syncResult = await window.tradingAPI.syncToMemory(enhancedTradeData);
        if (syncResult.success) {
          setNotification({ type: 'success', message: '✓ Trade logged and synced to memory!' });
          setTimeout(() => setNotification(null), 3000);
          await loadData();
        saveBackup();
        } else {
          setNotification({ type: 'error', message: 'Trade logged but failed to sync: ' + syncResult.error });
        }
      } else {
        setNotification({ type: 'error', message: 'Failed to log trade: ' + logResult.error });
      }
    } catch (error) {
      setNotification({ type: 'error', message: 'Error: ' + error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTrade = async (tradeId) => {
    try {
      const result = await window.tradingAPI.deleteTrade(tradeId);
      if (result.success) {
        await loadData();
        saveBackup();
      } else {
        setNotification({ type: 'error', message: 'Failed to delete trade: ' + result.error });
      }
    } catch (error) {
      setNotification({ type: 'error', message: 'Error: ' + error.message });
    }
  };

  // v1.9: edit an existing trade — returns true on success so the modal can close
  const handleUpdateTrade = async (tradeId, updates) => {
    try {
      const result = await window.tradingAPI.updateTrade(tradeId, updates);
      if (result.success) {
        await loadData();
        saveBackup();
        setNotification({ type: 'success', message: '✓ Trade updated' });
        setTimeout(() => setNotification(null), 3000);
        return true;
      }
      setNotification({ type: 'error', message: 'Failed to update trade: ' + result.error });
      return false;
    } catch (error) {
      setNotification({ type: 'error', message: 'Error: ' + error.message });
      return false;
    }
  };

  const switchAccount = (name) => {
    const reordered = [name, ...accounts.filter((a) => a !== name)];
    setAccounts(reordered);
    localStorage.setItem('tradingAccounts', JSON.stringify(reordered));
    loadData();
  };

  // v1.9 editorial layout: sidebar (and its drag-resize) replaced by top nav.
  // Restore from git history (redesign-flat branch, pre-topnav) if ever needed.
  const NAV_TABS = [
    ['logger', 'Log trade'],
    ['dashboard', 'Dashboard'],
    ['profile', 'Profile'],
    ['visual', 'Visual data'],
    ['consistency', 'Consistency'],
    ['goals', 'Goals']
  ];

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ErrorModal
          isOpen={errorState.isOpen}
          title={errorState.title}
          message={errorState.message}
          error={errorState.error}
          onClose={clearError}
          onRetry={errorState.onRetry}
        />
        <Suspense fallback={null}>
          <Settings />
        </Suspense>
        <UpdateBanner />
        {notification && (
          <div style={{
            position: 'fixed',
            top: '76px',
            right: '20px',
            zIndex: 9999,
            padding: '12px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            animation: 'slideIn 0.3s ease',
            background: notification.type === 'success' ? 'var(--accent-success)' : 'var(--accent-danger)',
            color: 'white',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
          }}>
            {notification.message}
          </div>
        )}
        <style>{`
          @keyframes slideIn {
            from {
              transform: translateX(400px);
              opacity: 0;
            }
            to {
              transform: translateX(0);
              opacity: 1;
            }
          }
        `}</style>
        <div className="container container-topnav">
        <header className="topnav">
          <div className="topnav-brand">
            <h2 style={{
              display: 'inline-flex',
              alignItems: 'baseline',
              fontSize: '20px',
              fontWeight: '700',
              color: 'var(--text-primary)',
              letterSpacing: '-0.8px',
              fontFamily: "'Inter', system-ui, sans-serif",
              lineHeight: 1,
              margin: 0
            }}>
              <span style={{ color: 'var(--accent-primary)' }}>prop</span>
              <span>el</span>
              <span style={{ color: 'var(--accent-primary)' }}>.</span>
            </h2>
          </div>
          <nav className="topnav-tabs">
            {NAV_TABS.map(([key, label]) => (
              <button
                key={key}
                className={`topnav-tab${activeTab === key ? ' active' : ''}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            ))}
            {admin.isAdmin && (
              <button
                className={`topnav-tab${activeTab === 'admin' ? ' active' : ''}`}
                onClick={() => setActiveTab('admin')}
                title="Admin panel"
              >
                Admin
              </button>
            )}
          </nav>
          <div className="topnav-right">
            <span className="topnav-stats" title={`${stats?.totalTrades || 0} trades`}>
              <span style={{ color: 'var(--accent-success)' }}>{stats?.wins || 0}W</span>
              <span style={{ color: 'var(--text-tertiary)' }}> · {stats?.winRate || 0}%</span>
            </span>
            <ConnectionStatus status={connection.status} onRefresh={connection.refresh} />
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('propel-open-settings'))}
              title="Settings"
              className="icon-btn"
              style={{ width: '32px', height: '32px', borderRadius: '8px' }}
            >
              <Icon as={Gear} size={16} />
            </button>
          </div>
        </header>

      <div className="main-content">
        <div className="header">
          <h1>
            {activeTab === 'logger' && (
              <>
                <Icon as={FileText} size={24} style={{ marginRight: '8px' }} /> Trade Logger
              </>
            )}
            {activeTab === 'dashboard' && (
              <>
                <Icon as={ChartBar} size={24} style={{ marginRight: '8px' }} /> Performance Dashboard
              </>
            )}
            {activeTab === 'profile' && (
              <>
                <Icon as={Brain} size={24} style={{ marginRight: '8px' }} /> Trader Profile
              </>
            )}
            {activeTab === 'visual' && (
              <>
                <Icon as={TrendUp} size={24} style={{ marginRight: '8px' }} /> Visual Data
              </>
            )}
            {activeTab === 'consistency' && (
              <>
                <Icon as={Circle} size={24} style={{ marginRight: '8px' }} /> Consistency
              </>
            )}
            {activeTab === 'goals' && (
              <>
                <Icon as={Target} size={24} style={{ marginRight: '8px' }} /> {goalsSubTab === 'daily' ? 'Daily Goals' : 'Weekly Goals'}
              </>
            )}
            {activeTab === 'admin' && (
              <>
                <Icon as={ShieldCheck} size={24} style={{ marginRight: '8px' }} /> Admin
              </>
            )}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {accounts && accounts.length > 0 && (
              <div data-account-dropdown style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
                <span style={{ fontSize: '11px', fontWeight: '600', letterSpacing: '0.5px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Account</span>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  title="Active account"
                  style={{
                    background: 'var(--surface-card)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--surface-border)',
                    borderRadius: '10px',
                    padding: '8px 10px 8px 14px',
                    fontSize: '13px',
                    lineHeight: 1,
                    height: '36px',
                    minWidth: '150px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    transition: 'border-color 0.15s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--surface-border)'; }}
                >
                  <span>{activeAccount === '__ALL__' ? 'All Accounts' : activeAccount}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: accountMenuOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.15s ease' }}>
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                {accountMenuOpen && (
                  <div
                    role="menu"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      right: 0,
                      minWidth: '180px',
                      background: 'var(--surface-elevated)',
                      
                      
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '6px',
                      boxShadow: '0 12px 28px rgba(0, 0, 0, 0.35)',
                      zIndex: 200,
                      animation: 'fadeInDown 0.12s ease'
                    }}
                  >
                    <style>{`@keyframes fadeInDown { from { opacity: 0; transform: translateY(-4px) } to { opacity: 1; transform: translateY(0) } }`}</style>
                    {[{ value: '__ALL__', label: 'All Accounts' }, ...accounts.map((a) => ({ value: a, label: a }))].map((opt) => {
                      const isActive = activeAccount === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setActiveAccount(opt.value);
                            localStorage.setItem('activeAccount', opt.value);
                            if (opt.value !== '__ALL__') switchAccount(opt.value);
                            setAccountMenuOpen(false);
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
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                          onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--bg-tertiary)'; }}
                          onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="content">
          {/* PERF #4: one Suspense boundary covers every lazy-loaded tab.
              Fallback only shows on first visit per tab; subsequent visits
              are instant since the chunk is cached in memory. */}
          <Suspense fallback={<div style={{ padding: '40px', color: 'var(--text-secondary)', fontSize: '13px' }}>Loading…</div>}>
          {activeTab === 'logger' && (
            connection.isOnline
              ? <TradeLoggerSlides onTradeLocked={handleTradeLocked} isLoading={loading} accounts={accounts} />
              : <OfflineLogger status={connection.status} onRetry={connection.refresh} />
          )}
          {activeTab === 'dashboard' && (
            <Dashboard trades={filteredTrades} patterns={patterns} stats={scopedStats} onDeleteTrade={handleDeleteTrade} onUpdateTrade={handleUpdateTrade} missedTrades={missedTrades} />
          )}
          {activeTab === 'profile' && (
            <TraderProfile trades={filteredTrades} stats={scopedStats} />
          )}
          {activeTab === 'visual' && (
            <VisualData trades={filteredTrades} stats={scopedStats} />
          )}
          {activeTab === 'consistency' && (
            <Consistency trades={filteredTrades} />
          )}
          {activeTab === 'goals' && (
            <>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '0px' }}>
                <button
                  onClick={() => setGoalsSubTab('daily')}
                  style={{
                    flex: 0,
                    padding: '12px 16px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: goalsSubTab === 'daily' ? '2px solid var(--accent-primary)' : 'none',
                    color: goalsSubTab === 'daily' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontWeight: goalsSubTab === 'daily' ? '600' : '500',
                    fontSize: '14px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  Daily
                </button>
                <button
                  onClick={() => setGoalsSubTab('weekly')}
                  style={{
                    flex: 0,
                    padding: '12px 16px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: goalsSubTab === 'weekly' ? '2px solid var(--accent-primary)' : 'none',
                    color: goalsSubTab === 'weekly' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontWeight: goalsSubTab === 'weekly' ? '600' : '500',
                    fontSize: '14px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  Weekly
                </button>
              </div>
              {goalsSubTab === 'daily' && <GoalTracker trades={filteredTrades} stats={scopedStats} />}
              {goalsSubTab === 'weekly' && <WeeklyGoals />}
            </>
          )}
          {activeTab === 'admin' && admin.isAdmin && (
            <Admin />
          )}
          </Suspense>
        </div>
      </div>
    </div>
        </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
