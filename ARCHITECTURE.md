# Trading Journal App — Architecture Guide

**Version:** 1.2.2  
**Last Updated:** May 19, 2026

## Overview

A professional Electron + React desktop application for trading journal management, pattern recognition, and rule-based trade auditing. Fully type-safe with JSDoc annotations.

**Key Features:**
- 7-step trade logging with visual validation
- Rule compliance auditing
- Pattern recognition and analytics
- Daily/weekly goal tracking
- Dark/light theme with 8 font options
- CSV/JSON data export and backup
- Local-first storage (no external servers)

---

## Project Structure

```
trading-app/
├── public/
│   ├── electron.js          # Electron main process entry
│   └── index.html           # React entry point
├── src/
│   ├── components/          # React UI components
│   ├── hooks/               # Custom React hooks
│   ├── utils/               # Utilities and business logic
│   ├── App.jsx              # Root component with routing
│   ├── App.css              # Global styles + theme variables
│   ├── ThemeContext.jsx     # Theme/dark mode provider
│   └── index.js             # React DOM mount
├── electron/
│   └── main.js              # Electron main process
├── package.json             # Dependencies and scripts
├── jsconfig.json            # Type checking config
└── electron-builder.yml     # Electron packaging config
```

---

## Architecture Layers

### 1. **Presentation Layer (Components)**

React components organized by feature:

- **TradeLoggerSlides.jsx** — 7-step form for logging trades
- **Dashboard.jsx** — Performance stats, win rate, P&L curves
- **VisualData.jsx** — Charts and pattern analytics
- **GoalTracker.jsx** — Daily goal tracking
- **WeeklyGoals.jsx** — Weekly goal management
- **Settings.jsx** — Theme, accounts, patterns, rules, AI mode
- **ErrorModal.jsx** — Error display and retry logic
- **ErrorBoundary.jsx** — React error boundary wrapper

**State Management:** Local React state + localStorage for persistence

### 2. **Business Logic Layer (Utils & Hooks)**

**Utilities:**
- `formValidator.js` — Real-time field validation with visual feedback
- `rulesEngine.js` — Trade compliance auditing against rules
- `exportUtils.js` — CSV/JSON export and backup import
- `errorHandler.js` — Error formatting and logging
- `localStorageAPI.js` — Data persistence abstraction
- `generateSampleData.js` — Demo data generation
- `aiAnalyzer.js` — Optional AI trade insights (Claude API)

**Custom Hooks:**
- `useFormValidation.js` — Form state + validation management
- `useError.js` — Error state and display
- `useSettings.js` — Settings persistence and access

### 3. **Data Layer (localStorage)**

All data stored locally in browser localStorage:

```javascript
{
  "trades": [...],              // Array of trade objects
  "patterns": [...],            // User-defined patterns
  "tradingRules": [...],        // User trading rules
  "tradingAccounts": [...],     // Account list
  "customPatterns": [...],      // Custom patterns
  "aiModeEnabled": boolean,     // AI mode toggle
  "theme": "dark"|"light",      // Theme preference
  "font": "jetbrains"|...,      // Font choice
}
```

### 4. **Desktop Integration (Electron)**

**electron/main.js:**
- Creates BrowserWindow for React app
- Handles window lifecycle
- Integrates with system (file dialogs, native menus)
- Auto-update capability via electron-updater

**Packaging:** electron-builder creates Windows .exe installer

---

## Data Flow

### Trade Logging Flow

```
User Input (TradeLoggerSlides)
    ↓
Form Validation (useFormValidation)
    ↓
Rules Auditing (RulesEngine.auditTrade)
    ↓
Trade Enhancement (add violations, risk/reward)
    ↓
Storage (localStorage.trades)
    ↓
Dashboard Update (re-renders from new data)
```

### Rule Compliance Flow

```
Logged Trade
    ↓
RulesEngine.checkRuleCompliance()
    ↓
Compare against rules in localStorage
    ↓
Generate compliance report (passed/failed/score)
    ↓
Display in Dashboard
```

### Export/Import Flow

```
User clicks Export
    ↓
ExportUtils.exportAsJSON() or exportTradesAsCSV()
    ↓
Generate file content with timestamp
    ↓
Browser download triggered
    ↓
File saved to user's Downloads
```

---

## Type Safety

**Strategy:** JSDoc + jsconfig.json (no TypeScript compilation)

**jsconfig.json Settings:**
- `checkJs: true` — Validate all JavaScript
- `strict: true` — Strict type checking
- Enables IDE autocomplete and error detection

**Typed Files:**
- formValidator.js — ValidationResult, FieldStyle typedefs
- useFormValidation.js — FormState typedef
- rulesEngine.js — Trade, Rule, ComplianceReport types
- exportUtils.js — Trade, ExportData types
- useError.js — ErrorState, UseErrorReturn types

All functions have JSDoc @param and @return annotations.

---

## Theme System

**CSS Variables Approach:**

```css
:root {
  /* Dark mode (default) */
  --bg-primary: #1a1a1a;
  --text-primary: #ffffff;
  --accent-primary: #3b82f6;
  --accent-success: #10b981;
  --accent-danger: #ef4444;
  /* ... more colors */
}

[data-theme="light"] {
  /* Light mode overrides */
  --bg-primary: #ffffff;
  --text-primary: #1a1a1a;
  /* ... */
}
```

**Fonts:** 8 options via @font-face + CSS variable swap

---

## State Management Pattern

**No Redux/Context for simplicity:**

1. **Component State** — Local useState() for UI state
2. **localStorage** — Persistent storage for trades, settings, rules
3. **Custom Hooks** — Encapsulate state logic (useFormValidation, useSettings)

**Why?** Low complexity, no additional dependencies, sufficient for single-user app.

---

## Build & Deployment

**Development:**
```bash
npm start
```
Starts React dev server on port 3000

**Production Build:**
```bash
npm run build
```
Creates optimized React bundle in `build/` folder

**Desktop Package:**
```bash
npm run electron-build-win
```
- Runs `npm run build` first
- Packages with electron-builder
- Creates `dist/TradingJournal-1.2.2.exe` installer

**Size:** ~687 MB (includes Electron runtime, all dependencies)

---

## Key Design Decisions

### 1. **Local-First Storage**
- No cloud sync (user retains full data control)
- All data in localStorage (no backend)
- Can be extended with cloud sync in v2.0

### 2. **JSDoc Instead of TypeScript**
- Faster development (no compilation step)
- Type checking via IDE
- Smaller final bundle
- Can migrate to TS later if needed

### 3. **Electron for Desktop**
- Cross-platform capability (Windows first, Mac/Linux possible)
- Native OS integration (file dialogs, taskbar, etc)
- Bundled with app (no external dependencies)

### 4. **Rule-Based Auditing**
- Rules defined by user (customizable)
- Violations flagged at trade entry
- Promotes discipline and pattern recognition

### 5. **CSS Variables for Theming**
- No styled-components or CSS-in-JS complexity
- Fast theme switching
- Easy to customize

---

## Extension Points

### Adding a New Utility

1. Create `src/utils/newUtil.js`
2. Export default function/object with JSDoc types
3. Import in components that need it

Example:
```javascript
/**
 * @param {string} input - Input value
 * @returns {string} Processed value
 */
export const processValue = (input) => {
  // implementation
};
```

### Adding a New Component

1. Create `src/components/NewComponent.jsx`
2. Import in App.jsx
3. Add to routing/tab system

### Adding a New Rule

1. User creates rule in Settings tab
2. Stored in localStorage['tradingRules']
3. RulesEngine checks it on trade audit

### Adding a Custom Hook

1. Create `src/hooks/useNewHook.js`
2. Implement with useState/useCallback
3. Add JSDoc @typedef for return type
4. Import in component

---

## Performance Considerations

- **Polling:** 5-second refresh interval (trades, patterns, stats)
- **Re-renders:** Optimized via useCallback dependencies
- **localStorage:** Acceptable for <10,000 trades; consider DB migration beyond that

---

## Security Notes

- **Local Storage:** Unencrypted (user data at rest is exposed to malware on their machine)
- **No Authentication:** Single-user app, no login needed
- **AI Mode:** Claude API key stored in backend server (never in app)

---

## Future Roadmap

**v1.3 (Phase 4: Launch)**
- Auto-update system
- Privacy policy & TOS
- Release notes

**v2.0**
- Cloud sync (optional)
- Mobile companion app
- Advanced backtesting
- API for third-party integrations

---

## Dependencies Overview

**Production:**
- `react@18.2.0` — UI framework
- `electron@27.0.0` — Desktop framework
- `electron-builder@26.8.1` — Packaging
- `electron-updater@6.1.1` — Auto-update

**Dev:**
- `react-scripts@5.0.1` — Build tooling
- `concurrently@8.0.0` — Run scripts in parallel

---

## Getting Help

- **Type Errors?** Check jsconfig.json and JSDoc in relevant file
- **Storage Issues?** Check localStorage in DevTools (F12 → Application tab)
- **Build Fails?** Run `npm install` to restore node_modules
- **Component Not Rendering?** Check App.jsx routing logic

---

**Questions?** Review the specific component/utility files — each has detailed JSDoc comments.
