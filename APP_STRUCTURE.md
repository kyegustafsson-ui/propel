# Trading Journal App - Architecture & Structure

## 📦 What Was Built

A complete **desktop trading journal application** with pattern recognition, rules auditing, and goal tracking.

---

## 🏗️ App Architecture

```
trading-app/
├── main.js                      # Electron main process, database, IPC handlers
├── preload.js                   # Secure context bridge for IPC
├── package.json                 # Dependencies and scripts
├── public/
│   └── index.html               # HTML entry point
├── src/
│   ├── index.js                 # React entry
│   ├── index.css                # Global styles
│   ├── App.jsx                  # Main app component
│   ├── App.css                  # App styles
│   ├── components/              # React components
│   │   ├── TradeLogger.jsx      # Quick trade entry form
│   │   ├── Dashboard.jsx        # Pattern analysis & stats
│   │   ├── GoalTracker.jsx      # Payout progress & goals
│   │   └── TranscriptParser.jsx # Meeting note parser
│   └── utils/
│       └── rulesEngine.js       # Trade rules auditor
├── SETUP.md                     # Installation guide
├── GETTING_STARTED.md           # Quick start guide
├── README.md                     # Full documentation
└── APP_STRUCTURE.md             # This file
```

---

## 🔧 Tech Stack

- **Framework:** Electron (desktop)
- **UI:** React 18
- **Database:** SQLite (better-sqlite3)
- **Styling:** CSS (dark theme)
- **Build:** npm, electron-builder

---

## 💾 Data Flow

```
User fills trade form
        ↓
Click "Lock Trade"
        ↓
Rules Engine audits (checks 9 rules)
        ↓
SQLite saves trade
        ↓
Memory Sync creates markdown file
        ↓
Markdown saved to Trading folder
        ↓
MEMORY.md index updated
```

---

## 📁 Key Files Explained

### main.js
**Responsibility:** Electron main process, database management

**What it does:**
- Initializes SQLite database
- Sets up Electron window
- Handles IPC communication
- Saves trades to database
- Syncs trades to markdown files

**Key functions:**
- `initializeDatabase()` - Creates tables for trades and patterns
- IPC handlers: `log-trade`, `get-trades`, `get-patterns`, `get-account-stats`, `sync-to-memory`

---

### src/App.jsx
**Responsibility:** Main React component, page router

**What it does:**
- Manages tab state (logger, dashboard, goals, transcript)
- Loads data from database
- Routes to components based on active tab
- Handles trade logging workflow

---

### src/components/TradeLogger.jsx
**Responsibility:** Quick trade entry form

**What it does:**
- Form with all trade fields
- Real-time R:R calculation
- Rules violation preview
- Submit trades to database

**Fields:**
- Date, entry time, setup type, direction, account
- Entry price, stop loss, take profit
- Exit price/time, result, grade, emotion
- Checkboxes for poor delivery and news events
- Notes textarea

---

### src/components/Dashboard.jsx
**Responsibility:** Data visualization and pattern analysis

**What it does:**
- Shows total trades, wins, losses, win rate
- Win rate by setup type (IFVG, Displacement, etc.)
- Pattern confirmation tracker
- Recent trades table with violations flagged
- Rule compliance summary

---

### src/components/GoalTracker.jsx
**Responsibility:** Goal progress and account tracking

**What it does:**
- Today's progress (wins/trades)
- Payout goal progress (5 winning days)
- Drawdown monitor (buffer remaining)
- Account balance projection
- Daily average needed calculation

---

### src/components/TranscriptParser.jsx
**Responsibility:** Auto-extract trades from meeting notes

**What it does:**
- Accepts raw transcript text
- Pattern matches for entry/exit prices
- Extracts setup type, direction, result
- Suggests trades for logging

---

### src/utils/rulesEngine.js
**Responsibility:** Rules auditing and compliance checking

**What it does:**
- Defines all 9 trading rules
- Audits each trade against rules
- Flags violations
- Calculates R:R automatically

**Rules:**
1. Clear HTF Structure
2. Trade with Structure Only
3. Confirmation Across All TFs
4. No Choppy Conditions
5. Check Economic Calendar
6. No Emotional Entries
7. No No-News Mondays
8. Max 1 Trade Per Day
9. ES/NQ Correlation

---

## 🗄️ Database Schema

### trades table
```sql
CREATE TABLE trades (
  id INTEGER PRIMARY KEY,
  date TEXT,
  setupType TEXT,
  direction TEXT,
  entryPrice REAL,
  exitPrice REAL,
  entryTime TEXT,
  exitTime TEXT,
  stopLoss REAL,
  takeProfit REAL,
  riskReward REAL,
  result TEXT,
  emotion TEXT,
  grade TEXT,
  notes TEXT,
  violations TEXT (JSON array),
  account TEXT,
  createdAt TEXT
)
```

### patterns table
```sql
CREATE TABLE patterns (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE,
  description TEXT,
  hitCount INTEGER,
  winCount INTEGER,
  createdAt TEXT
)
```

---

## 📡 IPC Communication

**From React → Electron:**

```javascript
// Log a trade
window.tradingAPI.logTrade(tradeData)

// Get all trades
window.tradingAPI.getTrades()

// Get patterns
window.tradingAPI.getPatterns()

// Get stats
window.tradingAPI.getAccountStats()

// Sync to memory files
window.tradingAPI.syncToMemory(tradeData)
```

---

## 🔄 Data Persistence

### Local Database
- Location: `C:\Users\[User]\AppData\Local\trading-journal-app\trades.db`
- Format: SQLite (binary, fast, queryable)
- Backup: Copy .db file regularly

### Memory Files
- Location: `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\`
- Format: Markdown (readable, searchable)
- Naming: `trade_YYYYMMDD.md`
- Index: `MEMORY.md` (pointer file)

Both systems sync automatically.

---

## 🎨 UI Theme

**Color Scheme:**
- Background: `#0a0e27` (dark blue)
- Secondary: `#1a1f3a` (slightly lighter)
- Accent Blue: `#3b82f6` (primary CTA)
- Accent Green: `#10b981` (wins/success)
- Accent Red: `#ef4444` (losses/danger)
- Text: `#e0e0e0` (light)

**Layout:**
- Sidebar: 200px fixed, nav buttons
- Header: Summary bar with title
- Content: Scrollable main area with cards
- Responsive: Works on 1280x900 and up

---

## 🚀 How to Run

```bash
# Install dependencies
npm install

# Start in development mode (auto-reload)
npm start

# Build for production
npm run react-build

# Create standalone executable
npm run build
```

---

## 📊 Current State

✅ **Fully Functional:**
- Trade logging and rules audit
- Pattern tracking by setup type
- Goal/payout progress tracking
- Memory file syncing
- Transcript parsing (basic)
- Dashboard with stats
- Account projections

⚠️ **Manual workflow:**
- Updating trade results (edit markdown file in Trading folder)
- Closing trades (update file after market)

📋 **Potential enhancements:**
- Edit/update trades UI
- Delete trades
- Replay a session (chart viewer)
- Email daily summaries
- Webhook alerts (price hits SL/TP)
- Mobile companion app

---

## 🔐 Security & Privacy

- **Local-only:** No cloud, no servers, no tracking
- **Database:** SQLite, encrypted at rest possible
- **Files:** Markdown in your OneDrive (your backup)
- **Context isolation:** Electron security enabled
- **IPC isolation:** Preload validates all messages

Your data never leaves your computer.

---

## 📝 Configuration

No config file needed. App uses defaults:

- **Account:** XFA #2 (changeable per trade)
- **Risk:** 1% per trade (calculated in R:R)
- **Timeframes:** 1m, 3m, 4hr (referenced in rules)
- **Setup types:** IFVG, Displacement, Neutral Bias + LTF, TP Overrun, Clean HTF, Poor Delivery Filter

All are customizable in the UI.

---

## 🧪 Testing

To test the app:

1. **Log a demo trade** with all fields
2. **Check dashboard** - should appear in "Recent Trades"
3. **Check goals** - should increment trade count
4. **Check Trading folder** - should have new markdown file
5. **Edit markdown file** - change result to WIN
6. **Refresh dashboard** - should show updated stats

---

## 📞 Maintenance

### Weekly
- Check `trades.db` file exists and growing
- Verify markdown files being created
- Monitor drawdown in Goals tab

### Monthly
- Backup `trades.db` to external drive
- Review pattern data in Dashboard
- Analyze win rate by setup

### Quarterly
- Archive old trades (before Q1, Q2, etc)
- Review rules - do any need updating?
- Check if new patterns emerging

---

## 🎓 Learning

As you use the app, you'll discover:
- Which setups actually win (empirical edge)
- Which rules matter most (compliance score)
- Your best time of day (if you log consistently)
- Your emotional triggers (tracked in emotion field)
- Your drawdown management (the hardest skill)

Log consistently for 50+ trades to see real patterns.

---

## 🏁 You're Done

The app is complete and ready to use. It will:

1. **Log your trades** faster than pen and paper
2. **Audit your rules** automatically
3. **Track patterns** empirically (not gut feeling)
4. **Sync to memory** so future Claude sessions have context
5. **Project your account** toward payout

Start logging. The discipline is the edge.
