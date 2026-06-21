# EdgeX

**Version:** 1.2.5  
**Status:** Production-Ready

Professional trading analysis with pattern recognition, rule auditing, real-time validation, and data backup.

## Features

- 📝 **7-Step Trade Logger** — Comprehensive form with real-time validation
- 📊 **Performance Dashboard** — Win rate, P&L curves, pattern analytics
- 🎯 **Pattern Recognition** — Track and analyze what works for you
- 📋 **Rule Auditing** — Automatic compliance checking against your rules
- 🎯 **Goal Tracking** — Daily and weekly targets with progress tracking
- 🌙 **Dark/Light Theme** — 8 font options for comfort
- 💾 **Data Export** — CSV and JSON backup, no cloud dependency
- ✓ **Type-Safe** — Full JSDoc type checking (no TypeScript compiler needed)

## Installation

### Option 1: Download Installer

Download `EdgeX-Setup-1.2.5.exe` from releases and run it.

### Option 2: Direct Executable

Download `EdgeX-1.2.5-portable.exe` and run directly (no installation needed).

### Option 3: Build from Source

```bash
git clone <repo>
cd trading-app
npm install
npm run electron-build-win
```

## Development

### Prerequisites

- Node.js 16+ 
- npm 8+

### Setup

```bash
# Install dependencies
npm install

# Start dev server (React on port 3000)
npm start

# In another terminal, start Electron
npm run electron-dev
```

### Building

**Production Build:**
```bash
npm run build
```

**Windows Installer + Executable:**
```bash
npm run electron-build-win
```

Output: `dist/TradingJournal-1.2.2.exe`

## Project Structure

```
trading-app/
├── src/
│   ├── components/       # React UI components
│   ├── hooks/            # Custom hooks (useFormValidation, useError, useSettings)
│   ├── utils/            # Business logic (RulesEngine, FormValidator, ExportUtils)
│   ├── App.jsx           # Root component with routing
│   └── ThemeContext.jsx  # Global theme provider
├── electron/
│   └── main.js           # Electron entry point
├── public/
│   └── index.html        # HTML entry point
├── package.json          # Dependencies and scripts
├── jsconfig.json         # Type checking config
├── ARCHITECTURE.md       # System design and data flow
├── COMPONENTS.md         # Component reference
├── HOOKS.md             # Custom hooks guide
├── UTILS.md             # Utility functions reference
└── README.md            # This file
```

## Documentation

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — System design, data flow, type safety strategy
- **[COMPONENTS.md](./COMPONENTS.md)** — UI components reference and API
- **[HOOKS.md](./HOOKS.md)** — Custom hooks guide
- **[UTILS.md](./UTILS.md)** — Utility functions and business logic

**Read ARCHITECTURE.md first** to understand the app structure.

## Usage

### Logging a Trade

1. Click "📝 Log Trade"
2. Go through 7 steps:
   - Date & Time
   - Patterns used
   - Entry details (price, stop, target)
   - Risk management
   - Exit details
   - Screenshot (optional)
   - Psychology notes
3. System audits against your rules
4. Trade saved to journal

### Reviewing Performance

1. Click "📊 Dashboard"
2. View:
   - Win/loss stats
   - P&L curve
   - Pattern performance
   - Trade list with filters

### Setting Goals

1. Click "🎯 Goals"
2. Set daily or weekly targets
3. Track progress in real-time
4. View achievement percentage

### Managing Rules

1. Click ⚙️ Settings
2. Go to "📋 Rules" tab
3. Create custom trading rules
4. Rules are automatically checked on trade entry

### Exporting Data

1. Click ⚙️ Settings
2. Go to "ℹ️ About" tab
3. Click:
   - "📥 Export CSV" — Download trades as CSV
   - "💾 Export Backup" — Download full backup (JSON)

### Importing Data

1. Create backup export (JSON)
2. Share with friend or restore later
3. File is timestamped: `trading-journal-backup-2026-05-19.json`

## Configuration

### Theme

Change in Settings → Display

- Dark mode (default)
- Light mode

### Font

8 options in Settings → Display

- JetBrains Mono (monospace, for data)
- IBM Plex Mono
- Inter
- Josefin Sans
- Ranade
- Manrope
- Sreda
- Comic Sans MS

### Accounts

Manage multiple accounts in Settings → Accounts

- Create new account
- Track performance separately per account

### Patterns

Define custom patterns in Settings → Patterns

- Defaults: CISD, IFVG, FVG, ATH, EQH, EQL, Data High, Displacement
- Add your own patterns
- Track performance by pattern

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl+L` | Open Log Trade |
| `Ctrl+D` | Open Dashboard |
| `Ctrl+G` | Open Goals |

(Use `Cmd` on Mac)

## Troubleshooting

### App won't start

**Error:** `react-scripts is not recognized`

**Fix:** Run `npm install` to restore dependencies

### Type errors in console

**Error:** JSDoc type checking warnings

**Fix:** Check jsconfig.json is present and valid. See ARCHITECTURE.md for type strategy.

### Data not saving

**Check:**
- Open DevTools (F12)
- Go to Application tab
- Check localStorage has data

**If empty:**
- Use Settings → About → "Generate Sample Data"
- Or export from backup file

### Performance is slow

**Optimization tips:**
- Clear old trades you don't need
- Close other browser tabs
- Restart app

## Data Privacy

- ✅ All data stored locally (no cloud)
- ✅ No external servers (except optional AI mode)
- ✅ You control your data
- ✅ CSV/JSON exports are unencrypted

**Note:** localStorage is not encrypted. If malware runs on your machine, trade data could be exposed.

## Support

For issues or feature requests, create an issue in the repository.

## Development Roadmap

**Phase 1: Core Stability** ✓ COMPLETE
- Real-time form validation
- Error handling
- Data backup & export
- Dead code removal

**Phase 2: Type Safety** ✓ COMPLETE
- JSDoc type annotations
- jsconfig.json type checking
- Production .exe built and tested

**Phase 3: Polish** (In Progress)
- Code documentation ✓
- User guide (coming)
- Accessibility (coming)
- UI refinements (coming)

**Phase 4: Launch Prep** (Planned)
- Auto-update system
- Privacy policy & TOS
- Release notes
- Commercial packaging

## Technology Stack

- **Frontend:** React 18.2.0
- **Desktop:** Electron 27.0.0
- **Build:** electron-builder 26.8.1
- **Type Safety:** JSDoc + jsconfig.json
- **Storage:** Browser localStorage
- **Styling:** CSS variables (no CSS-in-JS)

## License

Proprietary — Trading app for personal use

## Contributing

Code contributions welcome via pull request. Please follow existing code style:

- Use JSDoc for all functions
- Follow existing component patterns
- Test before submitting PR

## Version History

### v1.2.5 (May 26, 2026)
- ✅ Fixed weekly goals feature (added missing localStorage methods)
- ✅ Fixed accounts persistence across components (synced via props)
- ✅ Replaced browser alert() dialogs with themed error messages in WeeklyGoals
- ✅ Accounts now update in real-time when added in Settings

### v1.2.4 (May 26, 2026)
- ✅ Phase 4 complete: Rebranding to EdgeX
- ✅ Removed default pattern list (users define custom patterns only)
- ✅ Removed test trade data on startup
- ✅ Replaced browser confirm() with custom themed modals
- ✅ GitHub repository created and pushed

### v1.2.3 (May 22, 2026)
- ✅ All features complete and tested
- ✅ Ready for Phase 4 launch prep

### v1.2.2 (May 19, 2026)
- ✅ Code documentation complete (ARCHITECTURE.md, COMPONENTS.md, HOOKS.md, UTILS.md)
- ✅ Version bumped for documentation release

### v1.2.1 (May 18, 2026)
- ✅ Phase 2 complete: TypeScript via JSDoc
- ✅ Full production .exe built and tested
- ✅ jsconfig.json enabled for type safety

### v1.2.0 (May 16, 2026)
- ✅ Phase 1 complete: Core stability
- ✅ Real-time validation
- ✅ Error handling system
- ✅ Data export/import

---

**Need help?** Check ARCHITECTURE.md or the relevant guide (COMPONENTS.md, HOOKS.md, UTILS.md).

**Ready to contribute?** Fork the repo and submit a PR!

**Found a bug?** Open an issue with reproduction steps.
