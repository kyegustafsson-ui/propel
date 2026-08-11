import React, { useState, useMemo } from 'react';
import { pnlOf } from '../utils/dashboardMetrics';

/**
 * Visual Data — v1.9 flat redesign.
 * Equity curve hero (hover tooltip, sign-aware color), win-rate trend,
 * horizontal confluence ranking with sample sizes. Responsive SVG,
 * no axis chrome, no rotated labels.
 */

const fmtMoney = (n) => `${n < 0 ? '-' : '+'}$${Math.abs(Math.round(n)).toLocaleString()}`;

function VisualData({ trades, stats }) {
  const [timeframe, setTimeframe] = useState('all');
  const [hover, setHover] = useState(null);

  const filteredTrades = useMemo(() => {
    if (timeframe === 'all') return trades;
    const days = timeframe === '30' ? 30 : timeframe === '7' ? 7 : 1;
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return trades.filter((trade) => new Date(trade.date) >= cutoffDate);
  }, [trades, timeframe]);

  const winRateData = useMemo(() => {
    if (filteredTrades.length === 0) return [];
    const sorted = [...filteredTrades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let wins = 0, total = 0;
    return sorted.map((trade) => {
      total++;
      if (trade.result === 'WIN') wins++;
      return { date: trade.date, winRate: (wins / total) * 100 };
    });
  }, [filteredTrades]);

  const equityCurveData = useMemo(() => {
    if (filteredTrades.length === 0) return [];
    const sorted = [...filteredTrades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let cumulative = 0;
    return sorted.map((trade) => {
      cumulative += pnlOf(trade);
      return { date: trade.date, symbol: trade.symbol, pnl: cumulative, tradePnl: pnlOf(trade) };
    });
  }, [filteredTrades]);

  const maxDrawdown = useMemo(() => {
    let peak = 0, maxDD = 0;
    equityCurveData.forEach((p) => {
      if (p.pnl > peak) peak = p.pnl;
      if (peak - p.pnl > maxDD) maxDD = peak - p.pnl;
    });
    return maxDD;
  }, [equityCurveData]);

  const patternData = useMemo(() => {
    const buckets = {};
    filteredTrades.forEach((trade) => {
      (Array.isArray(trade.patterns) ? trade.patterns : []).forEach((p) => {
        if (!buckets[p]) buckets[p] = { wins: 0, total: 0 };
        buckets[p].total++;
        if (trade.result === 'WIN') buckets[p].wins++;
      });
    });
    return Object.entries(buckets)
      .map(([pattern, d]) => ({ pattern, winRate: (d.wins / d.total) * 100, total: d.total }))
      .sort((a, b) => b.winRate - a.winRate);
  }, [filteredTrades]);

  // ---- chart geometry (viewBox units; SVG stretches to container) ----
  const W = 1000;
  const EQ_H = 240;
  const WR_H = 170;

  const net = equityCurveData.length ? equityCurveData[equityCurveData.length - 1].pnl : 0;
  const eqColor = net >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)';

  const eqGeom = useMemo(() => {
    if (!equityCurveData.length) return null;
    const vals = equityCurveData.map((d) => d.pnl);
    const min = Math.min(0, ...vals);
    const max = Math.max(0, ...vals);
    const range = Math.max(max - min, 1);
    const x = (i) => (equityCurveData.length === 1 ? W / 2 : (i / (equityCurveData.length - 1)) * W);
    const y = (v) => EQ_H - ((v - min) / range) * EQ_H;
    const line = equityCurveData.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.pnl).toFixed(1)}`).join(' ');
    const area = `${line} L${W},${y(0).toFixed(1)} L0,${y(0).toFixed(1)} Z`;
    return { min, max, x, y, line, area, zeroY: y(0) };
  }, [equityCurveData]);

  const wrGeom = useMemo(() => {
    if (!winRateData.length) return null;
    const windowSize = Math.max(5, Math.floor(winRateData.length / 10));
    const smooth = winRateData.map((_, i) => {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(winRateData.length, i + Math.ceil(windowSize / 2));
      return winRateData.slice(start, end).reduce((s, p) => s + p.winRate, 0) / (end - start);
    });
    const x = (i) => (winRateData.length === 1 ? W / 2 : (i / (winRateData.length - 1)) * W);
    const y = (v) => WR_H - (v / 100) * WR_H;
    const line = smooth.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    return { line, y };
  }, [winRateData]);

  const onEqMove = (e) => {
    if (!equityCurveData.length) return;
    const r = e.currentTarget.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setHover(Math.round(frac * (equityCurveData.length - 1)));
  };

  const cardStyle = {
    background: 'var(--surface-card)',
    border: '1px solid var(--surface-border)',
    borderRadius: 'var(--radius-card)',
    padding: '18px 20px'
  };
  const labelStyle = {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    fontWeight: 500
  };

  return (
    <div style={{ padding: '8px 0 28px' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '2px', background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '2px' }}>
          {[['all', 'All'], ['30', '30d'], ['7', '7d'], ['1', '1d']].map(([v, label]) => (
            <button
              key={v}
              onClick={() => { setTimeframe(v); setHover(null); }}
              style={{
                background: timeframe === v ? 'var(--bg-tertiary)' : 'transparent',
                color: timeframe === v ? 'var(--text-primary)' : 'var(--text-tertiary)',
                border: 'none',
                borderRadius: '6px',
                padding: '5px 14px',
                fontSize: '12px',
                fontWeight: 500
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filteredTrades.length === 0 ? (
        <div style={{ ...cardStyle, padding: '48px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
          No trades in this window. Log some trades to see charts.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Equity curve — hero */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <div style={labelStyle}>Equity curve</div>
                <div style={{ fontSize: '26px', fontWeight: 500, fontFamily: 'var(--font-mono)', color: eqColor, letterSpacing: '-0.5px', marginTop: '2px' }}>
                  {fmtMoney(net)}
                </div>
              </div>
              <div style={{ textAlign: 'right', fontSize: '12px', color: 'var(--text-tertiary)', lineHeight: 1.7 }}>
                <div>{filteredTrades.length} trades · {stats?.winRate || 0}% win rate</div>
                <div>max drawdown <span style={{ color: 'var(--accent-danger)', fontFamily: 'var(--font-mono)' }}>-${Math.round(maxDrawdown).toLocaleString()}</span></div>
              </div>
            </div>

            {eqGeom && (
              <div style={{ position: 'relative' }} onMouseLeave={() => setHover(null)}>
                <svg
                  viewBox={`0 0 ${W} ${EQ_H}`}
                  preserveAspectRatio="none"
                  style={{ width: '100%', height: '220px', display: 'block' }}
                  onMouseMove={onEqMove}
                >
                  <defs>
                    <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={net >= 0 ? '#34d399' : '#f87171'} stopOpacity="0.18" />
                      <stop offset="100%" stopColor={net >= 0 ? '#34d399' : '#f87171'} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1={eqGeom.zeroY} x2={W} y2={eqGeom.zeroY} stroke="var(--border-color)" strokeDasharray="3,5" vectorEffect="non-scaling-stroke" />
                  <path d={eqGeom.area} fill="url(#eqFill)" />
                  <path d={eqGeom.line} fill="none" stroke={eqColor} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  {hover !== null && (
                    <line x1={eqGeom.x(hover)} y1="0" x2={eqGeom.x(hover)} y2={EQ_H} stroke="var(--border-secondary)" vectorEffect="non-scaling-stroke" />
                  )}
                </svg>
                {hover !== null && equityCurveData[hover] && (
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    left: `${(hover / Math.max(1, equityCurveData.length - 1)) * 100}%`,
                    transform: `translateX(${hover > equityCurveData.length / 2 ? '-105%' : '5%'})`,
                    background: 'var(--surface-elevated-2)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    fontSize: '11px',
                    pointerEvents: 'none',
                    whiteSpace: 'nowrap',
                    zIndex: 2
                  }}>
                    <div style={{ color: 'var(--text-tertiary)' }}>{equityCurveData[hover].date}{equityCurveData[hover].symbol ? ` · ${equityCurveData[hover].symbol}` : ''}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', marginTop: '2px' }}>
                      {fmtMoney(equityCurveData[hover].pnl)}
                      <span style={{ color: equityCurveData[hover].tradePnl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)', marginLeft: '8px' }}>
                        {fmtMoney(equityCurveData[hover].tradePnl)} trade
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
              <span>{equityCurveData[0]?.date}</span>
              <span>{equityCurveData[equityCurveData.length - 1]?.date}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>

            {/* Win rate trend */}
            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '14px' }}>
                <span style={labelStyle}>Win rate trend</span>
                <span style={{ fontSize: '18px', fontWeight: 500, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{stats?.winRate || 0}%</span>
              </div>
              {wrGeom && (
                <svg viewBox={`0 0 ${W} ${WR_H}`} preserveAspectRatio="none" style={{ width: '100%', height: '150px', display: 'block' }}>
                  <line x1="0" y1={wrGeom.y(50)} x2={W} y2={wrGeom.y(50)} stroke="var(--border-color)" strokeDasharray="3,5" vectorEffect="non-scaling-stroke" />
                  <path d={wrGeom.line} fill="none" stroke="var(--accent-blue)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                </svg>
              )}
              <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>smoothed · dashed line = 50%</div>
            </div>

            {/* Confluence ranking — horizontal bars */}
            <div style={cardStyle}>
              <div style={{ ...labelStyle, marginBottom: '14px' }}>Confluence win rates</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {patternData.slice(0, 8).map((p) => {
                  const lowSample = p.total < 3;
                  const color = p.winRate >= 55 ? 'var(--accent-success)' : p.winRate >= 40 ? 'var(--accent-warning)' : 'var(--accent-danger)';
                  return (
                    <div key={p.pattern} style={{ opacity: lowSample ? 0.45 : 1 }} title={lowSample ? 'Fewer than 3 trades — low confidence' : undefined}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{p.pattern}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                          {p.winRate.toFixed(0)}% <span style={{ color: 'var(--text-muted)' }}>({p.total})</span>
                        </span>
                      </div>
                      <div style={{ height: '6px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${p.winRate}%`, height: '100%', background: color, borderRadius: '3px' }} />
                      </div>
                    </div>
                  );
                })}
                {patternData.length === 0 && (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No confluences tagged in this window.</div>
                )}
              </div>
              {patternData.some((p) => p.total < 3) && (
                <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--text-muted)' }}>dimmed = fewer than 3 trades</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VisualData;
