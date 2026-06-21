# Environment Setup for AI Mode

## Quick Setup

### 1. Get Claude API Key
```bash
# Go to: https://console.anthropic.com/api/keys
# Create a new key
# Copy the key (starts with sk-ant-...)
```

### 2. Configure the App
You have two options:

**Option A: Local Storage (Easiest)**
1. Open app
2. Click ⚙️ Settings
3. Go to 🤖 AI Mode tab
4. Paste your API key
5. Done! (Saved locally on your device)

**Option B: Environment Variable**
1. Create `.env` file in `trading-app/` directory:
```
REACT_APP_CLAUDE_API_KEY=sk-ant-YOUR_KEY_HERE
```

2. Restart the app

### 3. Verify It Works
1. Log a trade
2. AI analysis should appear below the trade logger
3. Check dashboard for pattern health cards

## API Key Safety

✅ **Safe**: Stored in browser localStorage  
✅ **Safe**: Only used for API calls to Anthropic  
✅ **Safe**: Never transmitted to third parties  

⚠️ **Warning**: Don't share your API key with anyone  
⚠️ **Warning**: Delete key if you suspect compromise  

## Troubleshooting

**"AI analysis unavailable"**
- Check API key is in Settings > AI Mode
- Verify key is correct (copy/paste from console.anthropic.com)
- Check internet connection

**"Invalid API key"**
- Log out and log back in
- Generate new key at console.anthropic.com
- Make sure key hasn't expired

**No AI insights appearing**
- Make sure AI Mode is **enabled** (toggle should be green)
- API key must be set
- Wait 5-10 seconds for analysis
- Check browser console for errors

## Managing Your API Key

### Rotate Key (Monthly recommended)
1. Go to console.anthropic.com
2. Delete old key
3. Create new key
4. Update in Settings

### Monitor Usage
```
Expected costs:
- 10 trades/day = $0.15-0.50/month
- 100 trades/month = $1.50-5/month
```

Check Anthropic console for actual usage.

### Revoke Key
If compromised:
1. Go to console.anthropic.com
2. Delete the key immediately
3. Create new key
4. Update in app

---

Questions? Check `AI_MODE_SETUP.md` for full documentation.
