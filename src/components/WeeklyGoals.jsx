import React, { useState, useEffect } from 'react';
import Icon from './Icon';
import { localDateKey } from '../utils/dashboardMetrics';
import { Lightbulb } from 'phosphor-react';

function WeeklyGoals({ isEmbedded = false }) {
  const [goals, setGoals] = useState([]);
  const [newGoal, setNewGoal] = useState('');
  const [currentWeek, setCurrentWeek] = useState(getWeekKey());
  const [error, setError] = useState(null);

  useEffect(() => {
    loadGoals();
    // Reload goals when week changes
    const interval = setInterval(() => {
      const week = getWeekKey();
      if (week !== currentWeek) {
        setCurrentWeek(week);
      }
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [currentWeek]);

  function getWeekKey() {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay());
    return localDateKey(start);
  }

  const loadGoals = async () => {
    try {
      if (!window.tradingAPI) {
        console.error('tradingAPI not available - make sure you\'re running the Electron app, not localhost:3000');
        return;
      }
      const result = await window.tradingAPI.getWeeklyGoals(currentWeek);
      setGoals(result || []);
    } catch (error) {
      console.error('Failed to load goals:', error);
    }
  };

  const addGoal = async () => {
    setError(null);

    if (!newGoal.trim()) {
      return; // Silent return for empty input
    }

    if (!window.tradingAPI) {
      setError('Trading API not available. Make sure you\'re running the Electron app.');
      console.error('Trading API not available');
      return;
    }

    const goal = {
      id: Date.now(),
      week: currentWeek,
      text: newGoal,
      completed: false,
      createdAt: new Date().toISOString()
    };

    try {
      const result = await window.tradingAPI.addWeeklyGoal(goal);
      if (result.success) {
        await loadGoals();
        setNewGoal('');
      } else {
        setError('Failed to add goal: ' + (result.error || 'Unknown error'));
      }
    } catch (error) {
      setError('Error adding goal: ' + error.message);
      console.error('Failed to add goal:', error);
    }
  };

  const toggleGoal = async (id) => {
    const updatedGoals = goals.map(g =>
      g.id === id ? { ...g, completed: !g.completed } : g
    );
    setGoals(updatedGoals);

    try {
      await window.tradingAPI.updateWeeklyGoal(id, {
        completed: updatedGoals.find(g => g.id === id).completed
      });
    } catch (error) {
      console.error('Failed to update goal:', error);
    }
  };

  const deleteGoal = async (id) => {
    const updatedGoals = goals.filter(g => g.id !== id);
    setGoals(updatedGoals);

    try {
      await window.tradingAPI.deleteWeeklyGoal(id);
    } catch (error) {
      console.error('Failed to delete goal:', error);
    }
  };

  const completedCount = goals.filter(g => g.completed).length;
  const completionPercent = goals.length > 0 ? (completedCount / goals.length * 100).toFixed(0) : 0;

  // Get week date range
  const weekStart = new Date(currentWeek);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekRange = `${weekStart.toLocaleDateString()} - ${weekEnd.toLocaleDateString()}`;

  return (
    <div>
      {/* Error Message */}
      {error && (
        <div style={{
          marginBottom: '16px',
          padding: '12px 16px',
          background: 'var(--accent-danger)',
          color: 'white',
          borderRadius: '6px',
          fontSize: '13px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          animation: 'slideIn 0.3s ease'
        }}>
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            style={{
              background: 'none',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              fontSize: '18px',
              padding: '0 4px'
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Completion Progress - Show in both modes */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>Completion</span>
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {completedCount} of {goals.length}
          </span>
        </div>

        <div
          style={{
            width: '100%',
            height: '20px',
            background: 'var(--bg-tertiary)',
            borderRadius: '4px',
            overflow: 'hidden',
            border: '1px solid var(--border-color)'
          }}
        >
          <div
            style={{
              width: `${Math.min(completionPercent, 100)}%`,
              height: '100%',
              background: completionPercent >= 100 ? 'var(--accent-success)' : 'var(--text-primary)',
              transition: 'width 0.3s ease'
            }}
          />
        </div>

        <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          {completionPercent}% complete
        </div>
      </div>

      {!isEmbedded && (
      <div className="card">
        <div className="card-title">Add New Goal</div>

        <div className="form-group">
          <label>Goal for this week</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addGoal()}
              placeholder="e.g., Win 2 days, No second trades, Review patterns"
              style={{ flex: 1 }}
            />
            <button className="btn-primary" onClick={addGoal}>
              Add
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Goals List - Show in both modes */}
      {goals.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>
          No goals yet. {!isEmbedded && 'Add one above!'}
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {goals.map((goal) => (
            <div
              key={goal.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '12px',
                background: goal.completed ? 'var(--surface-card)' : 'var(--bg-tertiary)',
                border: `1px solid ${goal.completed ? 'var(--accent-success)' : 'var(--border-color)'}`,
                borderRadius: '6px',
                gap: '12px',
                opacity: goal.completed ? 0.7 : 1,
                transition: 'all 0.2s ease'
              }}
            >
              <button
                onClick={() => toggleGoal(goal.id)}
                style={{
                  background: goal.completed ? 'var(--accent-success)' : 'transparent',
                  border: `2px solid ${goal.completed ? 'var(--accent-success)' : 'var(--border-color)'}`,
                  borderRadius: '4px',
                  width: '28px',
                  height: '28px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  transition: 'all 0.2s ease',
                  color: goal.completed ? 'white' : 'transparent'
                }}
                title="Mark complete"
              >
                {goal.completed ? '✓' : ''}
              </button>
              <span
                style={{
                  flex: 1,
                  color: 'var(--text-primary)',
                  textDecoration: goal.completed ? 'line-through' : 'none'
                }}
              >
                {goal.text}
              </span>
              <button
                className="btn-danger"
                onClick={() => deleteGoal(goal.id)}
                style={{ padding: '4px 8px', fontSize: '12px' }}
                title="Delete goal"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {!isEmbedded && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Lightbulb} size={18} /> Weekly Goal Ideas
          </div>
        <ul style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.8', marginLeft: '20px' }}>
          <li>Win 2+ days this week</li>
          <li>No second trades (Rule #8)</li>
          <li>Review all patterns daily</li>
          <li>Check economic calendar before market</li>
          <li>Keep emotions in check (log them)</li>
          <li>Analyze which setups worked</li>
          <li>Stay within drawdown limits</li>
          <li>Document every trade clearly</li>
        </ul>
      </div>
      )}
    </div>
  );
}

export default WeeklyGoals;
