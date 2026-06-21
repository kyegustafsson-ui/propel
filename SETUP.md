# Trading Journal App - Setup Guide

## ⚡ Quick Start (5 minutes)

### Step 1: Install Node.js

Download and install Node.js from: https://nodejs.org
- Choose the LTS (Long Term Support) version
- Click "Install"
- Accept defaults

Verify it worked:
```
node --version
npm --version
```

Both should show version numbers.

### Step 2: Install App Dependencies

Open Command Prompt and run:
```bash
cd "C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\trading-app"
npm install
```

This downloads all packages (2-3 minutes, ~500MB).

### Step 3: Start the App

Run:
```bash
npm start
```

Wait for the desktop window to open. You'll see:
- A React dev server starting on http://localhost:3000
- The Electron desktop window launching with the trading app

**That's it!** The app is running.

---

## 🎯 First Trade Log

1. Click **"📝 Log Trade"** tab
2. Fill in the quick entry form:
   - Date: Today (auto-filled)
   - Entry Time: 9:41 AM (in 24-hour format: 09:41)
   - Setup Type: IFVG (dropdown)
   - Direction: Long (dropdown)
   - Entry Price: 29226.50
   - Stop Loss: 29190.25
   - Take Profit: 29262.25
   - Result: Pending (you'll update this later)
   - Grade: A
   - Emotion: Calm & Collected
   - Account: XFA #2

3. Click **"🔒 LOCK TRADE & SYNC"**

That's it! The trade is:
- Saved to local database
- Rules audit ran (checked all 9 rules)
- Written to a markdown file in your Trading folder

---

## 📁 Where Your Data Lives

**Database:** `C:\Users\[YourName]\AppData\Local\trading-journal-app\trades.db`

**Memory Files:** `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\`
- Each trade creates a file: `trade_20260515.md`
- Index updated: `MEMORY.md`

---

## 🔧 Troubleshooting

### Problem: "npm: command not found"
**Solution:** Node.js isn't installed or not in PATH. 
- Restart your computer after installing Node.js
- Or reinstall Node.js and choose "Add to PATH" during install

### Problem: "Port 3000 is already in use"
**Solution:** Another process is using port 3000.
- Kill the process: `netstat -ano | findstr :3000`
- Or just close other Node.js apps

### Problem: App won't load data
**Solution:** Check database path exists
- Go to: `C:\Users\[YourName]\AppData\Local\`
- Create folder: `trading-journal-app` if it doesn't exist

### Problem: Trades not syncing to memory files
**Solution:** Check folder permissions
- Make sure `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\` is writable
- Try creating a test file in that folder to verify

---

## 💾 Backing Up Your Data

Your trades are stored in:
1. **SQLite database** - `trades.db` (main backup)
2. **Markdown files** - `trade_*.md` (human-readable backup)

To backup:
- Copy the `trades.db` file to a secure location weekly
- Or zip the entire `trading-app` folder

---

## 🚀 Next Steps

1. **Log a few trades** - Get comfortable with the quick entry form
2. **Check Dashboard** - See pattern analysis and win rates
3. **Check Goals** - Track progress toward payout
4. **Parse a transcript** - Paste meeting notes to auto-extract trades

---

## 📞 Common Tasks

### Update a trade result (W/L) after market close
- Currently: You'd need to edit the markdown file manually
- Future: Will add UI to edit/update trades

### Export trades to CSV
- All trades are in `trades.db` (SQLite format)
- Can be exported via database tools

### Check memory files
- Open: `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\`
- Each file is markdown, readable in any text editor

---

## ✅ You're Ready!

The app is now live and synced to your memory system. Every trade you log:
- Gets audited against your 9 rules
- Is analyzed for patterns
- Appears in your memory folder as markdown

Start logging and watch the patterns emerge!
