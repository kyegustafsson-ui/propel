import React, { useState, useEffect } from 'react';
import './App.css';
import TradeLoggerSlides from './components/TradeLoggerSlides';
import Dashboard from './components/Dashboard';
import VisualData from './components/VisualData';
import GoalTracker from './components/GoalTracker';
import WeeklyGoals from './components/WeeklyGoals';
import Consistency from './components/Consistency';
import Settings from './components/Settings';
import ErrorBoundary from './components/ErrorBoundary';
import ErrorModal from './components/ErrorModal';
import Icon from './components/Icon';
import { FileText, ChartBar, TrendUp, Target, Circle } from 'phosphor-react';
import RulesEngine from './utils/rulesEngine';
import useError from './hooks/useError';
import { ThemeProvider } from './ThemeContext';
import './utils/localStorageAPI';

function App() {
  const [activeTab, setActiveTab] = useState('logger');
  const [goalsSubTab, setGoalsSubTab] = useState('daily');
  const [trades, setTrades] = useState([]);
  const [patterns, setPatterns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const { error: errorState, clearError } = useError();
  const [notification, setNotification] = useState(null);
  const [accounts, setAccounts] = useState(() =>
    JSON.parse(localStorage.getItem('tradingAccounts')) || ['XFA #2', 'XFA #1', 'EVAL', 'Demo']
  );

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

    // Clear any existing test trades on startup
    localStorage.removeItem('trading_app_trades');
    localStorage.removeItem('trading_app_stats');
    localStorage.removeItem('trading_app_patterns');
    const interval = setInterval(loadData, 5000);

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
      clearInterval(interval);
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, []);

  const loadData = async () => {
    try {
      const tradeList = await window.tradingAPI.getTrades();
      const patternList = await window.tradingAPI.getPatterns();
      const accountStats = await window.tradingAPI.getAccountStats();
      const accountList = JSON.parse(localStorage.getItem('tradingAccounts')) || ['XFA #2', 'XFA #1', 'EVAL', 'Demo'];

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
      } else {
        alert('Failed to delete trade: ' + result.error);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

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
        <Settings />
        {notification && (
          <div style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            padding: '16px 20px',
            borderRadius: '8px',
            fontSize: '14px',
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
        <div className="container">
        <div className="sidebar">
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>EdgeX</h2>
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>Trading Analysis</p>
          </div>

        <div className="sidebar-nav">
          <button
            className={activeTab === 'logger' ? 'active' : ''}
            onClick={() => setActiveTab('logger')}
          >
            <Icon as={FileText} size={18} /> Log Trade
          </button>
          <button
            className={activeTab === 'dashboard' ? 'active' : ''}
            onClick={() => setActiveTab('dashboard')}
          >
            <Icon as={ChartBar} size={18} /> Dashboard
          </button>
          <button
            className={activeTab === 'visual' ? 'active' : ''}
            onClick={() => setActiveTab('visual')}
          >
            <Icon as={TrendUp} size={18} /> Visual Data
          </button>
          <button
            className={activeTab === 'consistency' ? 'active' : ''}
            onClick={() => setActiveTab('consistency')}
          >
            <Icon as={Circle} size={18} /> Consistency
          </button>
          <button
            className={activeTab === 'goals' ? 'active' : ''}
            onClick={() => setActiveTab('goals')}
          >
            <Icon as={Target} size={18} /> Goals
          </button>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Stats</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--accent-success)', marginBottom: '4px' }}>
            {stats?.wins || 0}W
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
            {stats?.totalTrades || 0} trades | {stats?.winRate || 0}%
          </div>
        </div>
      </div>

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
          </h1>
        </div>

        <div className="content">
          {activeTab === 'logger' && (
            <TradeLoggerSlides onTradeLocked={handleTradeLocked} isLoading={loading} accounts={accounts} />
          )}
          {activeTab === 'dashboard' && (
            <Dashboard trades={trades} patterns={patterns} stats={stats} onDeleteTrade={handleDeleteTrade} />
          )}
          {activeTab === 'visual' && (
            <VisualData trades={trades} stats={stats} />
          )}
          {activeTab === 'consistency' && (
            <Consistency trades={trades} />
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
              {goalsSubTab === 'daily' && <GoalTracker trades={trades} stats={stats} />}
              {goalsSubTab === 'weekly' && <WeeklyGoals />}
            </>
          )}
        </div>
      </div>
    </div>
        </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
