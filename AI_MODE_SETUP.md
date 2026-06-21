# 🤖 AI Mode Setup Guide

## Overview

AI Mode transforms your trading journal into an intelligent co-pilot that analyzes your patterns, detects rule violations, warns of pattern decay, and provides optimization recommendations.

## Features

### Real-time Trade Analysis
When you log a trade:
- **Pattern Confidence** (0-100%): How confident the AI is in this pattern
- **Edge Assessment**: HIGH/MEDIUM/LOW rating
- **Risk Assessment**: OPTIMAL/ACCEPTABLE/EXCESSIVE
- **Optimization Tips**: Specific actionable improvements
- **Rule Violation Detection**: Flags when you break your own rules

### Pattern Health Monitoring
Continuous monitoring of your patterns:
- **Decay Detection**: Warns when a pattern's win rate drops
- **Contextual Analysis**: How market conditions affect the pattern
- **Recommendation**: Adapt, optimize, or pause the pattern

### Smart Recommendations
AI-generated trading recommendations:
- Based on your recent performance
- Tailored to your pattern success rates
- Actionable and specific improvements

## Setup (3 Steps)

### Step 1: Get Claude API Key
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up or log in
3. Navigate to **API Keys**
4. Click **Create Key**
5. Copy the key (starts with `sk-ant-...`)

### Step 2: Enable AI Mode
1. Open Settings (⚙️ button, top right)
2. Click the **🤖 AI Mode** tab
3. Toggle **Enable** (it will turn green)
4. Paste your API Key in the field
5. Click **Done**

### Step 3: Start Trading
When you log a trade, AI analysis will appear automatically:
- Below the trade logger
- On your dashboard (when viewing recent trades)
- In pattern monitoring cards

## How It Works

```
Your Trade Logged
        ↓
AI Analyzer receives:
  - Trade data (entry, exit, patterns, emotion, notes)
  - Your trading history & pattern performance
  - Risk parameters
        ↓
Claude API analyzes:
  - Pattern matching to your history
  - Rule compliance
  - Risk/reward appropriateness
  - Market context
        ↓
Returns Insights:
  - Confidence score
  - Improvement suggestions
  - Pattern decay warnings
  - Risk assessment
```

## API Costs

**Very affordable:**
- ~$0.01-0.05 per trade analysis
- 100 trades/month = ~$1-5
- Includes pattern health checks daily

**Smart pricing model:**
- Only uses API when you log trades
- Batch analysis for efficiency
- No background costs

## What AI Can Detect

✅ **Pattern Matching**
- "This IFVG + trending market + London session matches your 87% win rate combo"

✅ **Rule Violations**
- "You entered 8 pips outside your 5-pip rule"
- "Stop loss is 25 pips (your max is 20)"

✅ **Emotional State Impact**
- "You were 'Greedy' on 3 recent losses"
- "Calm entries have 78% vs Anxious at 52%"

✅ **Pattern Deterioration**
- "This pattern was 80% in Jan, 70% in Feb, 55% this week"
- "Win rate declining - adapt or pause"

✅ **Risk Assessment**
- "This setup has 1.2 R:R but your patterns need minimum 1.5"
- "Risk on this trade: EXCESSIVE"

✅ **Context Analysis**
- "Ranging market - your patterns work better in trends"
- "High volatility reduces IFVG effectiveness"

## Privacy & Security

🔒 **Your data is safe:**
- Only your trades are sent to Claude API
- No personal data collected
- API key stored locally (only on your device)
- No data sharing with third parties
- You control what data is analyzed

## Troubleshooting

### "AI analysis unavailable"
- Check your API key is correct
- Verify you have an active Claude account
- Ensure internet connection is stable

### "API key not working"
- Generate a new key at [console.anthropic.com](https://console.anthropic.com)
- Make sure key hasn't expired
- Paste exact key (no spaces)

### AI not analyzing my trades
- Make sure AI Mode is **enabled** (green)
- Check that you have a valid API key
- Try analyzing an older trade again

### Insights seem generic
- AI learns from your history - more trades = better insights
- Try logging 10+ trades for full power
- AI improves as your data grows

## Tips for Best Results

1. **Log complete trade data**
   - Include emotions and notes
   - Mark rules you follow/break
   - Set correct R:R

2. **Enable pattern tracking**
   - Tag trades with patterns (IFVG, FVG, etc.)
   - Add context (time of day, volatility)
   - Note emotional state

3. **Review AI insights regularly**
   - Check dashboard recommendations daily
   - Act on decay warnings
   - Track improvements

4. **Use insights for optimization**
   - Find your best pattern combinations
   - Identify time-of-day edges
   - Discover emotional patterns

## Pricing Model

**Your advantage:**
- Train AI on YOUR unique patterns
- Get personalized recommendations
- Cheap scaling (~$0.01-0.05 per trade)
- Competitive edge with ML analysis

**Version 1.0:**
- Free with API key (pay for API only)
- $0-5/month typical usage

**Future (v2.0):**
- Premium features: Real-time alerts, ML predictions
- Potential pricing: $29/month (professional traders)

## Example Outputs

### Trade Analysis Card
```
🤖 AI INSIGHTS
Pattern Confidence: 78%
Edge Assessment: HIGH
Risk Assessment: OPTIMAL

💡 Optimization Tip: 
This pattern works 87% in trending markets but 
only 52% when range-bound. Check if trend 
confirmation before entry.
```

### Pattern Health Card
```
IFVG Pattern Health: DECLINING
Recent: 72% | Historical: 85%
Status: DECLINING

💡 Recommendation:
Your IFVG edge is weakening. Market adapted. 
Try: (1) Tighter entry criteria, (2) Add 
confluence filter, (3) Pause and observe.
```

## FAQ

**Q: Can AI predict future trades?**
A: No, it analyzes past patterns. Next: Real-time chart detection coming.

**Q: Will AI tell me what to trade?**
A: No, it provides insights. You decide. (Responsible trading.)

**Q: How much does Claude API cost?**
A: ~$0.015 per 1K tokens. Typical trade = $0.01-0.05

**Q: Can I use this offline?**
A: No, requires internet & Claude API. But logs work offline.

**Q: Is my API key safe?**
A: Yes, stored only on your device. Never uploaded to our servers.

---

**Status**: AI Mode v1.0 Live  
**Last Updated**: May 16, 2026  
**Support**: Check dashboard console for errors
