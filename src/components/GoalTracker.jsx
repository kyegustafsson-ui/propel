import React, { useState, useEffect, useMemo } from 'react';
import Icon from './Icon';
import { Target, CheckCircle, Warning, TrendUp, List, Calendar, ChartBar } from 'phosphor-react';
import WeeklyGoals from './WeeklyGoals';
import { localDateKey, pnlOf } from '../utils/dashboardMetrics';

function GoalTracker({ trades, stats }) {
  const [goals, setGoals] = useState({
    winsNeeded: 5,
    winsAchieved: stats?.wins || 0,
    dailyWinTarget: 1,
    daysTraded: 0
  });

  // v1.9: real account data — was hardcoded 50k/2000/1572 demo values.
  // Pulled from the active account's Settings → Accounts details.
  const activeAccount = localStorage.getItem('activeAccount') || '__ALL__';
  const accountDetails = JSON.parse(localStorage.getItem('accountDetails') || '{}');
  const details = (activeAccount !== '__ALL__' && accountDetails[activeAccount]) || {};
  const maxDrawdown = parseFloat(details.maxDrawdown) || null;

  // Real drawdown used: worst peak-to-trough dip on the cumulative P&L curve
  const drawdownUsed = useMemo(() => {
    const sorted = [...trades].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    let cum = 0, peak = 0, maxDD = 0;
    sorted.forEach((t) => {
      cum += pnlOf(t);
      if (cum > peak) peak = cum;
      if (peak - cum > maxDD) maxDD = peak - cum;
    });
    return Math.round(maxDD);
  }, [trades]);

  useEffect(() => {
    // Calculate days traded
    const uniqueDays = new Set(trades.map(t => t.date));
    setGoals(prev => ({
      ...prev,
      winsAchieved: stats?.wins || 0,
      daysTraded: uniqueDays.size
    }));
  }, [trades, stats]);

  const progressPercent = (goals.winsAchieved / goals.winsNeeded) * 100;
  const drawdownPercent = maxDrawdown ? Math.min(100, (drawdownUsed / maxDrawdown) * 100) : 0;
  const daysRemaining = goals.winsNeeded - goals.winsAchieved;

  const todayTrades = trades.filter(t => t.date === localDateKey());
  const todayWins = todayTrades.filter(t => t.result === 'WIN').length;
  const todayGoalMet = todayWins >= goals.dailyWinTarget;

  return (
    <div>
      {/* Weekly Goals - Subcategory */}
      <div className="card" style={{ marginBottom: '24px', borderTop: '3px solid var(--text-primary)' }}>
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={List} size={18} /> This Week's Goals
        </div>
        <WeeklyGoals isEmbedded={true} />
      </div>

      {/* Daily Progress */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={Calendar} size={18} /> Today's Progress
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>TODAY'S WINS</div>
            <div style={{ fontSize: '48px', fontWeight: '500', color: 'var(--accent-success)' }}>
              {todayWins}/{goals.dailyWinTarget}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              {todayGoalMet ? (
                <>
                  <Icon as={CheckCircle} size={14} /> Daily goal met!
                </>
              ) : (
                'Working toward goal...'
              )}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>TODAY'S TRADES</div>
            <div style={{ fontSize: '48px', fontWeight: '500', color: 'var(--text-primary)' }}>
              {todayTrades.length}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>
              {todayTrades.length <= 1 ? 'Following rule #8' : 'Max 1/day - done!'}
            </div>
          </div>
        </div>
      </div>

      {/* Payout Goal Progress */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={Target} size={18} /> {activeAccount !== '__ALL__' ? `${activeAccount} — ` : ''}Payout Goal: {goals.winsNeeded} Winning Days
        </div>

        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: '500' }}>Progress</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              {goals.winsAchieved} of {goals.winsNeeded}
            </span>
          </div>

          <div
            style={{
              width: '100%',
              height: '28px',
              background: 'var(--bg-tertiary)',
              borderRadius: '6px',
              overflow: 'hidden',
              border: '1px solid var(--border-color)'
            }}
          >
            <div
              style={{
                width: `${Math.min(progressPercent, 100)}%`,
                height: '100%',
                background: progressPercent >= 100 ? 'var(--accent-success)' : 'var(--accent-primary)',
                transition: 'width 0.3s ease'
              }}
            />
          </div>

          <div style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            {daysRemaining > 0 ? (
              <>
                <strong>{daysRemaining} winning days</strong> remaining to hit payout threshold
              </>
            ) : (
              <strong style={{ color: 'var(--accent-success)' }}>✓ Payout goal achieved!</strong>
            )}
          </div>

          {/* v1.9.1: XFA payout countdown from Settings → Accounts */}
          {details.type === 'XFA' && details.payoutDays && details.payoutResetAt && (() => {
            const elapsed = Math.floor((Date.now() - new Date(details.payoutResetAt + 'T00:00:00')) / 86400000);
            const left = Math.max(0, Number(details.payoutDays) - elapsed);
            return (
              <div style={{ marginTop: '10px', fontSize: '13px', color: left === 0 ? 'var(--accent-success)' : 'var(--text-secondary)' }}>
                {left === 0
                  ? '✓ Payout window open — take it, then hit reset in Settings'
                  : <><strong>{left} day{left === 1 ? '' : 's'}</strong> until payout window opens</>}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Drawdown Monitor — real peak-to-trough from trades vs account limit */}
      <div className="card" style={{ borderLeft: '3px solid var(--accent-warning)' }}>
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={ChartBar} size={18} /> Drawdown Status
        </div>

        {maxDrawdown ? (
          <>
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: '500' }}>Used / Allowed</span>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                  ${drawdownUsed.toLocaleString()} / ${maxDrawdown.toLocaleString()}
                </span>
              </div>

              <div
                style={{
                  width: '100%',
                  height: '28px',
                  background: 'var(--bg-tertiary)',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div
                  style={{
                    width: `${drawdownPercent}%`,
                    height: '100%',
                    background: drawdownPercent > 75 ? 'var(--accent-danger)' : drawdownPercent > 50 ? 'var(--accent-warning)' : 'var(--accent-success)',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>

              <div style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                Remaining buffer: <strong>${Math.max(0, maxDrawdown - drawdownUsed).toLocaleString()}</strong>
                <span style={{ color: 'var(--text-muted)' }}> · worst peak-to-trough on your P&amp;L curve</span>
              </div>
            </div>

            {drawdownPercent > 50 && (
              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid var(--accent-warning)',
                  borderRadius: '6px',
                  padding: '12px',
                  fontSize: '12px',
                  color: 'var(--accent-warning)',
                  lineHeight: '1.6'
                }}
              >
                <Icon as={Warning} size={16} style={{ marginRight: '6px', flexShrink: 0 }} /> <strong>Warning:</strong> Only {(100 - drawdownPercent).toFixed(0)}% of your drawdown buffer remains.
                Focus on clean setups only.
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {activeAccount === '__ALL__'
              ? 'Select a specific account to track drawdown against its limit.'
              : `Set a max drawdown for ${activeAccount} in Settings → Accounts to activate this monitor.`}
          </div>
        )}
      </div>

      {/* Daily Average Needed */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={TrendUp} size={18} /> Daily Average Needed
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>DAYS TRADED</div>
            <div style={{ fontSize: '32px', fontWeight: '500', color: 'var(--text-primary)' }}>
              {goals.daysTraded}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>WIN RATE NEEDED</div>
            <div style={{ fontSize: '32px', fontWeight: '500', color: 'var(--accent-success)' }}>
              {goals.daysTraded > 0 ? (goals.winsAchieved / goals.daysTraded * 100).toFixed(0) : 0}%
            </div>
          </div>
        </div>

        <div style={{ marginTop: '20px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '6px', borderLeft: '3px solid var(--accent-primary)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-primary)', lineHeight: '1.6' }}>
            To hit payout: You need to win <strong>{daysRemaining}</strong> more days.
            <br />
            Your current approach is working. Keep the discipline — sit out choppy days, take only A-grade setups.
          </div>
        </div>
      </div>
    </div>
  );
}

export default GoalTracker;
