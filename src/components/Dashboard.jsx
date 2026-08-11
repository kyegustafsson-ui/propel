import React, { useState, useEffect, useMemo } from 'react';
import Icon from './Icon';
import { Calendar, FileText, DownloadSimple, ChartBar, UploadSimple } from 'phosphor-react';
import RulesEngine from '../utils/rulesEngine';
import PatternInsights from './PatternInsights';
import TradeUtils from '../utils/tradeUtils';
import WidgetBoard from './WidgetBoard';
import { pnlOf } from '../utils/dashboardMetrics';

function Dashboard({ trades, patterns, stats, onDeleteTrade, onUpdateTrade, missedTrades = [] }) {
  const [selectedTrade, setSelectedTrade] = useState(null);
  // v1.9: trade editing + themed delete confirm
  const [editingTrade, setEditingTrade] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const startEdit = (trade) => {
    setEditForm({
      symbol: trade.symbol || '',
      date: trade.date || '',
      direction: trade.direction || 'Long',
      entryPrice: trade.entryPrice ?? '',
      exitPrice: trade.exitPrice ?? '',
      stopLoss: trade.stopLoss ?? '',
      takeProfit: trade.takeProfit ?? '',
      riskAmount: trade.riskAmount ?? '',
      riskReward: trade.riskReward ?? '',
      result: trade.result || 'PENDING',
      grade: trade.grade || 'A',
      emotion: trade.emotion || 'Calm',
      notes: trade.notes || ''
    });
    setEditingTrade(trade);
  };
  const [dashTab, setDashTab] = useState('overview');
  // v1.9: trades tab view mode — 'list' (table) or 'gallery' (screenshot cards)
  const [tradeView, setTradeView] = useState(() => localStorage.getItem('tradeView') || 'list');
  const switchTradeView = (v) => {
    setTradeView(v);
    localStorage.setItem('tradeView', v);
  };
  const [accountDetails] = useState(() => {
    const saved = localStorage.getItem('accountDetails');
    return saved ? JSON.parse(saved) : {};
  });

  const getWinRateBySetup = () => {
    const PATTERN_LIST = [...new Set(trades.flatMap(t => t.patterns || []))];
    const setupStats = {};

    PATTERN_LIST.forEach(pattern => {
      setupStats[pattern] = { total: 0, wins: 0 };
    });

    trades.forEach(trade => {
      if (trade.patterns && Array.isArray(trade.patterns)) {
        trade.patterns.forEach(pattern => {
          if (setupStats[pattern]) {
            setupStats[pattern].total++;
            if (trade.result === 'WIN') setupStats[pattern].wins++;
          }
        });
      }
    });

    return Object.entries(setupStats).map(([setup, data]) => ({
      setup,
      total: data.total,
      wins: data.wins,
      winRate: data.total > 0 ? (data.wins / data.total * 100).toFixed(0) : 0
    })).filter(s => s.total > 0).sort((a, b) => b.winRate - a.winRate);
  };

  const getRecentTrades = () => [...trades].sort((a, b) => new Date(b.date) - new Date(a.date));

  const calculateAvgRR = () => {
    if (trades.length === 0) return 0;
    const totalRR = trades.reduce((sum, trade) => {
      if (trade.riskReward) return sum + parseFloat(trade.riskReward);
      return sum;
    }, 0);
    return (totalRR / trades.length).toFixed(2);
  };

  const calculateProfitFactor = () => {
    if (trades.length === 0) return 0;
    const wins = trades.filter(t => t.result === 'WIN').length;
    const losses = trades.filter(t => t.result === 'LOSS').length;
    return losses === 0 ? (wins > 0 ? '∞' : '0.00') : (wins / losses).toFixed(2);
  };

  // Calculate account metrics from trades and account details
  const getCurrentAccount = () => {
    const accounts = JSON.parse(localStorage.getItem('tradingAccounts')) || [];
    return accounts[0] || '';
  };

  const getAccountMetrics = () => {
    const currentAccount = getCurrentAccount();
    const details = accountDetails[currentAccount] || {};

    // v1.9: unified on pnlOf — real prices when present, R:R estimate otherwise
    const profitLoss = trades.reduce((sum, trade) => sum + pnlOf(trade), 0);

    const accountSize = parseFloat(details.size || 0);
    const maxDrawdown = parseFloat(details.drawdown || 0);
    const currentBalance = accountSize + profitLoss;
    const currentDrawdown = Math.max(0, maxDrawdown - profitLoss);
    const drawdownPercent = accountSize > 0 ? ((currentDrawdown / accountSize) * 100).toFixed(1) : 0;

    return {
      accountName: currentAccount,
      accountType: details.type || 'EVAL',
      accountSize,
      maxDrawdown,
      currentDrawdown,
      drawdownPercent,
      profitLoss,
      currentBalance,
      consistencyRule: parseFloat(details.consistencyRule || 0)
    };
  };

  const getWinRateTrendData = () => {
    if (trades.length === 0) return [];
    const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let wins = 0, total = 0;
    return sorted.slice(-10).map(trade => {
      total++;
      if (trade.result === 'WIN') wins++;
      return {
        date: trade.date,
        winRate: parseFloat((wins / total * 100).toFixed(1))
      };
    });
  };

  // PERF #3: memoize derived data so the dashboard doesn't re-run sorts,
  // groupings, and metric calcs on every unrelated state change.
  // (Functions referenced here read only from `trades` / `accountDetails`,
  //  so those are the correct dependency keys.)
  const setupData = useMemo(() => getWinRateBySetup(), [trades]);
  const recentTrades = useMemo(() => getRecentTrades(), [trades]);
  const monthlyBreakdown = useMemo(() => TradeUtils.getTradesByMonth(trades), [trades]);
  const trendData = useMemo(() => getWinRateTrendData(), [trades]);
  const metrics = useMemo(() => getAccountMetrics(), [trades, accountDetails]);

  // Hero metrics (v1.4)
  const winRateNum = stats?.winRate ?? 0;
  const netPnl = metrics.profitLoss || 0;
  const winsDollar = trades
    .filter(t => t.result === 'WIN')
    .reduce((s, t) => s + pnlOf(t), 0);
  const lossesDollar = trades
    .filter(t => t.result === 'LOSS')
    .reduce((s, t) => s + Math.abs(pnlOf(t)), 0);
  const openCount = trades.filter(t => t.result === 'PENDING').length;
  const fmtMoney = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString()}`;

  return (
    <div>
      {/* Hero (v1.4) */}
      <div className="hero">
        <div className="hero-top">
          <div>
            <div className="hero-label">Win rate</div>
            <div className="hero-number">{winRateNum}%</div>
            <div
              className="hero-sub"
              style={{ color: netPnl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}
            >
              {netPnl >= 0 ? '+' : '-'}${Math.abs(Math.round(netPnl)).toLocaleString()} net P&amp;L
            </div>
          </div>
          <div className="hero-meta">
            <div>
              <div className="hero-meta-label">Account</div>
              <div className="hero-meta-value">{metrics.accountName}</div>
            </div>
            <div>
              <div className="hero-meta-label">Trades</div>
              <div className="hero-meta-value">{stats?.totalTrades || 0}</div>
            </div>
            <div>
              <div className="hero-meta-label">Profit factor</div>
              <div className="hero-meta-value">{calculateProfitFactor()}</div>
            </div>
            <div>
              <div className="hero-meta-label">Avg R:R</div>
              <div className="hero-meta-value">{calculateAvgRR()}</div>
            </div>
          </div>
        </div>
        <div className="seg-bar">
          <div style={{ flex: Math.max(winsDollar, 1) }}>
            <div className="hero-meta-label">Wins</div>
            <div className="pill pill-win" style={{ display: 'flex', width: '100%', justifyContent: 'center' }}>
              ✓ {fmtMoney(winsDollar)}
            </div>
          </div>
          <div style={{ flex: Math.max(lossesDollar, 1) }}>
            <div className="hero-meta-label">Losses</div>
            <div className="pill pill-loss" style={{ display: 'flex', width: '100%', justifyContent: 'center' }}>
              {fmtMoney(lossesDollar)}
            </div>
          </div>
          <div style={{ flex: 0.5 }}>
            <div className="hero-meta-label">Open</div>
            <div className="pill pill-open" style={{ display: 'flex', width: '100%', justifyContent: 'center' }}>
              {openCount}
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)' }}>
        <button
          onClick={() => setDashTab('overview')}
          style={{ padding: '12px 16px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '14px', borderBottom: dashTab === 'overview' ? '2px solid var(--accent-primary)' : '2px solid transparent', color: dashTab === 'overview' ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: dashTab === 'overview' ? '600' : '500' }}
        >
          Overview
        </button>
        <button
          onClick={() => setDashTab('trades')}
          style={{ padding: '12px 16px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '14px', borderBottom: dashTab === 'trades' ? '2px solid var(--accent-primary)' : '2px solid transparent', color: dashTab === 'trades' ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: dashTab === 'trades' ? '600' : '500' }}
        >
          Your Trades
        </button>
        <button
          onClick={() => setDashTab('monthly')}
          style={{ padding: '12px 16px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '14px', borderBottom: dashTab === 'monthly' ? '2px solid var(--accent-primary)' : '2px solid transparent', color: dashTab === 'monthly' ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: dashTab === 'monthly' ? '600' : '500' }}
        >
          Monthly Stats
        </button>
        <button
          onClick={() => setDashTab('missed')}
          style={{ padding: '12px 16px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '14px', borderBottom: dashTab === 'missed' ? '2px solid var(--accent-warning)' : '2px solid transparent', color: dashTab === 'missed' ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: dashTab === 'missed' ? '600' : '500', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          Missed {missedTrades.length > 0 && <span style={{ fontSize: '11px', padding: '2px 7px', borderRadius: '10px', background: 'var(--accent-warning)', color: '#1a1300', fontWeight: '500' }}>{missedTrades.length}</span>}
        </button>
      </div>

      {dashTab === 'overview' && (
        <>
      {/* Widget board (v1.4) */}
      <WidgetBoard trades={trades} showEquity={false} />

      {/* Account Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
        {/* Account Type */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
                 }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '500', letterSpacing: '0.5px' }}>
            Account Type
          </div>
          <div style={{ fontSize: '20px', fontWeight: '500', color: 'var(--accent-primary)', marginBottom: '8px' }}>
            {metrics.accountType}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {metrics.accountName}
          </div>
        </div>

        {/* Account Size */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
                 }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '500', letterSpacing: '0.5px' }}>
            Account Size
          </div>
          <div style={{ fontSize: '20px', fontWeight: '500', color: 'var(--text-primary)', marginBottom: '8px' }}>
            ${metrics.accountSize.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Total capital
          </div>
        </div>

        {/* Current Balance */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          
          borderLeft: metrics.profitLoss >= 0 ? '4px solid var(--accent-success)' : '4px solid var(--accent-danger)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '500', letterSpacing: '0.5px' }}>
            Current Balance
          </div>
          <div style={{ fontSize: '20px', fontWeight: '500', color: metrics.profitLoss >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)', marginBottom: '8px' }}>
            ${metrics.currentBalance.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {metrics.profitLoss >= 0 ? '+' : ''}{metrics.profitLoss.toFixed(2)} ({((metrics.profitLoss / metrics.accountSize) * 100).toFixed(1)}%)
          </div>
        </div>

        {/* Drawdown */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          
          borderLeft: parseFloat(metrics.drawdownPercent) > 50 ? '4px solid var(--accent-danger)' : '4px solid var(--accent-warning)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '500', letterSpacing: '0.5px' }}>
            Drawdown
          </div>
          <div style={{ fontSize: '20px', fontWeight: '500', color: parseFloat(metrics.drawdownPercent) > 50 ? 'var(--accent-danger)' : 'var(--accent-warning)', marginBottom: '8px' }}>
            {metrics.drawdownPercent}%
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            ${metrics.currentDrawdown.toLocaleString('en-US', { maximumFractionDigits: 0 })} remaining
          </div>
        </div>
      </div>

      {/* Key Metrics - Consolidated */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '28px' }}>
        {/* Win Rate */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
                 }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '500', letterSpacing: '0.5px' }}>
            Win Rate
          </div>
          <div style={{ fontSize: '36px', fontWeight: '500', color: 'var(--accent-success)', marginBottom: '8px' }}>
            {stats?.winRate || 0}%
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {stats?.wins || 0}W / {stats?.losses || 0}L ({stats?.totalTrades || 0} total)
          </div>
          {/* Simple win rate progress bar */}
          <div style={{ marginTop: '12px', background: 'var(--bg-tertiary)', borderRadius: '4px', height: '6px', overflow: 'hidden' }}>
            <div style={{ background: 'var(--accent-success)', height: '100%', width: `${stats?.winRate || 0}%`, transition: 'width 0.3s ease' }}></div>
          </div>
        </div>

        {/* Average R:R & Profit Factor */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
                 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>
                Avg R:R
              </div>
              <div style={{ fontSize: '28px', fontWeight: '500', color: 'var(--accent-blue)' }}>
                1:{calculateAvgRR()}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>
                Profit Factor
              </div>
              <div style={{ fontSize: '28px', fontWeight: '500', color: 'var(--text-primary)' }}>
                {calculateProfitFactor()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Export & Monthly Stats */}
      <div style={{ marginBottom: '28px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          onClick={() => TradeUtils.exportAsCSV(trades)}
          style={{
            flex: '1 1 auto',
            minWidth: '150px',
            padding: '12px 16px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '13px',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'var(--bg-tertiary)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'var(--bg-secondary)';
          }}
        >
          <Icon as={UploadSimple} size={14} style={{ marginRight: '6px' }} /> Export CSV
        </button>
        <button
          onClick={() => TradeUtils.exportAsJSON(trades, stats, {})}
          style={{
            flex: '1 1 auto',
            minWidth: '150px',
            padding: '12px 16px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '13px',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'var(--bg-tertiary)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'var(--bg-secondary)';
          }}
        >
          <Icon as={DownloadSimple} size={14} style={{ marginRight: '6px' }} /> Backup (JSON)
        </button>
      </div>

      {/* Top Performing Patterns - Quick View */}
      {(() => {
        const PATTERN_LIST = [...new Set(trades.flatMap(t => t.patterns || []))];
        const patternStats = PATTERN_LIST.map(pattern => {
          const tradesWithPattern = trades.filter(t => t.patterns && t.patterns.includes(pattern));
          const wins = tradesWithPattern.filter(t => t.result === 'WIN').length;
          const winRate = tradesWithPattern.length > 0 ? (wins / tradesWithPattern.length * 100).toFixed(0) : 0;
          return { pattern, total: tradesWithPattern.length, wins, winRate: parseFloat(winRate) };
        }).filter(p => p.total > 0).sort((a, b) => b.winRate - a.winRate);

        return patternStats.length > 0 ? (
          <div className="card" style={{ marginBottom: '28px', background: 'var(--bg-secondary)' }}>
            <div className="card-title"><Icon as={ChartBar} size={16} /> Your Best Confluences</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
              {patternStats.slice(0, 5).map((p, idx) => (
                <div key={p.pattern} style={{ padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '6px', borderLeft: '3px solid var(--accent-success)' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: '500' }}>
                    #{idx + 1} {p.pattern}
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '500', color: 'var(--accent-success)', marginBottom: '4px' }}>
                    {p.winRate}%
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {p.wins}W / {p.total} trades
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null;
      })()}

      {/* Pattern Insights - Advanced Analytics */}
      <div style={{ marginBottom: '28px' }}>
        <PatternInsights trades={trades} />
      </div>

        </>
      )}

      {dashTab === 'trades' && (
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div className="card-title" style={{ margin: 0 }}>Your Trades ({recentTrades.length})</div>
          <div style={{ display: 'flex', gap: '2px', background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '2px' }}>
            {[['list', 'List'], ['gallery', 'Gallery']].map(([v, label]) => (
              <button
                key={v}
                onClick={() => switchTradeView(v)}
                style={{
                  background: tradeView === v ? 'var(--bg-tertiary)' : 'transparent',
                  color: tradeView === v ? 'var(--text-primary)' : 'var(--text-tertiary)',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '4px 12px',
                  fontSize: '12px',
                  fontWeight: 500
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {recentTrades.length > 0 ? (
          tradeView === 'gallery' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
            {recentTrades.map((trade) => {
              const img = trade.imageUrl || trade.imagePreview;
              return (
                <div
                  key={trade.id}
                  onClick={() => setSelectedTrade(trade)}
                  style={{
                    background: 'var(--surface-card-2)',
                    border: '1px solid var(--surface-border)',
                    borderRadius: 'var(--radius-card)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-secondary)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--surface-border)'}
                >
                  {img ? (
                    <img
                      src={img}
                      alt="Trade chart"
                      style={{ width: '100%', height: '124px', objectFit: 'cover', display: 'block', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '124px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '11px' }}>
                      <Icon as={ChartBar} size={22} />
                    </div>
                  )}
                  <div style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {trade.symbol || trade.pair || trade.direction}
                      </span>
                      <span className={`badge badge-${trade.result === 'WIN' ? 'win' : trade.result === 'LOSS' ? 'loss' : 'pending'}`}>
                        {trade.result}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '3px' }}>
                      {trade.date}{trade.grade ? ` · Grade ${trade.grade}` : ''}
                    </div>
                    {trade.patterns && trade.patterns.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '7px' }}>
                        {trade.patterns.slice(0, 3).map((p) => (
                          <span key={p} style={{ fontSize: '9px', fontWeight: 500, padding: '2px 6px', borderRadius: '4px', background: 'rgba(96, 136, 251, 0.12)', color: 'var(--accent-primary)' }}>{p}</span>
                        ))}
                        {trade.patterns.length > 3 && (
                          <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>+{trade.patterns.length - 3}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ fontSize: '12px' }}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Symbol</th>
                  <th>Confluences</th>
                  <th>Direction</th>
                  <th>Entry</th>
                  <th>Exit</th>
                  <th>Result</th>
                  <th>Grade</th>
                  <th style={{ width: '40px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentTrades.map((trade) => {
                  const compliance = RulesEngine.checkRuleCompliance(trade);
                  return (
                    <tr
                      key={trade.id}
                      onClick={() => setSelectedTrade(trade)}
                      style={{ cursor: 'pointer', transition: 'background-color 0.15s' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <td>{trade.date}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>{trade.symbol || '—'}</td>
                      <td style={{ fontSize: '12px' }}>
                        {trade.patterns && trade.patterns.length > 0
                          ? trade.patterns.join(', ')
                          : '-'}
                      </td>
                      <td>{trade.direction}</td>
                      <td>{trade.entryPrice}</td>
                      <td>{trade.exitPrice || '-'}</td>
                      <td>
                        <span className={`badge badge-${trade.result === 'WIN' ? 'win' : trade.result === 'LOSS' ? 'loss' : 'pending'}`}>
                          {trade.result}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${trade.grade.toLowerCase()}`}>
                          {trade.grade}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDelete(trade);
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--accent-danger)',
                            cursor: 'pointer',
                            fontSize: '16px',
                            padding: '4px',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.opacity = '0.7';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.opacity = '1';
                          }}
                          title="Delete trade"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )
        ) : (
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No trades logged yet.</p>
        )}
      </div>
      )}

      {dashTab === 'monthly' && (
        <div style={{ marginBottom: '28px' }}>
          {monthlyBreakdown.length > 0 ? monthlyBreakdown.map((month) => (
            <div
              key={month.month}
              style={{
                marginBottom: '16px',
                padding: '16px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '500', margin: 0 }}>
                  {month.monthDisplay}
                </h3>
                <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                  {month.trades.length} trades
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Win Rate</div>
                  <div style={{ color: 'var(--accent-success)', fontSize: '18px', fontWeight: '500' }}>
                    {month.stats.winRate}%
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Wins/Losses</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '500' }}>
                    {month.stats.wins}/{month.stats.losses}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Avg R:R</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '500' }}>
                    1:{month.stats.avgRR}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Profit Factor</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '500' }}>
                    {month.stats.profitFactor}
                  </div>
                </div>
              </div>
            </div>
          )) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', padding: '20px', textAlign: 'center' }}>
              No trades yet. Log some trades to see monthly breakdown.
            </p>
          )}
        </div>
      )}

      {dashTab === 'missed' && (
        <div>
          {missedTrades.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>
                No missed setups logged yet.
              </p>
              <p style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>
                In the Log Trade form, toggle "Mark as missed setup" to record a setup you saw in hindsight but didn't take.
              </p>
            </div>
          ) : (
            <>
              {/* Insight: most common missed pattern */}
              {(() => {
                const patternCounts = {};
                missedTrades.forEach((t) => (t.patterns || []).forEach((p) => { patternCounts[p] = (patternCounts[p] || 0) + 1; }));
                const top = Object.entries(patternCounts).sort(([, a], [, b]) => b - a)[0];
                if (!top) return null;
                const [topPattern, topCount] = top;
                const realWithPattern = trades.filter((t) => (t.patterns || []).includes(topPattern));
                const realWins = realWithPattern.filter((t) => t.result === 'WIN').length;
                const realWinRate = realWithPattern.length ? Math.round((realWins / realWithPattern.length) * 100) : null;
                return (
                  <div className="card" style={{ borderLeft: '4px solid var(--accent-warning)', marginBottom: '20px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '500', marginBottom: '8px' }}>
                      Pattern you keep skipping
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: '500', color: 'var(--text-primary)', marginBottom: '6px' }}>
                      {topPattern} <span style={{ color: 'var(--accent-warning)', fontSize: '14px', fontWeight: '500' }}>· missed {topCount}×</span>
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {realWithPattern.length > 0
                        ? `When you do take this setup, your win rate is ${realWinRate}% (${realWins}/${realWithPattern.length}). Worth taking next time?`
                        : `You've never actually traded this setup. Consider testing it on the next clean signal.`}
                    </div>
                  </div>
                );
              })()}

              {/* Missed trades table */}
              <div className="card">
                <div className="card-title">Missed Setups ({missedTrades.length})</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Confluences</th>
                        <th>Direction</th>
                        <th>Would-be Result</th>
                        <th>Grade</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...missedTrades].sort((a, b) => new Date(b.date) - new Date(a.date)).map((t) => (
                        <tr key={t.id} onClick={() => setSelectedTrade(t)} style={{ cursor: 'pointer' }}>
                          <td>{t.date}</td>
                          <td>{(t.patterns || []).join(', ') || '—'}</td>
                          <td>{t.direction}</td>
                          <td>
                            <span style={{ color: t.result === 'WIN' ? 'var(--accent-success)' : t.result === 'LOSS' ? 'var(--accent-danger)' : 'var(--text-secondary)', fontWeight: '500' }}>
                              {t.result}
                            </span>
                          </td>
                          <td>{t.grade}</td>
                          <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: '12px' }}>
                            {t.notes || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {dashTab === 'overview' && (
        <>
      {/* Rule Compliance Summary */}
      <div className="card" style={{ background: 'var(--bg-secondary)', borderLeft: '4px solid var(--accent-blue)', marginTop: '28px' }}>
        <div className="card-title" style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={FileText} size={18} /> Rule Compliance Summary
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '500', letterSpacing: '0.5px' }}>Rule Pass Rate</div>
            <div style={{ fontSize: '36px', fontWeight: '500', color: 'var(--accent-success)', letterSpacing: '-1px' }}>
              {trades.length > 0
                ? ((trades.reduce((sum, t) => {
                    let vCount = 0;
                    if (t.violations) {
                      if (typeof t.violations === 'string') {
                        try { vCount = JSON.parse(t.violations).length; } catch (e) { vCount = 0; }
                      } else if (Array.isArray(t.violations)) {
                        vCount = t.violations.length;
                      }
                    }
                    return sum + (9 - vCount);
                  }, 0) / (trades.length * 9)) * 100).toFixed(0)
                : 0}
              %
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '500', letterSpacing: '0.5px' }}>Trades With Violations</div>
            <div style={{ fontSize: '36px', fontWeight: '500', color: 'var(--accent-danger)', letterSpacing: '-1px' }}>
              {trades.filter(t => {
                let vCount = 0;
                if (t.violations) {
                  if (typeof t.violations === 'string') {
                    try { vCount = JSON.parse(t.violations).length; } catch (e) { vCount = 0; }
                  } else if (Array.isArray(t.violations)) {
                    vCount = t.violations.length;
                  }
                }
                return vCount > 0;
              }).length}/{trades.length}
            </div>
          </div>
        </div>
      </div>

        </>
      )}

      {/* Trade Details Modal */}
      {selectedTrade && (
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
            zIndex: 1000
          }}
          onClick={() => setSelectedTrade(null)}
        >
          <div
            style={{
              background: 'var(--surface-elevated)',
              
              
              border: '1px solid var(--border-color)',
              borderRadius: '14px',
              padding: '28px',
              maxWidth: '600px',
              width: '90%',
              maxHeight: '90vh',
              overflow: 'auto',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ color: 'var(--text-primary)', fontSize: '20px', margin: 0, fontWeight: '500' }}>Trade Details</h2>
              <button
                onClick={() => setSelectedTrade(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: '20px',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = 'var(--bg-tertiary)';
                  e.target.style.color = 'var(--text-primary)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'none';
                  e.target.style.color = 'var(--text-secondary)';
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Symbol</div>
                <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500', fontFamily: 'var(--font-mono)' }}>{selectedTrade.symbol || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Date</div>
                <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.date}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Time</div>
                <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.entryTime || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Direction</div>
                <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.direction}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Result</div>
                <span className={`badge badge-${selectedTrade.result === 'WIN' ? 'win' : selectedTrade.result === 'LOSS' ? 'loss' : 'pending'}`}>
                  {selectedTrade.result}
                </span>
              </div>
            </div>

            <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Entry Price</div>
                  <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.entryPrice}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Stop Loss</div>
                  <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.stopLoss}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Take Profit</div>
                  <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.takeProfit}</div>
                </div>
              </div>
            </div>

            {selectedTrade.patterns && selectedTrade.patterns.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '500' }}>Confluences</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedTrade.patterns.map((pattern, idx) => (
                    <span key={idx} className="badge badge-a" style={{ padding: '6px 12px' }}>
                      {pattern}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedTrade.notes && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '500' }}>Trade Notes</div>
                <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px', fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                  {selectedTrade.notes}
                </div>
              </div>
            )}

            {(selectedTrade.imageUrl || selectedTrade.imagePreview) && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '500' }}>Screenshot</div>
                <img
                  src={selectedTrade.imageUrl || selectedTrade.imagePreview}
                  alt="Trade screenshot"
                  style={{ maxWidth: '100%', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'block' }}
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Emotion</div>
                <div style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{selectedTrade.emotion || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>Grade</div>
                <span className={`badge badge-${selectedTrade.grade.toLowerCase()}`}>
                  {selectedTrade.grade}
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <button
                onClick={() => startEdit(selectedTrade)}
                className="btn-secondary"
                style={{ padding: '11px 16px', borderRadius: '6px', fontWeight: '500', fontSize: '13px' }}
              >
                Edit Trade
              </button>
              <button
                onClick={() => setSelectedTrade(null)}
                style={{
                  padding: '11px 16px',
                  background: 'var(--accent-primary)',
                  border: '1px solid var(--accent-primary)',
                  color: 'white',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '13px'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* v1.9: Edit Trade Modal */}
      {editingTrade && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1001 }}
          onClick={() => setEditingTrade(null)}
        >
          <div
            style={{ background: 'var(--surface-elevated)', border: '1px solid var(--border-color)', borderRadius: '14px', padding: '24px', maxWidth: '560px', width: '90%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', margin: '0 0 18px', fontWeight: '500' }}>Edit Trade</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {[
                ['symbol', 'Symbol', 'text'],
                ['date', 'Date', 'date'],
                ['entryPrice', 'Entry Price', 'number'],
                ['exitPrice', 'Exit Price', 'number'],
                ['stopLoss', 'Stop Loss', 'number'],
                ['takeProfit', 'Take Profit', 'number'],
                ['riskAmount', 'Risk ($)', 'number'],
                ['riskReward', 'R:R', 'number']
              ].map(([name, label, type]) => (
                <div className="form-group" key={name} style={{ marginBottom: 0 }}>
                  <label>{label}</label>
                  <input
                    type={type}
                    step={type === 'number' ? 'any' : undefined}
                    value={editForm[name] ?? ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, [name]: name === 'symbol' ? e.target.value.toUpperCase() : e.target.value }))}
                  />
                </div>
              ))}
              {[
                ['direction', 'Direction', ['Long', 'Short']],
                ['result', 'Result', ['WIN', 'LOSS', 'PENDING']],
                ['grade', 'Grade', ['A', 'B', 'C', 'D']],
                ['emotion', 'Emotion', ['Calm', 'Confident', 'Anxious', 'FOMO', 'Revenge', 'Bored']]
              ].map(([name, label, opts]) => (
                <div className="form-group" key={name} style={{ marginBottom: 0 }}>
                  <label>{label}</label>
                  <select value={editForm[name] ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, [name]: e.target.value }))}>
                    {opts.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="form-group" style={{ marginTop: '12px', marginBottom: 0 }}>
              <label>Notes</label>
              <textarea
                rows={3}
                value={editForm.notes ?? ''}
                onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '18px' }}>
              <button className="btn-secondary" style={{ borderRadius: '6px' }} onClick={() => setEditingTrade(null)}>Cancel</button>
              <button
                className="btn-primary"
                style={{ borderRadius: '6px' }}
                disabled={savingEdit}
                onClick={async () => {
                  setSavingEdit(true);
                  const ok = await onUpdateTrade(editingTrade.id, editForm);
                  setSavingEdit(false);
                  if (ok) {
                    setEditingTrade(null);
                    setSelectedTrade(null);
                  }
                }}
              >
                {savingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* v1.9: themed delete confirmation (replaces window.confirm) */}
      {confirmDelete && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1002 }}
          onClick={() => setConfirmDelete(null)}
        >
          <div
            style={{ background: 'var(--surface-elevated)', border: '1px solid var(--border-color)', borderRadius: '14px', padding: '24px', maxWidth: '380px', width: '90%', boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', margin: '0 0 8px', fontWeight: '500' }}>Delete this trade?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: '0 0 18px', lineHeight: 1.5 }}>
              {confirmDelete.symbol ? `${confirmDelete.symbol} · ` : ''}{confirmDelete.date} — this can't be undone.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <button className="btn-secondary" style={{ borderRadius: '6px' }} onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button
                className="btn-danger"
                style={{ borderRadius: '6px' }}
                onClick={() => {
                  onDeleteTrade(confirmDelete.id);
                  setConfirmDelete(null);
                  setSelectedTrade(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
