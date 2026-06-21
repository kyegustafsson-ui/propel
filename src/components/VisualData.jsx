import React, { useState } from 'react';
import Icon from './Icon';
import { TrendUp, ChartBar } from 'phosphor-react';

/**
 * Visual Data - Professional trading charts
 * 3 key charts: Win Rate Progression, P&L Equity Curve, Pattern Performance
 */
function VisualData({ trades, stats }) {
  const [timeframe, setTimeframe] = useState('all'); // all, 30, 7, 1

  // Filter trades by timeframe
  const getFilteredTrades = () => {
    if (timeframe === 'all') return trades;

    const now = new Date();
    const days = timeframe === '30' ? 30 : timeframe === '7' ? 7 : 1;
    const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    return trades.filter(trade => new Date(trade.date) >= cutoffDate);
  };

  const filteredTrades = getFilteredTrades();
  // Calculate cumulative win rate data
  const getCumulativeWinRate = () => {
    if (filteredTrades.length === 0) return [];
    const sorted = [...filteredTrades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let wins = 0, total = 0;
    return sorted.map(trade => {
      total++;
      if (trade.result === 'WIN') wins++;
      return {
        date: trade.date,
        winRate: (wins / total) * 100,
        trades: total
      };
    });
  };

  // Calculate cumulative P&L
  const getEquityCurve = () => {
    if (filteredTrades.length === 0) return [];
    const sorted = [...filteredTrades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let cumulative = 0;
    return sorted.map(trade => {
      if (trade.result === 'WIN') cumulative += parseFloat(trade.riskAmount || 0) * parseFloat(trade.riskReward || 1);
      else if (trade.result === 'LOSS') cumulative -= parseFloat(trade.riskAmount || 0);
      return {
        date: trade.date,
        pnl: cumulative
      };
    });
  };

  // Get pattern win rates
  const getPatternWinRates = () => {
    const PATTERN_LIST = [...new Set(filteredTrades.flatMap(t => t.patterns || []))];
    const stats = {};

    PATTERN_LIST.forEach(pattern => {
      stats[pattern] = { wins: 0, total: 0 };
    });

    filteredTrades.forEach(trade => {
      if (trade.patterns && Array.isArray(trade.patterns)) {
        trade.patterns.forEach(pattern => {
          if (stats[pattern]) {
            stats[pattern].total++;
            if (trade.result === 'WIN') stats[pattern].wins++;
          }
        });
      }
    });

    return Object.entries(stats)
      .map(([pattern, data]) => ({
        pattern,
        winRate: data.total > 0 ? (data.wins / data.total) * 100 : 0,
        total: data.total
      }))
      .filter(p => p.total > 0)
      .sort((a, b) => b.winRate - a.winRate);
  };

  const winRateData = getCumulativeWinRate();
  const equityCurveData = getEquityCurve();
  const patternData = getPatternWinRates();

  const chartHeight = 320;
  const chartWidth = 700;

  return (
    <div style={{ padding: '28px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Icon as={ChartBar} size={22} /> Visual Performance Data
        </h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[
            { value: 'all', label: 'All Time' },
            { value: '30', label: 'Last 30 Days' },
            { value: '7', label: 'Last 7 Days' },
            { value: '1', label: 'Last Day' }
          ].map(btn => (
            <button
              key={btn.value}
              onClick={() => setTimeframe(btn.value)}
              style={{
                padding: '8px 12px',
                fontSize: '12px',
                fontWeight: timeframe === btn.value ? '600' : '500',
                border: `1px solid var(--border-color)`,
                borderRadius: '6px',
                background: timeframe === btn.value ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                color: timeframe === btn.value ? 'white' : 'var(--text-secondary)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {filteredTrades.length === 0 ? (
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          color: 'var(--text-secondary)'
        }}>
          <p>No trades yet. Log some trades to see charts.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '28px' }}>
          {/* Chart 1: Win Rate Progression */}
          {winRateData.length > 0 && (
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '20px 20px 40px 20px',
              boxShadow: 'inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)'
            }}>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '16px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
                Win Rate Progression
              </div>
              <svg width={chartWidth} height={chartHeight + 30} style={{ overflow: 'visible', display: 'block' }}>
                {/* Grid lines */}
                {[0, 25, 50, 75, 100].map((y) => (
                  <line
                    key={`grid-${y}`}
                    x1={40}
                    y1={chartHeight - (y / 100) * (chartHeight - 40)}
                    x2={chartWidth}
                    y2={chartHeight - (y / 100) * (chartHeight - 40)}
                    stroke="var(--border-color)"
                    strokeWidth="1"
                    opacity="0.5"
                  />
                ))}

                {/* Y-axis labels */}
                {[0, 25, 50, 75, 100].map((y) => (
                  <text
                    key={`label-${y}`}
                    x={20}
                    y={chartHeight - (y / 100) * (chartHeight - 40) + 4}
                    fontSize="11"
                    fill="var(--text-tertiary)"
                    textAnchor="end"
                  >
                    {y}%
                  </text>
                ))}

                {/* Y-axis */}
                <line x1={40} y1={0} x2={40} y2={chartHeight} stroke="var(--border-color)" strokeWidth="1" />

                {/* X-axis */}
                <line x1={40} y1={chartHeight} x2={chartWidth} y2={chartHeight} stroke="var(--border-color)" strokeWidth="1" />

                {/* Moving average line (5-trade smoothing) */}
                {(() => {
                  const windowSize = Math.max(5, Math.floor(winRateData.length / 10));
                  const movingAvg = winRateData.map((point, i) => {
                    const start = Math.max(0, i - Math.floor(windowSize / 2));
                    const end = Math.min(winRateData.length, i + Math.ceil(windowSize / 2));
                    const avg = winRateData.slice(start, end).reduce((sum, p) => sum + p.winRate, 0) / (end - start);
                    return avg;
                  });

                  return (
                    <polyline
                      points={winRateData.map((point, i) => {
                        const x = 40 + (i / (winRateData.length - 1 || 1)) * (chartWidth - 50);
                        const y = chartHeight - (movingAvg[i] / 100) * (chartHeight - 40);
                        return `${x},${y}`;
                      }).join(' ')}
                      fill="none"
                      stroke="var(--accent-success)"
                      strokeWidth="2"
                    />
                  );
                })()}

                {/* X-axis date labels */}
                {winRateData.length > 0 && (
                  <>
                    <text
                      x={40}
                      y={chartHeight + 20}
                      fontSize="11"
                      fill="var(--text-tertiary)"
                      textAnchor="middle"
                    >
                      {winRateData[0].date}
                    </text>
                    <text
                      x={chartWidth}
                      y={chartHeight + 20}
                      fontSize="11"
                      fill="var(--text-tertiary)"
                      textAnchor="middle"
                    >
                      {winRateData[winRateData.length - 1].date}
                    </text>
                  </>
                )}
              </svg>
              <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Icon as={TrendUp} size={14} /> Current: {stats?.winRate || 0}% | Trades: {stats?.totalTrades || 0}
              </div>
            </div>
          )}

          {/* Chart 2: P&L Equity Curve */}
          {equityCurveData.length > 0 && (
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '20px 20px 40px 20px',
              boxShadow: 'inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)'
            }}>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '16px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
                P&L Equity Curve
              </div>
              <svg width={chartWidth} height={chartHeight + 30} style={{ overflow: 'visible', display: 'block' }}>
                {/* Find min/max for scaling */}
                {(() => {
                  const pnlValues = equityCurveData.map(d => d.pnl);
                  const minPnL = Math.min(...pnlValues);
                  const maxPnL = Math.max(...pnlValues);
                  const range = Math.max(maxPnL - minPnL, 1);
                  const padding = 40;
                  const availableHeight = chartHeight - padding;

                  // Position of zero line
                  const zeroPosition = chartHeight - padding - ((0 - minPnL) / range) * availableHeight;

                  const getY = (pnlValue) => chartHeight - padding - ((pnlValue - minPnL) / range) * availableHeight;

                  return (
                    <g>
                      {/* Zero line */}
                      <line
                        x1={40}
                        y1={zeroPosition}
                        x2={chartWidth}
                        y2={zeroPosition}
                        stroke="var(--border-color)"
                        strokeWidth="1"
                        strokeDasharray="5,5"
                      />

                      {/* Y-axis */}
                      <line x1={40} y1={0} x2={40} y2={chartHeight} stroke="var(--border-color)" strokeWidth="1" />

                      {/* X-axis */}
                      <line x1={40} y1={chartHeight} x2={chartWidth} y2={chartHeight} stroke="var(--border-color)" strokeWidth="1" />

                      {/* Area fill */}
                      <defs>
                        <linearGradient id="pnlGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="var(--accent-success)" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="var(--accent-success)" stopOpacity="0.05" />
                        </linearGradient>
                      </defs>

                      <path
                        d={`M 40 ${zeroPosition} ${equityCurveData.map((point, i) => {
                          const x = 40 + (i / (equityCurveData.length - 1 || 1)) * (chartWidth - 50);
                          const y = getY(point.pnl);
                          return `L${x} ${y}`;
                        }).join(' ')} L${chartWidth} ${zeroPosition} Z`}
                        fill="url(#pnlGradient)"
                      />

                      {/* Line */}
                      <polyline
                        points={equityCurveData.map((point, i) => {
                          const x = 40 + (i / (equityCurveData.length - 1 || 1)) * (chartWidth - 50);
                          const y = getY(point.pnl);
                          return `${x},${y}`;
                        }).join(' ')}
                        fill="none"
                        stroke="var(--accent-success)"
                        strokeWidth="2"
                      />

                      {/* Y-axis labels */}
                      <text x={20} y={15} fontSize="11" fill="var(--text-tertiary)" textAnchor="end">
                        +{Math.round(maxPnL)}
                      </text>
                      <text x={20} y={chartHeight - 5} fontSize="11" fill="var(--text-tertiary)" textAnchor="end">
                        {Math.round(minPnL)}
                      </text>
                      <text x={20} y={zeroPosition + 4} fontSize="11" fill="var(--text-tertiary)" textAnchor="end">
                        0
                      </text>
                    </g>
                  );
                })()}
              </svg>
              <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                Profit/Loss: {(equityCurveData[equityCurveData.length - 1]?.pnl || 0) >= 0 ? '+$' : '-$'}{Math.abs(Math.round(equityCurveData[equityCurveData.length - 1]?.pnl || 0)).toLocaleString()}
              </div>
            </div>
          )}

          {/* Chart 3: Pattern Win Rates */}
          {patternData.length > 0 && (
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '20px 20px 40px 20px',
              boxShadow: 'inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)'
            }}>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '16px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
                Confluence Win Rate Ranking
              </div>
              <svg width={chartWidth} height={chartHeight + 30} style={{ overflow: 'visible', display: 'block' }}>
                {/* Grid lines */}
                {[0, 25, 50, 75, 100].map((x) => (
                  <line
                    key={`grid-${x}`}
                    x1={40 + (x / 100) * (chartWidth - 50)}
                    y1={0}
                    x2={40 + (x / 100) * (chartWidth - 50)}
                    y2={chartHeight}
                    stroke="var(--border-color)"
                    strokeWidth="1"
                    opacity="0.5"
                  />
                ))}

                {/* pattern names are labeled under each bar below */}

                {/* Y-axis */}
                <line x1={40} y1={0} x2={40} y2={chartHeight} stroke="var(--border-color)" strokeWidth="1" />

                {/* X-axis */}
                <line x1={40} y1={chartHeight} x2={chartWidth} y2={chartHeight} stroke="var(--border-color)" strokeWidth="1" />

                {/* Bars */}
                {patternData.map((pattern, i) => {
                  const barHeight = (pattern.winRate / 100) * (chartHeight - 40);
                  const barWidth = (chartWidth - 50) / patternData.length * 0.8;
                  const x = 40 + (i / patternData.length) * (chartWidth - 50) + (chartWidth - 50) / patternData.length * 0.1;
                  const y = chartHeight - barHeight;
                  const color = pattern.winRate > 50 ? 'var(--accent-success)' : pattern.winRate > 40 ? 'var(--accent-warning)' : 'var(--accent-danger)';

                  return (
                    <g key={`bar-${i}`}>
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        fill={color}
                        opacity="0.8"
                        rx="4"
                      />
                      <text
                        x={x + barWidth / 2}
                        y={chartHeight + 14}
                        fontSize="10.5"
                        fill="var(--text-primary)"
                        textAnchor="end"
                        fontWeight="600"
                        transform={`rotate(-35 ${x + barWidth / 2} ${chartHeight + 14})`}
                      >
                        {pattern.pattern.length > 18 ? pattern.pattern.slice(0, 17) + '…' : pattern.pattern}
                      </text>
                      <text
                        x={x + barWidth / 2}
                        y={y - 4}
                        fontSize="10"
                        fill={color}
                        textAnchor="middle"
                        fontWeight="600"
                      >
                        {pattern.winRate.toFixed(0)}%
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                Best: {patternData[0]?.pattern} ({patternData[0]?.winRate.toFixed(0)}%)
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default VisualData;
