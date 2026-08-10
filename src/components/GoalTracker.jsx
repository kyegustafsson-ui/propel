import React, { useState, useEffect } from 'react';
import Icon from './Icon';
import { Target, CheckCircle, Warning, TrendUp, List, Calendar, ChartBar, CurrencyDollar } from 'phosphor-react';
import WeeklyGoals from './WeeklyGoals';
import { localDateKey } from '../utils/dashboardMetrics';

function GoalTracker({ trades, stats }) {
  const [goals, setGoals] = useState({
    accountStart: 50000,
    accountTarget: 60000,
    winsNeeded: 5,
    winsAchieved: stats?.wins || 0,
    maxDrawdown: 2000,
    drawdownUsed: 1572,
    dailyWinTarget: 1,
    daysTraded: 0
  });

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
  const drawdownPercent = (goals.drawdownUsed / goals.maxDrawdown) * 100;
  const daysRemaining = goals.winsNeeded - goals.winsAchieved;
  const accountCurrentEstimate = goals.accountStart + (goals.winsAchieved * 1000) - goals.drawdownUsed;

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
            <div style={{ fontSize: '48px', fontWeight: '700', color: 'var(--accent-success)' }}>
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
            <div style={{ fontSize: '48px', fontWeight: '700', color: 'var(--text-primary)' }}>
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
          <Icon as={Target} size={18} /> XFA Payout Goal: 5 Winning Days
        </div>

        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: '600' }}>Progress</span>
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
        </div>
      </div>

      {/* Drawdown Monitor */}
      <div className="card" style={{ borderLeft: '3px solid var(--accent-warning)' }}>
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={ChartBar} size={18} /> Drawdown Status
        </div>

        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: '600' }}>Used / Allowed</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              ${goals.drawdownUsed.toLocaleString()} / ${goals.maxDrawdown.toLocaleString()}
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
            Remaining buffer: <strong>${(goals.maxDrawdown - goals.drawdownUsed).toLocaleString()}</strong>
          </div>
        </div>

        <div
          style={{
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid var(--accent-warning)',
            borderRadius: '6px',
            padding: '12px',
            fontSize: '12px',
            color: '#fcd34d',
            lineHeight: '1.6'
          }}
        >
          <Icon as={Warning} size={16} style={{ marginRight: '6px', flexShrink: 0 }} /> <strong>Warning:</strong> You have {((goals.maxDrawdown - goals.drawdownUsed) / goals.maxDrawdown * 100).toFixed(0)}% buffer remaining.
          Focus on clean setups only.
        </div>
      </div>

      {/* Account Balance Projection */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={CurrencyDollar} size={18} /> Account Balance Projection
        </div>

        <div className="grid">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>STARTING BALANCE</div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>
              ${goals.accountStart.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>CURRENT (EST)</div>
            <div
              style={{
                fontSize: '24px',
                fontWeight: '700',
                color: accountCurrentEstimate >= goals.accountStart ? 'var(--accent-success)' : 'var(--accent-danger)'
              }}
            >
              ${accountCurrentEstimate.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>TARGET</div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--accent-warning)' }}>
              ${goals.accountTarget.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>TO PAYOUT</div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>
              ${(goals.accountTarget - accountCurrentEstimate).toLocaleString()}
            </div>
          </div>
        </div>

        <div style={{ marginTop: '20px', padding: '12px', background: 'var(--surface-card-2)', border: '1px solid var(--surface-border)', borderRadius: '6px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>CALCULATION</div>
          <ul style={{ fontSize: '12px', color: 'var(--text-primary)', lineHeight: '1.8' }}>
            <li>✓ Starting: ${goals.accountStart.toLocaleString()}</li>
            <li>✓ Wins gained: {goals.winsAchieved} × $1,000 = ${(goals.winsAchieved * 1000).toLocaleString()}</li>
            <li>- Drawdown used: ${goals.drawdownUsed.toLocaleString()}</li>
            <li>= <strong>Estimated current: ${accountCurrentEstimate.toLocaleString()}</strong></li>
          </ul>
        </div>
      </div>

      {/* Daily Average Needed */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={TrendUp} size={18} /> Daily Average Needed
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>DAYS TRADED</div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)' }}>
              {goals.daysTraded}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>WIN RATE NEEDED</div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--accent-success)' }}>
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
