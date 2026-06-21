# Quick Reference Guide

## ⚡ Installation (First Time Only)

```bash
# 1. Open Command Prompt
# 2. Navigate to app folder
cd "C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\trading-app"

# 3. Install dependencies
npm install

# 4. Start the app
npm start
```

**That's it.** The app will open automatically.

---

## 📝 Log a Trade (During Session)

1. Click **📝 Log Trade**
2. Fill fields:
   - **Setup:** IFVG, Displacement, etc.
   - **Entry:** Your entry price
   - **Stop:** Your stop loss
   - **TP:** Your take profit target
   - **Time:** When you entered (24h format: 09:41)
   - **Emotion:** Calm or not?
3. Click **🔒 LOCK TRADE & SYNC**

**Takes 30 seconds.**

---

## 📊 Check Dashboard (Evening)

Click **📊 Dashboard** to see:
- Win rate by setup type
- Which patterns are working
- Recent trades with violations flagged
- Overall rule compliance

---

## 🎯 Check Goals (Daily)

Click **🎯 Goals** to see:
- Today's wins (target: 1)
- Days toward payout (need 5 winning days)
- Drawdown buffer remaining
- Account projection

---

## 📄 Parse Meeting Notes (Optional)

Click **📄 Parse Notes** to:
1. Paste meeting transcript
2. Click "Parse Transcript"
3. Review extracted trades
4. Click "Log Trade" for each

---

## 📁 Memory Files

After each trade logged:
- File created: `trade_20260515.md` (in your Trading folder)
- Readable markdown format
- Can be edited manually
- Auto-indexed in MEMORY.md

---

## 🔧 Keyboard Shortcuts

None yet, but coming:
- Cmd+1 (Mac) / Ctrl+1 (Win) = Log Trade tab
- Cmd+2 / Ctrl+2 = Dashboard tab
- Cmd+3 / Ctrl+3 = Goals tab
- Cmd+4 / Ctrl+4 = Parser tab

---

## 💾 Data Locations

**Database:** 
```
C:\Users\[YourName]\AppData\Local\trading-journal-app\trades.db
```

**Memory Files:**
```
C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\trade_*.md
```

---

## 🐛 Quick Fixes

**App won't start?**
```bash
npm install
npm start
```

**Port 3000 in use?**
```bash
# Kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID [PID] /F
```

**Lost trades?**
- Check database file exists: `AppData\Local\trading-journal-app\trades.db`
- Check memory files in Trading folder
- Both are backups of each other

---

## 📈 Best Practices

1. **Log immediately** - Don't wait until end of day
2. **Be honest about emotion** - It matters for patterns
3. **Set exit times** - Even if pending, set your target time
4. **Check dashboard weekly** - See what's actually working
5. **Verify memory files** - Make sure sync is working

---

## 🎯 Your Rules (Refresher)

1. Clear HTF Structure
2. Trade with Structure Only
3. Confirmation Across All TFs
4. No Choppy Conditions
5. Check Economic Calendar
6. No Emotional Entries
7. No No-News Mondays
8. Max 1 Trade Per Day
9. ES/NQ Correlation

App audits all 9 automatically.

---

## 🔍 Your Confirmed Patterns

- **Displacement** - 2/2 wins when present
- **Neutral Bias + LTF** - 2/2 wins when used
- **TP Overrun** - Place above liquidity draw (2/2 works)
- **Clean HTF** - 2 wins when clean, 0 in chop
- **2nd trade rule** - 0/4 profits on second trades

Track these obsessively.

---

## 📞 Need Help?

1. Check **SETUP.md** for installation issues
2. Check **GETTING_STARTED.md** for workflow
3. Check **README.md** for full documentation
4. Check **APP_STRUCTURE.md** for technical details

All docs are in the trading-app folder.

---

## 🚀 Next Steps

- [ ] Install Node.js
- [ ] Run `npm install` in trading-app folder
- [ ] Run `npm start`
- [ ] Log first demo trade
- [ ] Check Dashboard
- [ ] Check Goals
- [ ] Tomorrow: Log real trades

**You've got this.**
