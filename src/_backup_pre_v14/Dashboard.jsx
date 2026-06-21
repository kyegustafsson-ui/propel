import React, { useState, useEffect } from 'react';
import Icon from './Icon';
import { Calendar, FileText, DownloadSimple, ChartBar, UploadSimple } from 'phosphor-react';
import RulesEngine from '../utils/rulesEngine';
import AIInsights from './AIInsights';
import PatternInsights from './PatternInsights';
import TradeUtils from '../utils/tradeUtils';

function Dashboard({ trades, patterns, stats, onDeleteTrade }) {
  const [selectedTrade, setSelectedTrade] = useState(null);
  const [showMonthlyStats, setShowMonthlyStats] = useState(false);
  const [accountDetails] = useState(() => {
    const saved = localStorage.getItem('accountDetails');
    return saved ? JSON.parse(saved) : {};
  });

  const getWinRateBySetup = () => {
    const PATTERN_LIST = ['CISD', 'IFVG', 'FVG', 'ATH', 'EQH', 'EQL', 'Data High', 'Displacement'];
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

  const getRecentTrades = () => trades.slice(0, 10);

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
    const accounts = JSON.parse(localStorage.getItem('tradingAccounts')) || ['XFA #2', 'XFA #1', 'EVAL', 'Demo'];
    return accounts[0] || 'XFA #2';
  };

  const getAccountMetrics = () => {
    const currentAccount = getCurrentAccount();
    const details = accountDetails[currentAccount] || {};

    // Calculate profit/loss from trades
    const profitLoss = trades.reduce((sum, trade) => {
      if (trade.result === 'WIN') {
        const risk = parseFloat(trade.riskAmount || 0);
        const rr = parseFloat(trade.riskReward || 1);
        return sum + (risk * rr);
      } else if (trade.result === 'LOSS') {
        return sum - parseFloat(trade.riskAmount || 0);
      }
      return sum;
    }, 0);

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

  const setupData = getWinRateBySetup();
  const recentTrades = getRecentTrades();
  const monthlyBreakdown = TradeUtils.getTradesByMonth(trades);
  const trendData = getWinRateTrendData();
  const metrics = getAccountMetrics();

  return (
    <div>
      {/* AI Insights */}
      <AIInsights trades={trades} stats={stats} />

      {/* Account Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
        {/* Account Type */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Account Type
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--accent-primary)', marginBottom: '8px' }}>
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
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Account Size
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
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
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
          borderLeft: metrics.profitLoss >= 0 ? '4px solid var(--accent-success)' : '4px solid var(--accent-danger)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Current Balance
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: metrics.profitLoss >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)', marginBottom: '8px' }}>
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
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
          borderLeft: parseFloat(metrics.drawdownPercent) > 50 ? '4px solid var(--accent-danger)' : '4px solid var(--accent-warning)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Drawdown
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: parseFloat(metrics.drawdownPercent) > 50 ? 'var(--accent-danger)' : 'var(--accent-warning)', marginBottom: '8px' }}>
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
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Win Rate
          </div>
          <div style={{ fontSize: '36px', fontWeight: '700', color: 'var(--accent-success)', marginBottom: '8px' }}>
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
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>
                Avg R:R
              </div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--accent-blue)' }}>
                1:{calculateAvgRR()}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>
                Profit Factor
              </div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--text-primary)' }}>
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
            fontWeight: '600',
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
            fontWeight: '600',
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
        <button
          onClick={() => setShowMonthlyStats(!showMonthlyStats)}
          style={{
            flex: '1 1 auto',
            minWidth: '150px',
            padding: '12px 16px',
            background: showMonthlyStats ? 'var(--accent-primary)' : 'var(--bg-secondary)',
            border: `1px solid ${showMonthlyStats ? 'var(--accent-primary)' : 'var(--border-color)'}`,
            color: showMonthlyStats ? 'white' : 'var(--text-primary)',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '13px',
            transition: 'all 0.15s ease'
          }}
        >
          <Icon as={Calendar} size={14} style={{ marginRight: '6px' }} /> Monthly Stats
        </button>
      </div>

      {/* Monthly Stats View */}
      {showMonthlyStats && monthlyBreakdown.length > 0 && (
        <div style={{ marginBottom: '28px' }}>
          {monthlyBreakdown.map((month) => (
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
                <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600', margin: 0 }}>
                  {month.monthDisplay}
                </h3>
                <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                  {month.trades.length} trades
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Win Rate</div>
                  <div style={{ color: 'var(--accent-success)', fontSize: '18px', fontWeight: '700' }}>
                    {month.stats.winRate}%
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Wins/Losses</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '700' }}>
                    {month.stats.wins}/{month.stats.losses}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Avg R:R</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '700' }}>
                    1:{month.stats.avgRR}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>Profit Factor</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '700' }}>
                    {month.stats.profitFactor}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Top Performing Patterns - Quick View */}
      {(() => {
        const PATTERN_LIST = ['CISD', 'IFVG', 'FVG', 'ATH', 'EQH', 'EQL', 'Data High', 'Displacement'];
        const patternStats = PATTERN_LIST.map(pattern => {
          const tradesWithPattern = trades.filter(t => t.patterns && t.patterns.includes(pattern));
          const wins = tradesWithPattern.filter(t => t.result === 'WIN').length;
          const winRate = tradesWithPattern.length > 0 ? (wins / tradesWithPattern.length * 100).toFixed(0) : 0;
          return { pattern, total: tradesWithPattern.length, wins, winRate: parseFloat(winRate) };
        }).filter(p => p.total > 0).sort((a, b) => b.winRate - a.winRate);

        return patternStats.length > 0 ? (
          <div className="card" style={{ marginBottom: '28px', background: 'var(--bg-secondary)' }}>
            <div className="card-title"><Icon as={ChartBar} size={16} /> Your Best Patterns</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
              {patternStats.slice(0, 5).map((p, idx) => (
                <div key={p.pattern} style={{ padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '6px', borderLeft: '3px solid var(--accent-success)' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: '600' }}>
                    #{idx + 1} {p.pattern}
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--accent-success)', marginBottom: '4px' }}>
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

      {/* Recent Trades */}
      <div className="card">
        <div className="card-title">Recent Trades</div>
        {recentTrades.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ fontSize: '12px' }}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Patterns</th>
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
                            if (window.confirm('Delete this trade?')) {
                              onDeleteTrade(trade.id);
                            }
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
        ) : (
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No trades logged yet.</p>
        )}
      </div>

      {/* Rule Compliance Summary */}
      <div className="card" style={{ background: 'var(--bg-secondary)', borderLeft: '4px solid var(--accent-blue)', marginTop: '28px' }}>
        <div className="card-title" style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={FileText} size={18} /> Rule Compliance Summary
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Rule Pass Rate</div>
            <div style={{ fontSize: '36px', fontWeight: '700', color: 'var(--accent-success)', letterSpacing: '-1px' }}>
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
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Trades With Violations</div>
            <div style={{ fontSize: '36px', fontWeight: '700', color: 'var(--accent-danger)', letterSpacing: '-1px' }}>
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

      {/* Trade Details Modal */}
      {selectedTrade && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setSelectedTrade(null)}
        >
          <div
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '28px',
              maxWidth: '600px',
              width: '90%',
              maxHeight: '90vh',
              overflow: 'auto',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.1)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ color: 'var(--text-primary)', fontSize: '20px', margin: 0, fontWeight: '600' }}>Trade Details</h2>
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
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Date</div>
                <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.date}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Time</div>
                <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.entryTime || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Direction</div>
                <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>{selectedTrade.direction}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Result</div>
                <span className={`badge badge-${selectedTrade.result === 'WIN' ? 'win' : selectedTrade.result === 'LOSS' ? 'loss' : 'pending'}`}>
                  {selectedTrade.result}
                </span>
              </div>
            </div>

            <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Entry Price</div>
                  <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '600' }}>{selectedTrade.entryPrice}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Stop Loss</div>
                  <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '600' }}>{selectedTrade.stopLoss}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Take Profit</div>
                  <div style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: '600' }}>{selectedTrade.takeProfit}</div>
                </div>
              </div>
            </div>

            {selectedTrade.patterns && selectedTrade.patterns.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '600' }}>Patterns</div>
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
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '600' }}>Trade Notes</div>
                <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px', fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                  {selectedTrade.notes}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Emotion</div>
                <div style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{selectedTrade.emotion || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '600' }}>Grade</div>
                <span className={`badge badge-${selectedTrade.grade.toLowerCase()}`}>
                  {selectedTrade.grade}
                </span>
              </div>
            </div>

            <button
              onClick={() => setSelectedTrade(null)}
              style={{
                width: '100%',
                padding: '11px 16px',
                background: 'var(--accent-primary)',
                border: '1px solid var(--accent-primary)',
                color: 'white',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '13px',
                transition: 'all 0.15s ease'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
