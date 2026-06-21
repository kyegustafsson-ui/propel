import React, { useState } from 'react';
import Icon from './Icon';
import { Warning, CaretDown, CheckCircle, TrendDown, TrendUp, ChartBar, Sun, Moon, Link, Clock } from 'phosphor-react';
import PatternAnalytics from '../utils/patternAnalytics';

/**
 * PatternInsights Component
 * Displays advanced pattern analytics: decay, combos, significance, variance
 */
function PatternInsights({ trades }) {
  const [activeTab, setActiveTab] = useState('decay');

  const PATTERN_LIST = [...new Set((trades || []).flatMap(t => t.patterns || []))];

  // Get all analytics
  const decayAnalysis = PATTERN_LIST
    .map(p => PatternAnalytics.detectPatternDecay(p, trades))
    .filter(Boolean)
    .sort((a, b) => parseFloat(b.decay) - parseFloat(a.decay));

  const combos = PatternAnalytics.analyzePatternCombos(trades);
  const missedSetups = PatternAnalytics.getMissedSetups(trades);
  const contextPerf = PatternAnalytics.getContextualPerformance(trades);

  const significanceChecks = PATTERN_LIST
    .map(p => PatternAnalytics.checkSignificance(p, trades))
    .filter(t => t.sampleSize > 0)
    .sort((a, b) => b.sampleSize - a.sampleSize);

  const variance = PATTERN_LIST
    .map(p => PatternAnalytics.getPatternVariance(p, trades))
    .filter(Boolean)
    .sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate));

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', overflowX: 'auto' }}>
        <button
          onClick={() => setActiveTab('decay')}
          style={{
            padding: '12px 16px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'decay' ? '2px solid var(--accent-primary)' : 'none',
            color: activeTab === 'decay' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontWeight: activeTab === 'decay' ? '600' : '500',
            fontSize: '14px',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Icon as={Warning} size={16} /> Confluence Decay
        </button>
        <button
          onClick={() => setActiveTab('combos')}
          style={{
            padding: '12px 16px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'combos' ? '2px solid var(--accent-primary)' : 'none',
            color: activeTab === 'combos' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontWeight: activeTab === 'combos' ? '600' : '500',
            fontSize: '14px',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Icon as={Warning} size={16} /> Confluence Combos
        </button>
        <button
          onClick={() => setActiveTab('significance')}
          style={{
            padding: '12px 16px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'significance' ? '2px solid var(--accent-primary)' : 'none',
            color: activeTab === 'significance' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontWeight: activeTab === 'significance' ? '600' : '500',
            fontSize: '14px',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Icon as={ChartBar} size={16} /> Significance
        </button>
        <button
          onClick={() => setActiveTab('variance')}
          style={{
            padding: '12px 16px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'variance' ? '2px solid var(--accent-primary)' : 'none',
            color: activeTab === 'variance' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontWeight: activeTab === 'variance' ? '600' : '500',
            fontSize: '14px',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Icon as={TrendUp} size={16} /> Variance
        </button>
        <button
          onClick={() => setActiveTab('context')}
          style={{
            padding: '12px 16px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'context' ? '2px solid var(--accent-primary)' : 'none',
            color: activeTab === 'context' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontWeight: activeTab === 'context' ? '600' : '500',
            fontSize: '14px',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Icon as={Sun} size={16} /> By Time
        </button>
      </div>

      {/* Confluence Decay Tab */}
      {activeTab === 'decay' && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Warning} size={18} /> Confluence Deterioration Warning
          </div>
          {decayAnalysis.length > 0 ? (
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
                Comparing your recent trades vs your older trades for each confluence. Patterns with declining win rates need attention.
              </p>
              {decayAnalysis.map((analysis) => {
                const statusColor = analysis.status === 'CRITICAL' ? 'var(--accent-danger)' : analysis.status === 'DECLINING' ? '#ff9800' : 'var(--accent-success)';
                const decayNum = parseFloat(analysis.decay);

                // Determine recommendation
                let recommendation = '';
                if (analysis.status === 'CRITICAL') {
                  recommendation = '🛑 STOP using this pattern immediately. Market conditions changed or your execution is broken.';
                } else if (analysis.status === 'DECLINING') {
                  recommendation = '⚠️ PAUSE new trades. Review last 10 setups: Did execution change? Did market conditions shift? Investigate before continuing.';
                } else {
                  recommendation = '✅ Edge is stable. Keep trading this pattern with confidence.';
                }

                return (
                  <div
                    key={analysis.pattern}
                    style={{
                      marginBottom: '16px',
                      padding: '16px',
                      background: 'var(--bg-tertiary)',
                      border: `2px solid ${statusColor}`,
                      borderRadius: '8px'
                    }}
                  >
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <div>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '15px' }}>{analysis.pattern}</strong>
                        <span
                          style={{
                            marginLeft: '12px',
                            padding: '4px 12px',
                            background: statusColor,
                            color: 'white',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: '600'
                          }}
                        >
                          {analysis.status}
                        </span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: statusColor, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                          <Icon as={decayNum > 0 ? TrendDown : TrendUp} size={18} /> {decayNum > 0 ? '-' : '+'}{Math.abs(decayNum)}%
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>decay</div>
                      </div>
                    </div>

                    {/* Performance Comparison */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px', paddingBottom: '14px', borderBottom: '1px solid var(--border-color)' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: '600' }}>RECENT</div>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {analysis.recentRate}%
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{analysis.recentSample} trades</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: '600' }}>OLDER</div>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {analysis.olderRate}%
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{analysis.olderSample} trades</div>
                      </div>
                    </div>

                    {/* Recommendation */}
                    <div style={{
                      padding: '12px',
                      background: analysis.status === 'CRITICAL' ? 'rgba(239, 68, 68, 0.1)' :
                                  analysis.status === 'DECLINING' ? 'rgba(245, 158, 11, 0.1)' :
                                  'rgba(16, 185, 129, 0.1)',
                      borderRadius: '6px',
                      borderLeft: `3px solid ${statusColor}`,
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                      fontWeight: '500'
                    }}>
                      {recommendation}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Not enough data. Need 5+ trades with the same confluence.</p>
          )}
        </div>
      )}

      {/* Confluence Combos Tab */}
      {activeTab === 'combos' && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Link} size={18} /> Pattern Combination Performance
          </div>
          {combos.length > 0 ? (
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
                Discover which patterns work better together
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ fontSize: '12px' }}>
                  <thead>
                    <tr>
                      <th>Combo</th>
                      <th>Trades</th>
                      <th>Wins</th>
                      <th>Win Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {combos.slice(0, 10).map((combo, idx) => (
                      <tr key={idx}>
                        <td><strong>{combo.combo}</strong></td>
                        <td>{combo.total}</td>
                        <td><span className="badge badge-win">{combo.wins}</span></td>
                        <td>
                          <strong style={{ color: combo.winRate > 60 ? 'var(--accent-success)' : 'var(--text-primary)' }}>
                            {combo.winRate}%
                          </strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No trades with multiple patterns yet.</p>
          )}
        </div>
      )}

      {/* Significance Tab - Pattern Win Rate Ranking */}
      {activeTab === 'significance' && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={ChartBar} size={18} /> Pattern Win Rate Ranking
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
            Ranked by win rate. Higher sample size = more reliable.
          </p>
          {variance.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {variance.map((pattern, idx) => (
                <div
                  key={pattern.pattern}
                  style={{
                    padding: '12px',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--accent-primary)', minWidth: '25px' }}>
                      #{idx + 1}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>{pattern.pattern}</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {pattern.totalTrades} trades
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: pattern.winRate > 50 ? 'var(--accent-success)' : pattern.winRate > 40 ? '#ff9800' : 'var(--accent-danger)' }}>
                      {pattern.winRate}%
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {pattern.wins}W / {pattern.losses}L
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No pattern data yet.</p>
          )}
        </div>
      )}

      {/* Variance Tab */}
      {activeTab === 'variance' && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={TrendUp} size={18} /> Confluence Variance Analysis
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
            Understand your win/loss distribution and risk-adjusted performance
          </p>
          {variance.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ fontSize: '11px' }}>
                <thead>
                  <tr>
                    <th>Confluence</th>
                    <th>Trades</th>
                    <th>W/L</th>
                    <th>Win%</th>
                    <th>Avg Win</th>
                    <th>Avg Loss</th>
                    <th>Profit Factor</th>
                  </tr>
                </thead>
                <tbody>
                  {variance.map((v) => (
                    <tr key={v.pattern}>
                      <td><strong>{v.pattern}</strong></td>
                      <td>{v.totalTrades}</td>
                      <td>{v.wins}/{v.losses}</td>
                      <td><strong style={{ color: 'var(--accent-success)' }}>{v.winRate}%</strong></td>
                      <td style={{ color: 'var(--accent-success)' }}>+{v.avgWin}</td>
                      <td style={{ color: 'var(--accent-danger)' }}>{v.avgLoss}</td>
                      <td><strong>{v.profitFactor}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No pattern data yet.</p>
          )}
        </div>
      )}

      {/* Context Tab */}
      {activeTab === 'context' && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Clock} size={18} /> Performance by Trading Time
          </div>
          {Object.keys(contextPerf).length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              {Object.entries(contextPerf).map(([time, stats]) => (
                <div
                  key={time}
                  style={{
                    padding: '16px',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px'
                  }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {time === 'morning' ? (
                      <>
                        <Icon as={Sun} size={14} /> Morning
                      </>
                    ) : time === 'afternoon' ? (
                      <>
                        <Icon as={Sun} size={14} /> Afternoon
                      </>
                    ) : (
                      <>
                        <Icon as={Moon} size={14} /> Evening
                      </>
                    )}
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {stats.winRate}%
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {stats.wins}W / {stats.total - stats.wins}L ({stats.total} total)
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No trades logged yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default PatternInsights;
