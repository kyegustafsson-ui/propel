# Components Guide

**Version:** 1.2.2

Complete reference for all React components in the app.

---

## Core Components

### App.jsx

**Purpose:** Root component with tab routing and global state management

**Responsibilities:**
- Manage active tab state (logger, dashboard, visual, goals)
- Load trades, patterns, stats from localStorage
- Handle trade logging workflow
- Keyboard shortcuts (Ctrl+L, Ctrl+D, Ctrl+G)

**Key State:**
```javascript
- activeTab: 'logger' | 'dashboard' | 'visual' | 'goals'
- goalsSubTab: 'daily' | 'weekly'
- trades: Trade[]
- patterns: Pattern[]
- stats: {wins, totalTrades, winRate}
```

**Props:** None (root component)

**Functions:**
- `loadData()` — Fetch trades/patterns/stats from API
- `handleTradeLocked(tradeData)` — Save logged trade
- `handleDeleteTrade(tradeId)` — Remove trade from journal

---

### TradeLoggerSlides.jsx

**Purpose:** 7-step form for logging new trades

**Steps:**
1. Date & Time picker
2. Patterns selector
3. Entry details (price, stop, target)
4. Risk management
5. Exit details
6. Screenshot attachment
7. Psychology notes

**Props:**
```javascript
{
  onTradeLocked: (tradeData) => void,
  isLoading: boolean
}
```

**Validation:**
- Real-time field validation via useFormValidation
- Rules engine audit on submit
- Visual feedback (green/red borders)

**Output:** Trade object with entry, exit, risk/reward, violations

---

### Dashboard.jsx

**Purpose:** Performance analytics and trade overview

**Sections:**
- Win/loss stats (count, percentage)
- P&L curve chart
- Pattern performance breakdown
- Trade list with filters
- Monthly stats modal

**Props:**
```javascript
{
  trades: Trade[],
  patterns: Pattern[],
  stats: {wins, totalTrades, winRate, totalPnL},
  onDeleteTrade: (tradeId) => void
}
```

**Features:**
- Sortable trade table
- Pattern performance ranking
- P&L visualization
- Delete trade functionality

---

### VisualData.jsx

**Purpose:** Charts and data visualization

**Charts:**
- P&L curve over time
- Win/loss ratio pie chart
- Pattern performance bar chart
- Monthly performance breakdown

**Props:**
```javascript
{
  trades: Trade[],
  stats: object
}
```

**Libraries:** Chart.js or recharts for visualizations

---

### GoalTracker.jsx

**Purpose:** Daily goal management and progress tracking

**Features:**
- Set daily targets (wins, max loss, R:R minimum)
- Track progress in real-time
- Color-coded status (on track / warning / failed)
- Achievement percentage

**Props:**
```javascript
{
  trades: Trade[],
  stats: object
}
```

**Goals Tracked:**
- Target number of trades
- Win rate minimum
- Risk per trade
- Max daily loss limit

---

### WeeklyGoals.jsx

**Purpose:** Weekly goal aggregation and review

**Features:**
- Set weekly targets
- Aggregate daily data
- Week-over-week comparison
- Achievement summary

**Props:** None (uses global state)

---

### Settings.jsx

**Purpose:** Configuration and customization

**Tabs:**
- **Display** — Theme (dark/light), font selection (8 options)
- **Accounts** — Add/remove trading accounts
- **Patterns** — Create custom patterns beyond defaults
- **Rules** — Create custom trading rules
- **AI Mode** — Enable/disable AI trade analysis
- **Help** — Documentation and keyboard shortcuts
- **About** — App info, export/import, danger zone

**Features:**
- Theme persistence via useSettings
- Custom pattern management
- Rule creation and editing
- Data export (CSV + JSON backup)
- Data import from backup
- Clear all data button

**Key Functions:**
- `toggleTheme()` — Switch dark/light mode
- `changeFont(fontName)` — Update font globally
- `addPattern()` / `removePattern()` — Manage patterns
- `addRule()` / `editRule()` / `removeRule()` — Manage rules
- `toggleAiMode()` — Enable AI analysis

---

### ErrorModal.jsx

**Purpose:** Display errors with retry option

**Props:**
```javascript
{
  isOpen: boolean,
  title: string,
  message: string,
  error: any,
  onClose: () => void,
  onRetry: () => void | null
}
```

**Features:**
- Modal overlay with error details
- Retry button if applicable
- Close button to dismiss
- Stack trace in dev mode

---

### ErrorBoundary.jsx

**Purpose:** React error boundary to catch component crashes

**Behavior:**
- Catches errors in child components
- Displays fallback UI
- Logs error for debugging
- Allows app to stay running

**Props:**
```javascript
{
  children: ReactNode
}
```

---

### ThemeContext.jsx

**Purpose:** Global theme provider

**Context:**
```javascript
{
  theme: 'dark' | 'light',
  toggleTheme: () => void,
  font: string,
  changeFont: (fontName: string) => void
}
```

**Usage:**
```javascript
const { theme, toggleTheme } = useContext(ThemeContext);
```

---

## Presentational Components

### Trade List Row

Displays single trade in table with:
- Date, time, symbol, direction
- Entry/exit prices
- Risk/reward
- Result (Win/Loss)
- Delete button

---

### Pattern Pill

Small badge showing pattern name and performance:
- Background color: success (green) / warning (yellow) / danger (red)
- Text: pattern name + win rate %

---

### Stat Box

Metric display with:
- Large number (stat value)
- Small label (stat name)
- Optional trend indicator (↑ ↓)

---

## Component Communication

**Data Flow:**
```
App (holds all state)
  ├─ TradeLoggerSlides (receives onTradeLocked callback)
  ├─ Dashboard (receives trades, stats, onDeleteTrade)
  ├─ VisualData (receives trades, stats)
  ├─ GoalTracker (receives trades, stats)
  └─ Settings (accesses localStorage directly + useSettings hook)
```

**Prop Drilling:** Minimized by using localStorage for shared state

**State Lifting:** All state in App.jsx, passed down to children

---

## Adding a New Component

1. **Create file** in `src/components/MyComponent.jsx`
2. **Add JSDoc** for props:
   ```javascript
   /**
    * MyComponent description
    * @param {Object} props
    * @param {string} props.title - Component title
    * @returns {JSX.Element}
    */
   function MyComponent({ title }) {
     return <div>{title}</div>;
   }
   ```
3. **Import in App.jsx**
4. **Add to routing** in render section
5. **Test** with mock data

---

## Component Best Practices

- **Keep components small** — Single responsibility
- **Use hooks** for state (useState, useCallback, useMemo)
- **Pass JSDoc types** for all props
- **Use CSS variables** for colors/sizes (avoid hardcoded values)
- **Memoize callbacks** in parent if passing to children
- **Extract reusable logic** to custom hooks

---

## Debugging Components

**Check console for errors:**
- Open DevTools (F12)
- Check Console tab
- Look for React warnings about missing keys, render issues

**Check state:**
- Use React DevTools extension
- Inspect component props and state
- Check localStorage in Application tab (F12)

**Test component in isolation:**
- Temporarily change App.jsx to render only that component
- Pass mock props
- Verify behavior

---

## Components Checklist

- [x] App.jsx — Root with routing
- [x] TradeLoggerSlides.jsx — 7-step logger
- [x] Dashboard.jsx — Performance analytics
- [x] VisualData.jsx — Charts
- [x] GoalTracker.jsx — Daily goals
- [x] WeeklyGoals.jsx — Weekly review
- [x] Settings.jsx — Configuration
- [x] ErrorModal.jsx — Error display
- [x] ErrorBoundary.jsx — Error catching
- [x] ThemeContext.jsx — Theme provider

All components are fully typed with JSDoc.
