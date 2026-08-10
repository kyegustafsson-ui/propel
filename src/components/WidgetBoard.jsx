import React, { useState } from 'react';
import { equityCurve, rDistribution, streaks, pnlOf } from '../utils/dashboardMetrics';

const card = {
  background: 'var(--surface-card)',
  border: '1px solid var(--surface-border)',
  borderRadius: '16px',
  padding: '14px 16px',
  
};
const titleStyle = { color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, marginBottom: '10px' };
const mono = { fontFamily: 'var(--font-mono)' };
const fmtMoney = (n) => `${n < 0 ? '-' : '+'}$${Math.abs(Math.round(n)).toLocaleString()}`;

function EquityCurve({ trades }) {
  const eq = equityCurve(trades);
  const W = 460;
  const H = 110;
  const n = Math.max(1, eq.points.length - 1);
  const range = (eq.max - eq.min) || 1;
  const sx = (x) => (x / n) * W;
  const sy = (y) => H - ((y - eq.min) / range) * H;
  const line = eq.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const area = `${line} L${W.toFixed(1)},${H} L0,${H} Z`;
  const up = eq.last >= 0;
  const stroke = up ? 'var(--accent-success)' : 'var(--accent-danger)';
  return (
    <div style={{ ...card, gridColumn: '1 / -1' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span style={titleStyle}>Equity curve</span>
        <span style={{ ...mono, color: stroke, fontSize: '13px', fontWeight: 600 }}>{fmtMoney(eq.last)}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: '100px', display: 'block' }}>
        <path d={area} fill={stroke} fillOpacity="0.14" />
        <path d={line} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/* v1.9: full month calendar — weekday grid, month navigation, per-day trades
   with symbol, WIN/LOSS tag and P&L. Replaces the 30-day heatmap strip. */
function TradeCalendar({ trades }) {
  const [offset, setOffset] = useState(0);
  const now = new Date();
  const view = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = view.getFullYear();
  const month = view.getMonth();
  const monthLabel = view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const byDate = {};
  (trades || []).forEach((t) => {
    if (!t.date) return;
    (byDate[t.date] = byDate[t.date] || []).push(t);
  });

  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const keyOf = (d) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const todayKey = new Date().toISOString().slice(0, 10);

  const navBtn = {
    background: 'transparent',
    border: '1px solid var(--border-color)',
    color: 'var(--text-secondary)',
    borderRadius: '6px',
    padding: '3px 10px',
    fontSize: '12px',
    lineHeight: 1.2
  };

  const resultTag = (t) => {
    const win = t.result === 'WIN';
    const loss = t.result === 'LOSS';
    return {
      fontSize: '8px',
      fontWeight: 700,
      letterSpacing: '0.4px',
      padding: '1px 5px',
      borderRadius: '4px',
      flexShrink: 0,
      background: win ? 'rgba(52, 211, 153, 0.14)' : loss ? 'rgba(248, 113, 113, 0.14)' : 'rgba(127, 127, 140, 0.14)',
      color: win ? 'var(--accent-success)' : loss ? 'var(--accent-danger)' : 'var(--text-tertiary)'
    };
  };

  return (
    <div style={{ ...card, gridColumn: '1 / -1' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={titleStyle}>Trade calendar</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button style={navBtn} onClick={() => setOffset(offset - 1)} aria-label="Previous month">‹</button>
          <span style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 600, minWidth: '110px', textAlign: 'center' }}>{monthLabel}</span>
          <button style={navBtn} onClick={() => setOffset(offset + 1)} aria-label="Next month">›</button>
          {offset !== 0 && (
            <button style={{ ...navBtn, color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' }} onClick={() => setOffset(0)}>Today</button>
          )}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '4px' }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d} style={{ color: 'var(--text-tertiary)', fontSize: '10px', fontWeight: 600, textAlign: 'right', padding: '0 4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{d}</span>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
        {cells.map((d, i) => {
          if (d === null) {
            return <div key={i} style={{ minHeight: '84px', borderRadius: '8px', background: 'transparent' }} />;
          }
          const dayKey = keyOf(d);
          const dayTrades = byDate[dayKey] || [];
          const decided = dayTrades.filter((t) => ['WIN', 'LOSS'].includes(t.result));
          const net = decided.reduce((s, t) => s + pnlOf(t), 0);
          const isToday = dayKey === todayKey;
          const bg = decided.length === 0
            ? 'var(--bg-elevated)'
            : net >= 0 ? 'rgba(52, 211, 153, 0.07)' : 'rgba(248, 113, 113, 0.07)';
          const shown = dayTrades.slice(0, 2);
          return (
            <div
              key={i}
              title={decided.length ? `${dayKey}: ${fmtMoney(net)}` : dayKey}
              style={{
                minHeight: '84px',
                borderRadius: '8px',
                background: bg,
                border: `1px solid ${isToday ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                padding: '5px 6px',
                overflow: 'hidden'
              }}
            >
              <div style={{ textAlign: 'right', fontSize: '10px', fontWeight: 600, color: isToday ? 'var(--accent-primary)' : 'var(--text-tertiary)' }}>{d}</div>
              {shown.map((t, j) => {
                const pnl = pnlOf(t);
                const isDecided = ['WIN', 'LOSS'].includes(t.result);
                return (
                  <div key={j} style={{ marginTop: '3px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                      <span style={{ ...mono, fontSize: '10px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {t.symbol || t.pair || '—'}
                      </span>
                      <span style={resultTag(t)}>{t.result === 'PENDING' ? 'OPEN' : t.result}</span>
                    </div>
                    {isDecided && (
                      <div style={{ ...mono, fontSize: '9px', fontWeight: 600, color: pnl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                        {fmtMoney(pnl)}
                      </div>
                    )}
                  </div>
                );
              })}
              {dayTrades.length > 2 && (
                <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>+{dayTrades.length - 2} more</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RSpread({ trades }) {
  const { bins, max } = rDistribution(trades);
  return (
    <div style={card}>
      <div style={titleStyle}>R-multiple spread</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '76px' }}>
        {bins.map((b, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
            <div
              style={{
                height: `${Math.max(4, (b.count / max) * 100)}%`,
                background: b.kind === 'win' ? 'var(--accent-success)' : 'var(--accent-danger)',
                borderRadius: '4px 4px 0 0',
                opacity: b.count === 0 ? 0.25 : 1,
              }}
            />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
        {bins.map((b, i) => (
          <span key={i} style={{ flex: 1, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '9px' }}>{b.label}</span>
        ))}
      </div>
    </div>
  );
}

function Streaks({ trades }) {
  const s = streaks(trades);
  const color = s.currentType === 'WIN' ? 'var(--accent-success)' : s.currentType === 'LOSS' ? 'var(--accent-danger)' : 'var(--text-secondary)';
  const label = s.currentType ? `${s.current}${s.currentType === 'WIN' ? 'W' : 'L'}` : '—';
  return (
    <div style={card}>
      <div style={titleStyle}>Current streak</div>
      <div style={{ ...mono, color, fontSize: '30px', fontWeight: 700 }}>{label}</div>
      <div style={{ color: 'var(--text-tertiary)', fontSize: '11px', marginTop: '4px' }}>
        best win streak: {s.longestWin}
      </div>
      <div style={{ display: 'flex', gap: '3px', marginTop: '12px' }}>
        {(s.last.length ? s.last : Array(8).fill(null)).map((r, i) => (
          <span
            key={i}
            style={{
              flex: 1,
              height: '6px',
              borderRadius: '3px',
              background: r === 'WIN' ? 'var(--accent-success)' : r === 'LOSS' ? 'var(--accent-danger)' : 'rgba(127,127,140,0.18)',
            }}
          />
        ))}
      </div>
    </div>
  );
}

function WidgetBoard({ trades, showEquity = true }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '16px',
        marginBottom: '28px',
      }}
    >
      {showEquity && <EquityCurve trades={trades} />}
      <TradeCalendar trades={trades} />
      <RSpread trades={trades} />
      <Streaks trades={trades} />
    </div>
  );
}

export default WidgetBoard;
