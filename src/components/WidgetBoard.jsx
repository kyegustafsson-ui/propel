import React from 'react';
import { equityCurve, dailyPnl, rDistribution, streaks } from '../utils/dashboardMetrics';

const card = {
  background: 'var(--surface-card)',
  border: '1px solid var(--surface-border)',
  borderRadius: '16px',
  padding: '14px 16px',
  boxShadow: 'var(--card-shadow), inset 0 1px 0 var(--glass-sheen)',
  backdropFilter: 'blur(5px) saturate(1.35)',
  WebkitBackdropFilter: 'blur(5px) saturate(1.35)',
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

function DailyCalendar({ trades }) {
  const { cells } = dailyPnl(trades, 30);
  const cellColor = (c) => {
    if (!c.has) return 'var(--bg-tertiary)';
    return c.pnl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)';
  };
  return (
    <div style={{ ...card, gridColumn: '1 / -1' }}>
      <div style={titleStyle}>Daily P&amp;L · last 30 days</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '5px' }}>
        {cells.map((c, i) => (
          <span
            key={i}
            title={`${c.date}: ${c.has ? fmtMoney(c.pnl) : 'no trades'}`}
            style={{ aspectRatio: '1', borderRadius: '4px', background: cellColor(c) }}
          />
        ))}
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
      <DailyCalendar trades={trades} />
      <RSpread trades={trades} />
      <Streaks trades={trades} />
    </div>
  );
}

export default WidgetBoard;
