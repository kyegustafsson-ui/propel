# 🚀 Getting Started with Your Trading App

You now have a **desktop trading journal** that:
- Logs trades in **30 seconds**
- Audits every trade against your **9 rules**
- Tracks which **setups win**
- **Syncs to your memory** automatically

---

## Installation (Do This First)

### Prerequisites
- **Windows 10+** or Mac
- **Node.js** from https://nodejs.org (LTS version)

### Install Steps

1. **Open Command Prompt** (Windows) or **Terminal** (Mac)

2. **Go to the app folder:**
   ```bash
   cd "C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\trading-app"
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```
   (Wait 2-3 minutes)

4. **Start the app:**
   ```bash
   npm start
   ```

Done. You'll see the desktop window open.

---

## Your First Trade

### During Market Hours (Quick Log)

1. Click **📝 Log Trade** tab
2. Fill in:
   - **Time:** 9:41 AM → enter as `09:41`
   - **Setup:** IFVG, Displacement, etc.
   - **Entry:** 29,226.50
   - **Stop:** 29,190.25 (where you're wrong)
   - **TP:** 29,262.25 (where you're right)
   - **Emotion:** Calm or Anxious?
   - **Notes:** Brief context
3. Click **🔒 LOCK TRADE & SYNC**

Takes 30 seconds. Done.

### Evening (Update Result)

Update the markdown file in your Trading folder:
- Open: `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\trade_20260515.md`
- Change `Result` from `PENDING` to `WIN` or `LOSS`
- Change `Exit` to your actual exit price

---

## What Happens Automatically

When you lock a trade:

1. ✓ **Rules audit** - Checked against 9 rules
2. ✓ **Pattern tracking** - Logged which setup was used
3. ✓ **Memory sync** - Saved to `trade_YYYYMMDD.md`
4. ✓ **Stats update** - Dashboard updated instantly

---

## The 4 Tabs

### 📝 Log Trade
Quick entry form. Takes 30 seconds. Hit the button and move on.

### 📊 Dashboard
See the data. Win rates by setup. Which patterns actually hit. Rule violations flagged.

### 🎯 Goals
Track your payout. Shows how many wins you need, drawdown buffer, account projection.

### 📄 Parse Notes
Paste a meeting transcript. App extracts trades. Click to save.

---

## Key Features

### Rules Engine
Your 9 rules are audited on every trade:
1. Clear HTF Structure
2. Trade with Structure Only
3. Confirmation Across All TFs
4. No Choppy Conditions
5. Check Economic Calendar
6. No Emotional Entries
7. No No-News Mondays
8. Max 1 Trade Per Day
9. ES/NQ Correlation

Violations flagged automatically.

### Pattern Tracking
The app tracks:
- **Displacement** - How many times it showed up, how many won
- **IFVG** - Same
- **Neutral Bias + LTF** - Same
- **TP Overrun** - Same
- **Clean HTF** - Same
- **Poor Delivery Filter** - Same

You'll see which patterns are actually working for you.

### Memory Sync
Every trade becomes a markdown file:
```
C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\trade_20260515.md
```

Readable, searchable, human-friendly. Future Claude conversations can read these.

---

## Example Trade Log

What gets created:

```markdown
# Trade Log — 2026-05-15

**Account:** XFA #2 | **Setup:** IFVG

---

## Trade Details

| Field | Value |
|-------|-------|
| Direction | Long |
| Entry | 29226.50 @ 09:41 |
| Exit | 29262.25 @ 10:15 |
| Stop Loss | 29190.25 |
| Take Profit | 29262.25 |
| R:R | 1:1.54 |
| Result | WIN |
| Emotion | Calm |
| Grade | A |

---

## Rule Violations

- None

---

## Notes

CPI day reaction play. Waited 70+ minutes. Clean displacement.
```

---

## Daily Routine

### Morning
✓ Check dashboard - see what setup to look for
✓ Open app during market hours

### During Session
✓ See a setup? Click "Log Trade"
✓ Fill in quickly (30 sec)
✓ Click "Lock & Sync"

### Evening
✓ Open the markdown file created
✓ Update the Result (WIN/LOSS)
✓ Update Exit price/time

### Weekly
✓ Check Dashboard to see patterns
✓ Check Goals to see payout progress
✓ Review which setups are working

---

## Troubleshooting

**App won't start?**
- Make sure Node.js is installed: `node --version`
- Delete `node_modules`, run `npm install` again
- Restart computer

**Trades not syncing?**
- Check folder exists: `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\`
- Verify you have write permissions
- Try creating a test file there

**Can't find database?**
- It's hidden: `C:\Users\[YourName]\AppData\Local\trading-journal-app\trades.db`
- All trades are safe there

---

## Next Steps

1. **Install** and run the app
2. **Log one demo trade** to see the flow
3. **Check Dashboard** to see patterns
4. **Check Goals** to see payout progress
5. **Tomorrow:** Log a real trade

You're now tracking your trading like a professional. Keep logging. The patterns will emerge.

---

## Support

All data is stored locally on your computer:
- Database: SQLite (backed up)
- Files: Markdown (human-readable)
- Sync: Your Trading folder (in OneDrive, so redundant)

Nothing is sent to servers. Everything is yours.

**Keep the discipline. Log the trades. Watch the patterns.**
