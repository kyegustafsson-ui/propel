import React, { useMemo } from 'react';
import Icon from './Icon';
import { Robot } from 'phosphor-react';
import InsightsEngine from '../utils/insightsEngine';

function AIInsights({ trades, stats }) {
  // Deterministic, offline analysis computed straight from the user's trades.
  const aiRecommendations = useMemo(
    () => InsightsEngine.getRecommendations(stats, trades),
    [trades, stats]
  );

  const patternHealth = useMemo(() => {
    const freq = InsightsEngine.patternFrequency(trades);
    const topPatterns = Object.entries(freq)
      .sort(([, a], [, b]) => b - a)
      .map(([p]) => p)
      .slice(0, 3);
    return topPatterns
      .map((pattern) => InsightsEngine.analyzePatternHealth(pattern, trades))
      .filter(Boolean);
  }, [trades]);

  if (!trades || !trades.length) {
    return null;
  }

  const impactClass = (impact) =>
    impact === 'High' ? 'insight-rose' : impact === 'Medium' ? 'insight-amber' : 'insight-violet';
  const statusClass = (status) =>
    status === 'CRITICAL' ? 'insight-rose' : status === 'DECLINING' ? 'insight-amber' : 'insight-mint';

  const recs = aiRecommendations?.recommendations || [];

  return (
    <div className="card" style={{ marginBottom: '28px' }}>
      <div className="card-title" style={{ marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon as={Robot} size={18} /> Insights
      </div>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        {recs.map((rec, idx) => (
          <div key={`rec-${idx}`} className={`insight-card ${impactClass(rec.impact)}`}>
            <div className="insight-title">{rec.title}</div>
            <div className="insight-body">{rec.action}</div>
          </div>
        ))}
        {patternHealth.map((health, idx) => (
          <div key={`ph-${idx}`} className={`insight-card ${statusClass(health.health.status)}`}>
            <div className="insight-title">
              {health.pattern} · {health.health.status}
            </div>
            <div className="insight-body">
              Recent {(health.recentWinRate * 100).toFixed(0)}% vs historical{' '}
              {(health.olderWinRate * 100).toFixed(0)}%. {health.health.recommendation}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AIInsights;
