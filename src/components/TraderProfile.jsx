import React, { useMemo } from 'react';
import { psychProfile } from '../utils/psychProfile';
import AIInsights from './AIInsights';

const card = { background: 'var(--surface-card)', border: '1px solid var(--surface-border)', borderRadius: '16px', padding: '16px 18px', boxShadow: 'var(--card-shadow), inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)' };
const lbl = { fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', fontWeight: 600 };
const big = { fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-mono)' };
const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
const sevClass = (s) => (s === 'bad' ? 'insight-rose' : s === 'warn' ? 'insight-amber' : s === 'good' ? 'insight-mint' : 'insight-violet');

function Bar({ label, value, n }) {
  const color = value == null ? 'var(--text-tertiary)' : value >= 0.5 ? 'var(--accent-success)' : value >= 0.4 ? 'var(--accent-warning)' : 'var(--accent-danger)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
      <div style={{ width: '60px', fontSize: '12px', color: 'var(--text-secondary)' }}>{label}</div>
      <div style={{ flex: 1, height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{ width: `${Math.round((value || 0) * 100)}%`, height: '100%', background: color }} />
      </div>
      <div style={{ width: '70px', textAlign: 'right', fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
        {pct(value)} <span style={{ color: 'var(--text-tertiary)' }}>({n})</span>
      </div>
    </div>
  );
}

function TraderProfile({ trades, stats }) {
  const p = useMemo(() => psychProfile(trades), [trades]);

  if (!trades || !trades.length) {
    return (
      <div className="card">
        <div style={lbl}>Your trading profile</div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Log some trades and your behavioral profile will build itself here.</p>
      </div>
    );
  }

  return (
    <div>
      <AIInsights trades={trades} stats={stats} />
      <div className="hero" style={{ marginBottom: '24px' }}>
        <div className="hero-label">Your trading profile</div>
        <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
          Built from {p.sampleSize} decided trade{p.sampleSize === 1 ? '' : 's'}. The more you log, the sharper it gets.
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {p.summary.map((s, i) => (
            <div key={i} className={`insight-card ${sevClass(s.severity)}`}>
              <div className="insight-body">{s.text}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div style={card}>
          <div style={lbl}>Winrate after a loss vs a win</div>
          <Bar label="After loss" value={p.tilt.afterLossWR} n={p.tilt.afterLossN} />
          <Bar label="After win" value={p.tilt.afterWinWR} n={p.tilt.afterWinN} />
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '8px' }}>If "after loss" is much lower, you're revenge trading.</div>
        </div>
        <div style={card}>
          <div style={lbl}>Hold time — winners vs losers</div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <div><div style={{ ...big, color: 'var(--accent-success)' }}>{p.holdTime.win != null ? Math.round(p.holdTime.win) + 'm' : '—'}</div><div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>winners ({p.holdTime.winN})</div></div>
            <div><div style={{ ...big, color: 'var(--accent-danger)' }}>{p.holdTime.loss != null ? Math.round(p.holdTime.loss) + 'm' : '—'}</div><div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>losers ({p.holdTime.lossN})</div></div>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '12px' }}>
            Holding losers longer than winners means you cut winners early.{p.holdTime.win == null ? ' Log exit times to unlock this.' : ''}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div style={card}>
          <div style={lbl}>Edge by hour (entry time)</div>
          {p.byHour.length ? p.byHour.map((h) => <Bar key={h.hour} label={`${h.hour}:00`} value={h.wr} n={h.n} />) : <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No time data yet.</p>}
        </div>
        <div style={card}>
          <div style={lbl}>Win rate by emotion</div>
          {p.byEmotion.length ? p.byEmotion.map((e) => <Bar key={e.emotion} label={e.emotion} value={e.wr} n={e.n} />) : <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Tag emotions to see this.</p>}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div style={card}>
          <div style={lbl}>Grade honesty — do your A's actually win?</div>
          {p.byGrade.length ? p.byGrade.map((g) => <Bar key={g.grade} label={`Grade ${g.grade}`} value={g.wr} n={g.n} />) : <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Grade your trades to see this.</p>}
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '8px' }}>If A's don't beat C's, your grading is emotional, not real.</div>
        </div>
        <div style={card}>
          <div style={lbl}>Long vs short</div>
          <Bar label="Long" value={p.direction.longWR} n={p.direction.longN} />
          <Bar label="Short" value={p.direction.shortWR} n={p.direction.shortN} />
        </div>
      </div>
    </div>
  );
}

export default TraderProfile;
