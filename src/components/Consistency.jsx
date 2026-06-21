import React, { useState } from 'react';
import Icon from './Icon';
import { Calendar, TrendUp, Lightbulb } from 'phosphor-react';
import TradeUtils from '../utils/tradeUtils';

function Consistency({ trades }) {
  const getCurrentAccount = () => {
    const accounts = JSON.parse(localStorage.getItem('tradingAccounts')) || ['XFA #2', 'XFA #1', 'EVAL', 'Demo'];
    return accounts[0] || 'XFA #2';
  };

  const getConsistencyMetrics = () => {
    if (trades.length === 0) return { dailyMetrics: [], largestDay: 0, totalProfit: 0, consistency: 0, target: 0, onTarget: true, requiredProfit: '0.00', remaining: '0.00', accountSize: 0, requiredBalance: '0.00', ruleMet: false, hasRule: false };

    const accountDetails = JSON.parse(localStorage.getItem('accountDetails')) || {};
    const currentAccount = getCurrentAccount();
    const targetPercent = parseFloat(accountDetails[currentAccount]?.consistencyRule || 0);

    // Calculate total profit from all trades
    const totalProfit = trades.reduce((sum, trade) => {
      if (trade.result === 'WIN') {
        if (trade.riskAmount) {
          const risk = parseFloat(trade.riskAmount);
          const rr = parseFloat(trade.riskReward || 1);
          return sum + (risk * rr);
        } else if (trade.entryPrice && trade.exitPrice) {
          const profit = Math.abs(parseFloat(trade.exitPrice) - parseFloat(trade.entryPrice));
          return sum + profit;
        }
        return sum;
      } else if (trade.result === 'LOSS') {
        if (trade.riskAmount) {
          return sum - parseFloat(trade.riskAmount);
        } else if (trade.entryPrice && trade.exitPrice) {
          const loss = Math.abs(parseFloat(trade.exitPrice) - parseFloat(trade.entryPrice));
          return sum - loss;
        }
        return sum;
      }
      return sum;
    }, 0);

    // Group trades by date and calculate daily profit
    const tradesByDate = {};
    trades.forEach(trade => {
      if (!tradesByDate[trade.date]) {
        tradesByDate[trade.date] = { profit: 0, trades: 0, wins: 0 };
      }
      tradesByDate[trade.date].trades++;
      if (trade.result === 'WIN') {
        let profit = 0;
        if (trade.riskAmount) {
          profit = parseFloat(trade.riskAmount) * parseFloat(trade.riskReward || 1);
        } else if (trade.entryPrice && trade.exitPrice) {
          profit = Math.abs(parseFloat(trade.exitPrice) - parseFloat(trade.entryPrice));
        }
        tradesByDate[trade.date].profit += profit;
        tradesByDate[trade.date].wins++;
      } else if (trade.result === 'LOSS') {
        let loss = 0;
        if (trade.riskAmount) {
          loss = parseFloat(trade.riskAmount);
        } else if (trade.entryPrice && trade.exitPrice) {
          loss = Math.abs(parseFloat(trade.exitPrice) - parseFloat(trade.entryPrice));
        }
        tradesByDate[trade.date].profit -= loss;
      }
    });

    // Calculate daily metrics with profit percentage
    const dailyMetrics = Object.entries(tradesByDate)
      .map(([date, dayData]) => {
        const dayPercent = totalProfit !== 0 ? (dayData.profit / totalProfit * 100) : 0;
        return {
          date,
          profit: dayData.profit.toFixed(2),
          profitPercent: dayPercent.toFixed(1),
          trades: dayData.trades,
          wins: dayData.wins,
          withinRule: dayPercent <= targetPercent
        };
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 30);

    // Find largest single day profit
    const largestDay = Math.max(...Object.values(tradesByDate).map(d => d.profit), 0);
    const largestDayPercent = totalProfit !== 0 ? (largestDay / totalProfit * 100) : 0;

    // Overall consistency score
    const consistencyScore = parseFloat(largestDayPercent.toFixed(1));

    // Balance needed to satisfy the consistency rule:
    // largest day must be <= target% of total profit
    //   => total profit >= largestDay / (target / 100)
    const accountSize = parseFloat(accountDetails[currentAccount]?.size || 0);
    const targetFrac = targetPercent / 100;
    const requiredProfit = targetFrac > 0 && largestDay > 0 ? largestDay / targetFrac : 0;
    const remaining = Math.max(0, requiredProfit - totalProfit);
    const ruleMet = targetPercent > 0 ? (totalProfit >= requiredProfit && largestDayPercent <= targetPercent) : false;
    const requiredBalance = accountSize > 0 ? accountSize + requiredProfit : requiredProfit;

    return {
      dailyMetrics,
      largestDay: largestDay.toFixed(2),
      totalProfit: totalProfit.toFixed(2),
      consistency: consistencyScore,
      target: targetPercent,
      onTarget: largestDayPercent <= targetPercent,
      requiredProfit: requiredProfit.toFixed(2),
      remaining: remaining.toFixed(2),
      accountSize,
      requiredBalance: requiredBalance.toFixed(2),
      ruleMet,
      hasRule: targetPercent > 0
    };
  };

  const consistency = getConsistencyMetrics();

  return (
    <div>
      {/* Consistency target balance (v1.4) */}
      <div className="hero" style={{ marginBottom: '24px' }}>
        <div className="hero-label">Balance needed to satisfy the consistency rule</div>
        {consistency.hasRule ? (
          <>
            <div className="hero-number">${Number(consistency.requiredBalance).toLocaleString()}</div>
            <div
              className="hero-sub"
              style={{ color: consistency.ruleMet ? 'var(--accent-success)' : 'var(--accent-warning)' }}
            >
              {consistency.ruleMet
                ? '✓ Consistency rule satisfied'
                : `$${Number(consistency.remaining).toLocaleString()} more profit needed`}
            </div>
            <div className="hero-meta" style={{ marginTop: '18px' }}>
              <div>
                <div className="hero-meta-label">Largest day</div>
                <div className="hero-meta-value">${Number(consistency.largestDay).toLocaleString()}</div>
              </div>
              <div>
                <div className="hero-meta-label">Total profit</div>
                <div className="hero-meta-value">${Number(consistency.totalProfit).toLocaleString()}</div>
              </div>
              <div>
                <div className="hero-meta-label">Rule</div>
                <div className="hero-meta-value">max {consistency.target}% / day</div>
              </div>
            </div>
          </>
        ) : (
          <div className="hero-sub" style={{ color: 'var(--text-secondary)' }}>
            Set this account's size and consistency rule % so the app can show the balance you need to hit.
            <div style={{ marginTop: '14px' }}>
              <button
                className="btn-primary"
                onClick={() => window.dispatchEvent(new CustomEvent('edgex-open-settings', { detail: { tab: 'accounts' } }))}
              >
                Set up account
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Consistency Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
        {/* Largest Single Day */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: 'var(--card-shadow), inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Largest Single Day
          </div>
          <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
            ${consistency.largestDay}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Biggest daily profit
          </div>
        </div>

        {/* Total Profit */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: 'var(--card-shadow), inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)',
          borderLeft: parseFloat(consistency.totalProfit) >= 0 ? '4px solid var(--accent-success)' : '4px solid var(--accent-danger)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Total Profit
          </div>
          <div style={{ fontSize: '28px', fontWeight: '700', color: parseFloat(consistency.totalProfit) >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)', marginBottom: '8px' }}>
            ${consistency.totalProfit}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            All trades combined
          </div>
        </div>

        {/* Consistency Score */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: 'var(--card-shadow), inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)',
          borderLeft: consistency.onTarget ? '4px solid var(--accent-success)' : '4px solid var(--accent-warning)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Consistency Score
          </div>
          <div style={{ fontSize: '28px', fontWeight: '700', color: consistency.onTarget ? 'var(--accent-success)' : 'var(--accent-warning)', marginBottom: '8px' }}>
            {consistency.consistency}%
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Largest day of total
          </div>
        </div>

        {/* Target Rule */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: 'var(--card-shadow), inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>
            Consistency Rule
          </div>
          <div style={{ fontSize: '28px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
            {consistency.target}%
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {consistency.onTarget ? '✓ Within limit' : '⚠ Exceeds limit'}
          </div>
        </div>
      </div>

      {/* Consistency Progress */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: 'var(--card-shadow), inset 0 1px 0 var(--glass-sheen)', backdropFilter: 'blur(5px) saturate(1.35)', WebkitBackdropFilter: 'blur(5px) saturate(1.35)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>
              Largest Day vs Rule Limit
            </div>
            <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)' }}>
              {consistency.consistency}% of {consistency.target}%
            </div>
          </div>
          <div style={{
            background: 'var(--bg-tertiary)',
            borderRadius: '4px',
            height: '8px',
            overflow: 'hidden'
          }}>
            <div style={{
              background: consistency.onTarget ? 'var(--accent-success)' : 'var(--accent-danger)',
              height: '100%',
              width: `${Math.min((consistency.consistency / Math.max(consistency.target, 1)) * 100, 100)}%`,
              transition: 'width 0.3s ease'
            }}></div>
          </div>
        </div>
      </div>

      {/* Daily Consistency Table */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={Calendar} size={18} /> Daily Profit Distribution (Last 30 Days)
        </div>
        {consistency.dailyMetrics.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ fontSize: '12px' }}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Trades</th>
                  <th>Wins</th>
                  <th>Daily Profit</th>
                  <th>% of Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {consistency.dailyMetrics.map((day, idx) => (
                  <tr key={idx} style={{ transition: 'background-color 0.15s' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <td>{day.date}</td>
                    <td>{day.trades}</td>
                    <td>{day.wins}</td>
                    <td>
                      <span style={{ fontWeight: '600', color: parseFloat(day.profit) >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                        ${day.profit}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: '600', color: day.withinRule ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                        {day.profitPercent}%
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${day.withinRule ? 'badge-a' : 'badge-loss'}`}>
                        {day.withinRule ? '✓ Within Rule' : '⚠ Exceeds Rule'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No trade data available.</p>
        )}
      </div>

      {/* Best & Worst Days Summary */}
      {consistency.dailyMetrics.length > 0 && (
        <div className="card" style={{ marginBottom: '28px' }}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={TrendUp} size={18} /> Best & Worst Days
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {(() => {
              const bestDay = consistency.dailyMetrics[0];
              const worstDay = [...consistency.dailyMetrics].reverse()[0];
              return (
                <>
                  <div style={{ padding: '16px', background: 'var(--bg-secondary)', borderRadius: '8px', borderLeft: '4px solid var(--accent-success)' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', fontWeight: '600' }}>Best Day</div>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--accent-success)', marginBottom: '4px' }}>{bestDay.date}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      ${bestDay.profit} ({bestDay.profitPercent}% of total)
                    </div>
                  </div>
                  <div style={{ padding: '16px', background: 'var(--bg-secondary)', borderRadius: '8px', borderLeft: '4px solid var(--accent-danger)' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', fontWeight: '600' }}>Worst Day</div>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--accent-danger)', marginBottom: '4px' }}>{worstDay.date}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      ${worstDay.profit} ({worstDay.profitPercent}% of total)
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Consistency Tips */}
      <div className="card" style={{ background: 'var(--bg-secondary)', borderLeft: '4px solid var(--accent-blue)', marginTop: '28px' }}>
        <div className="card-title" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Icon as={Lightbulb} size={18} /> Consistency Tips
        </div>
        <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.8' }}>
          <li>Consistency is about executing your rules consistently, not winning every trade</li>
          <li>Track your consistency rate daily to identify patterns in your execution</li>
          <li>Aim for your target consistency rate to maintain a disciplined trading approach</li>
          <li>High consistency + positive expectancy = long-term profitability</li>
          <li>Review your rules if you're consistently below target</li>
        </ul>
      </div>
    </div>
  );
}

export default Consistency;
