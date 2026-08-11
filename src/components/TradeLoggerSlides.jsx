import React, { useState, useEffect } from 'react';
import Icon from './Icon';
import { Target, ChartBar, Warning, Calendar, Door, Camera, Brain, Robot, Lightbulb } from 'phosphor-react';
import RulesEngine from '../utils/rulesEngine';
import InsightsEngine from '../utils/insightsEngine';
import LocalStorageAPI from '../utils/localStorageAPI';
import Dropdown from './Dropdown';
import { localDateKey, pnlOf } from '../utils/dashboardMetrics';

const DEFAULT_ACCOUNTS = [];

function TradeLoggerSlides({ onTradeLocked, isLoading, accounts = DEFAULT_ACCOUNTS, trades: liveTrades = [] }) {
  const [slide, setSlide] = useState(0);
  const confluenceList = (JSON.parse(localStorage.getItem('customPatterns')) || []).map(p => p.name);
  const [formData, setFormData] = useState({
    date: localDateKey(),
    symbol: '',
    patterns: [],
    direction: 'Long',
    entryPrice: '',
    exitPrice: '',
    entryTime: '',
    exitTime: '',
    stopLoss: '',
    takeProfit: '',
    result: 'PENDING',
    emotion: 'Calm',
    grade: 'A',
    notes: '',
    account: accounts[0] || '',
    imageUrl: null,
    imagePreview: null,
    riskAmount: '',
    riskType: 'USD',
    missed: false
  });

  const [violations, setViolations] = useState([]);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePatternToggle = (pattern) => {
    setFormData(prev => ({
      ...prev,
      patterns: prev.patterns.includes(pattern)
        ? prev.patterns.filter(p => p !== pattern)
        : [...prev.patterns, pattern]
    }));
  };

  /**
   * v1.9: screenshots are resized (max 1600px) and JPEG-compressed before
   * storing. Raw base64 PNGs were blowing the ~5MB localStorage quota after
   * a handful of trades and bloating Supabase rows.
   */
  const readImageFile = (file) => {
    if (!file || !file.type || !file.type.startsWith('image/')) return;
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const MAX_DIM = 1600;
      const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      setFormData(prev => ({
        ...prev,
        imageUrl: dataUrl,
        imagePreview: dataUrl
      }));
    };
    img.onerror = () => URL.revokeObjectURL(objectUrl);
    img.src = objectUrl;
  };

  const handleImageUpload = (e) => {
    readImageFile(e.target.files[0]);
  };

  const handleImageDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    readImageFile(file);
  };

  const handleImagePaste = (e) => {
    const items = (e.clipboardData && e.clipboardData.items) || [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.startsWith('image/')) {
        readImageFile(items[i].getAsFile());
        break;
      }
    }
  };

  const removeImage = () => {
    setFormData(prev => ({
      ...prev,
      imageUrl: null,
      imagePreview: null
    }));
  };

  const updatePreview = () => {
    if (formData.entryPrice && formData.stopLoss && formData.takeProfit) {
      const vio = RulesEngine.auditTrade(formData);
      setViolations(vio);
    }
  };

  const nextSlide = () => {
    updatePreview();
    if (slide < 6) setSlide(slide + 1);
  };

  const prevSlide = () => {
    if (slide > 0) setSlide(slide - 1);
  };

  const handleSubmit = async () => {
    updatePreview();
    if (!formData.entryPrice || !formData.stopLoss || !formData.takeProfit) {
      alert('Please fill in entry, stop loss, and take profit');
      return;
    }
    if (!formData.entryTime) {
      alert('Please set entry time');
      return;
    }

    // Calculate final risk amount in USD
    let finalRiskAmount = 0;
    if (formData.riskAmount) {
      if (formData.riskType === '%') {
        // Get current account balance
        const accountDetails = JSON.parse(localStorage.getItem('accountDetails')) || {};
        const currentAccount = formData.account || '';
        const details = accountDetails[currentAccount] || {};
        const accountSize = parseFloat(details.size || 0);
        const trades = liveTrades;
        const profitLoss = trades.reduce((sum, trade) => sum + pnlOf(trade), 0);
        const currentBalance = accountSize + profitLoss;
        finalRiskAmount = (parseFloat(formData.riskAmount) / 100 * currentBalance).toFixed(2);
      } else {
        finalRiskAmount = parseFloat(formData.riskAmount).toFixed(2);
      }
    }

    const risk = Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss));
    const reward = Math.abs(parseFloat(formData.takeProfit) - parseFloat(formData.entryPrice));
    const rr = (reward / risk).toFixed(2);

    const tradeData = {
      ...formData,
      riskReward: rr,
      riskAmount: finalRiskAmount
    };

    // Local, offline insight analysis (always on, no API key required)
    try {
      // v1.9: use live trades (cloud when logged in) — LocalStorageAPI is stale post-login
      const pastTrades = liveTrades.length ? liveTrades : LocalStorageAPI.getTrades();
      const analysis = InsightsEngine.analyzeTrade(tradeData, pastTrades);
      setAiAnalysis(analysis);
    } catch (error) {
      console.error('Insight analysis failed:', error);
      setAiAnalysis({ error: 'Insights unavailable' });
    }

    onTradeLocked(tradeData);

    // Reset
    setFormData({
      date: localDateKey(),
      symbol: '',
      patterns: [],
      direction: 'Long',
      entryPrice: '',
      exitPrice: '',
      entryTime: '',
      exitTime: '',
      stopLoss: '',
      takeProfit: '',
      result: 'PENDING',
      emotion: 'Calm',
      grade: 'A',
      notes: '',
      account: '',
      imageUrl: null,
      imagePreview: null,
      riskAmount: '',
      riskType: 'USD'
    });
    setSlide(0);
    setViolations([]);
    setAiAnalysis(null);
  };

  const slides = [
    // Slide 0: Date & Time
    <div key="0" className="card">
      <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon as={Calendar} size={18} /> When &amp; What?
      </div>
      <div className="form-group">
        <label>Symbol / Pair</label>
        <input
          type="text"
          name="symbol"
          value={formData.symbol}
          onChange={(e) => setFormData(prev => ({ ...prev, symbol: e.target.value.toUpperCase() }))}
          placeholder="e.g. EURUSD, NQ, BTC/USDT"
          style={{ fontFamily: 'var(--font-mono)' }}
        />
      </div>
      <div className="form-group">
        <label>Date</label>
        <input type="date" name="date" value={formData.date} onChange={handleInputChange} />
      </div>
      <div className="form-group">
        <label>Entry Time (EST)</label>
        <input type="time" name="entryTime" value={formData.entryTime} onChange={handleInputChange} required />
      </div>
    </div>,

    // Slide 1: Patterns & Account
    <div key="1" className="card">
      <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon as={Target} size={18} /> What Confluences?
      </div>
      <div className="form-group">
        <label>Select all that apply</label>
        {confluenceList.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
          {confluenceList.map(pattern => (
            <label key={pattern} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.patterns.includes(pattern)}
                onChange={() => handlePatternToggle(pattern)}
              />
              <span>{pattern}</span>
            </label>
          ))}
        </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '8px' }}>No confluences yet. Add your own in Settings &rarr; Confluences.</p>
        )}
      </div>
      <div className="form-group">
        <label>Account</label>
        <Dropdown
          name="account"
          value={formData.account}
          onChange={(v) => handleInputChange({ target: { name: 'account', value: v } })}
          options={accounts}
          fullWidth
        />
      </div>
    </div>,

    // Slide 2: Entry & Direction
    <div key="2" className="card">
      <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon as={ChartBar} size={18} /> Entry Details
      </div>
      <div className="form-group">
        <label>Direction</label>
        <Dropdown
          name="direction"
          value={formData.direction}
          onChange={(v) => handleInputChange({ target: { name: 'direction', value: v } })}
          options={[{ value: 'Long', label: 'Long' }, { value: 'Short', label: 'Short' }]}
          fullWidth
        />
      </div>
      <div className="form-group">
        <label>Entry Price</label>
        <input type="number" name="entryPrice" value={formData.entryPrice} onChange={handleInputChange} placeholder="e.g., 29226.50" step="0.25" />
      </div>
    </div>,

    // Slide 3: Risk Management
    (() => {
      const getAccountBalance = () => {
        const accountDetails = JSON.parse(localStorage.getItem('accountDetails')) || {};
        const currentAccount = formData.account || '';
        const details = accountDetails[currentAccount] || {};
        const accountSize = parseFloat(details.size || 0);

        // Calculate current balance from trades
        const trades = liveTrades;
        const profitLoss = trades.reduce((sum, trade) => {
          if (trade.result === 'WIN') {
            const risk = parseFloat(trade.riskAmount || 0);
            const rr = parseFloat(trade.riskReward || 1);
            return sum + (risk * rr);
          } else if (trade.result === 'LOSS') {
            return sum - parseFloat(trade.riskAmount || 0);
          }
          return sum;
        }, 0);

        return accountSize + profitLoss;
      };

      const currentBalance = getAccountBalance();
      const calculatedRisk = formData.riskType === '%' && currentBalance > 0
        ? (parseFloat(formData.riskAmount || 0) / 100 * currentBalance).toFixed(2)
        : formData.riskAmount;

      return (
        <div key="3" className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Warning} size={18} /> Risk Management
          </div>

          {/* Risk Amount Section */}
          <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: '500' }}>Position Size & Risk</div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '12px', marginBottom: '6px', display: 'block' }}>Risk Amount</label>
                <input
                  type="number"
                  name="riskAmount"
                  value={formData.riskAmount}
                  onChange={handleInputChange}
                  placeholder={formData.riskType === '%' ? "e.g., 1" : "e.g., 500"}
                  step={formData.riskType === '%' ? "0.1" : "1"}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: 'var(--text-primary)',
                    fontSize: '14px'
                  }}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '12px', marginBottom: '6px', display: 'block' }}>Type</label>
                <Dropdown
                  name="riskType"
                  value={formData.riskType}
                  onChange={(v) => handleInputChange({ target: { name: 'riskType', value: v } })}
                  options={[
                    { value: 'USD', label: 'USD ($)' },
                    { value: '%', label: '% of Balance' }
                  ]}
                  fullWidth
                />
              </div>
            </div>

            {formData.riskAmount && (
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', padding: '8px 0', borderTop: '1px solid var(--border-color)', marginBottom: '8px', paddingTop: '8px' }}>
                {formData.riskType === '%' ? (
                  <>
                    <div>Account Balance: <strong style={{ color: 'var(--text-primary)' }}>${currentBalance.toLocaleString('en-US', { maximumFractionDigits: 2 })}</strong></div>
                    <div>Risk ({formData.riskAmount}%): <strong style={{ color: 'var(--accent-danger)' }}>${calculatedRisk}</strong></div>
                  </>
                ) : (
                  <div>Risk Amount: <strong style={{ color: 'var(--accent-danger)' }}>${parseFloat(formData.riskAmount || 0).toFixed(2)}</strong></div>
                )}
              </div>
            )}
          </div>

          <div className="form-group">
            <label>Stop Loss</label>
            <input type="number" name="stopLoss" value={formData.stopLoss} onChange={handleInputChange} placeholder="e.g., 29190.25" step="0.25" />
          </div>
          <div className="form-group">
            <label>Take Profit</label>
            <input type="number" name="takeProfit" value={formData.takeProfit} onChange={handleInputChange} placeholder="e.g., 29262.25" step="0.25" />
          </div>
          {formData.entryPrice && formData.stopLoss && formData.takeProfit && (
            <div style={{ background: 'var(--bg-tertiary)', border: '2px solid var(--accent-success)', borderRadius: '8px', padding: '16px', marginTop: '16px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', fontWeight: '500' }}>Risk/Reward Ratio</div>
              <div style={{ fontSize: '28px', fontWeight: '500', color: 'var(--accent-success)' }}>
                {(() => {
                  const rr = (Math.abs(parseFloat(formData.takeProfit) - parseFloat(formData.entryPrice)) / Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss))).toFixed(2);
                  return `1:${rr}`;
                })()}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                {(() => {
                  const rr = (Math.abs(parseFloat(formData.takeProfit) - parseFloat(formData.entryPrice)) / Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss))).toFixed(2);
                  const displayRisk = formData.riskAmount ? parseFloat(formData.riskAmount).toFixed(2) : Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss)).toFixed(2);
                  const displayReward = formData.riskAmount ? (parseFloat(formData.riskAmount) * parseFloat(rr)).toFixed(2) : Math.abs(parseFloat(formData.takeProfit) - parseFloat(formData.entryPrice)).toFixed(2);
                  return `Risk: $${displayRisk} | Reward: $${displayReward}`;
                })()}
              </div>
            </div>
          )}
        </div>
      );
    })(),

    // Slide 4: Exit & Result
    <div key="4" className="card">
      <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon as={Door} size={18} /> Exit & Result
      </div>
      <div className="form-group">
        <label>Exit Price (optional)</label>
        <input type="number" name="exitPrice" value={formData.exitPrice} onChange={handleInputChange} placeholder="Set after" step="0.25" />
      </div>
      <div className="form-group">
        <label>Exit Time (optional)</label>
        <input type="time" name="exitTime" value={formData.exitTime} onChange={handleInputChange} />
      </div>
      <div className="form-group">
        <label>Result</label>
        <Dropdown
          name="result"
          value={formData.result}
          onChange={(v) => handleInputChange({ target: { name: 'result', value: v } })}
          options={[
            { value: 'PENDING', label: 'Pending' },
            { value: 'WIN', label: 'Win' },
            { value: 'LOSS', label: 'Loss' },
            { value: 'BE', label: 'Break Even' }
          ]}
          fullWidth
        />
      </div>
    </div>,

    // Slide 5: Image Upload
    <div key="5" className="card">
      <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon as={Camera} size={18} /> Trade Screenshot (Optional)
      </div>
      <div className="form-group">
        <label>Upload chart screenshot or trade evidence</label>
        <div
          tabIndex={0}
          onPaste={handleImagePaste}
          onDrop={handleImageDrop}
          onDragOver={(e) => e.preventDefault()}
          style={{
            marginTop: '8px',
            border: '2px dashed var(--border-secondary)',
            borderRadius: '10px',
            padding: '24px',
            textAlign: 'center',
            background: 'var(--bg-tertiary)',
            outline: 'none'
          }}
        >
          <input
            id="trade-image-input"
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            style={{ display: 'none' }}
          />
          <label htmlFor="trade-image-input" style={{ cursor: 'pointer', color: 'var(--accent-primary)', fontSize: '13px', fontWeight: 500 }}>
            Click to choose a file
          </label>
          <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '6px' }}>
            …or paste (Ctrl/Cmd+V) or drag an image here
          </div>
        </div>
      </div>
      {formData.imagePreview && (
        <div style={{ marginTop: '16px' }}>
          <img
            src={formData.imagePreview}
            alt="Trade screenshot"
            style={{
              maxWidth: '100%',
              maxHeight: '200px',
              borderRadius: '6px',
              border: '1px solid var(--border-color)',
              marginBottom: '12px'
            }}
          />
          <button
            onClick={removeImage}
            style={{
              width: '100%',
              padding: '8px',
              background: 'var(--accent-danger)',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '12px'
            }}
          >
            Remove Image
          </button>
        </div>
      )}
    </div>,

    // Slide 6: Psychology & Grade
    <div key="6" className="card">
      <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon as={Brain} size={18} /> Psychology & Grade
      </div>
      <div className="form-group">
        <label>Emotion</label>
        <Dropdown
          name="emotion"
          value={formData.emotion}
          onChange={(v) => handleInputChange({ target: { name: 'emotion', value: v } })}
          options={[
            { value: 'Calm', label: 'Calm & Collected' },
            { value: 'Anxious', label: 'Anxious' },
            { value: 'Greedy', label: 'Greedy' },
            { value: 'Fearful', label: 'Fearful' },
            { value: 'Confident', label: 'Confident' }
          ]}
          fullWidth
        />
      </div>
      <div className="form-group">
        <label>Grade</label>
        <Dropdown
          name="grade"
          value={formData.grade}
          onChange={(v) => handleInputChange({ target: { name: 'grade', value: v } })}
          options={[
            { value: 'A', label: 'A (Perfect Setup)' },
            { value: 'B', label: 'B (Good Setup)' },
            { value: 'C', label: 'C (Acceptable)' },
            { value: 'D', label: 'D (Questionable)' }
          ]}
          fullWidth
        />
      </div>
      <div className="form-group">
        <label>Trade Notes</label>
        <textarea name="notes" value={formData.notes} onChange={handleInputChange} placeholder="What was the market doing? Why this setup?" rows="3" />
      </div>
    </div>
  ];

  return (
    <div>
      {/* Missed setup toggle — log a hindsight trade that won't count toward real stats */}
      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setFormData((prev) => ({ ...prev, missed: !prev.missed }))}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 14px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '500',
            fontFamily: 'inherit',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            background: formData.missed ? 'var(--accent-warning)' : 'var(--bg-elevated)',
            color: formData.missed ? '#1a1300' : 'var(--text-secondary)',
            border: `1px solid ${formData.missed ? 'var(--accent-warning)' : 'var(--border-color)'}`
          }}
        >
          <span style={{ fontSize: '14px' }}>{formData.missed ? '✓' : '+'}</span>
          {formData.missed ? 'Marked as missed setup' : 'Mark as missed setup'}
        </button>
        {formData.missed && (
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Hindsight log — won't count in real stats
          </span>
        )}
      </div>

      {slides}

      {violations.length > 0 && (
        <div className="card" style={{ borderLeft: '4px solid var(--accent-danger)', background: 'rgba(239, 68, 68, 0.08)' }}>
          <div className="card-title" style={{ color: 'var(--accent-danger)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Warning} size={18} /> Rule Violations
          </div>
          <ul style={{ marginLeft: '20px', lineHeight: '1.8', margin: 0, padding: 0 }}>
            {violations.map((v, i) => (
              <li key={i} style={{ color: 'var(--accent-danger)', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                {v}
              </li>
            ))}
          </ul>
        </div>
      )}

      {aiLoading && (
        <div className="card" style={{ borderLeft: '4px solid var(--accent-blue)', background: 'rgba(59, 130, 246, 0.08)' }}>
          <div className="card-title" style={{ color: 'var(--accent-blue)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Robot} size={18} /> AI Analysis
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Analyzing your trade with AI...</div>
        </div>
      )}

      {aiAnalysis && !aiLoading && (
        <div className="card" style={{ borderLeft: '4px solid var(--accent-success)', background: 'rgba(16, 185, 129, 0.08)' }}>
          <div className="card-title" style={{ color: 'var(--accent-success)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon as={Robot} size={18} /> AI Insights
          </div>
          {aiAnalysis.error ? (
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              {aiAnalysis.error}
            </div>
          ) : aiAnalysis.insights ? (
            <div style={{ display: 'grid', gap: '16px' }}>
              {/* Confidence */}
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>
                  Pattern Confidence
                </div>
                <div style={{
                  fontSize: '20px',
                  fontWeight: '500',
                  color: aiAnalysis.insights.patternConfidence >= 70 ? 'var(--accent-success)' : aiAnalysis.insights.patternConfidence >= 50 ? 'var(--accent-warning)' : 'var(--accent-danger)',
                  marginBottom: '4px'
                }}>
                  {aiAnalysis.insights.patternConfidence}%
                </div>
              </div>

              {/* Edge Assessment */}
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>
                  Edge Assessment
                </div>
                <div style={{
                  display: 'inline-block',
                  padding: '6px 12px',
                  background: aiAnalysis.insights.edgeAssessment === 'HIGH' ? 'rgba(16, 185, 129, 0.2)' : aiAnalysis.insights.edgeAssessment === 'MEDIUM' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                  color: aiAnalysis.insights.edgeAssessment === 'HIGH' ? 'var(--accent-success)' : aiAnalysis.insights.edgeAssessment === 'MEDIUM' ? 'var(--accent-warning)' : 'var(--accent-danger)',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontWeight: '500'
                }}>
                  {aiAnalysis.insights.edgeAssessment}
                </div>
              </div>

              {/* Improvement Tip */}
              {aiAnalysis.insights.improvementTip && (
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>
                    Optimization Tip
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontStyle: 'italic', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Icon as={Lightbulb} size={14} style={{ marginTop: '2px', flexShrink: 0 }} />
                    <span>{aiAnalysis.insights.improvementTip}</span>
                  </div>
                </div>
              )}

              {/* Risk Assessment */}
              {aiAnalysis.insights.riskAssessment && (
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase', fontWeight: '500' }}>
                    Risk Assessment
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: aiAnalysis.insights.riskAssessment === 'OPTIMAL' ? 'var(--accent-success)' : aiAnalysis.insights.riskAssessment === 'ACCEPTABLE' ? 'var(--accent-warning)' : 'var(--accent-danger)',
                    fontWeight: '500'
                  }}>
                    {aiAnalysis.insights.riskAssessment}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      <div style={{ marginTop: '8px', position: 'sticky', bottom: '0', paddingTop: '12px', background: 'var(--bg-primary)' }}>
        <button
          className="btn-primary"
          onClick={handleSubmit}
          disabled={isLoading}
          style={{ width: '100%', padding: '14px', fontSize: '14px' }}
        >
          {isLoading ? 'Logging...' : 'Log Trade'}
        </button>
      </div>
    </div>
  );
}

export default TradeLoggerSlides;
