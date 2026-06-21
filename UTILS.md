# Utilities Reference

**Version:** 1.2.2

All utility functions and business logic modules.

---

## FormValidator

**File:** `src/utils/formValidator.js`

**Purpose:** Real-time field validation with visual feedback

**API:**

### `required(value, fieldName)`
Validates field is not empty
```javascript
FormValidator.required(value, 'Entry Price')
// Returns: { isValid: true, error: null }
// or: { isValid: false, error: 'Entry Price is required' }
```

### `number(value, fieldName)`
Validates field is a valid number (allows empty)
```javascript
FormValidator.number(value, 'Entry Price')
```

### `positiveNumber(value, fieldName)`
Validates field is a positive number (>= 0)
```javascript
FormValidator.positiveNumber(value, 'Entry Price')
// Returns error if value is negative
```

### `greaterThan(value, minValue, fieldName)`
Validates field is greater than minimum
```javascript
FormValidator.greaterThan(entryPrice, stopLoss, 'Entry Price')
// Returns error if entry <= stop loss
```

### `date(value, fieldName)`
Validates date format (YYYY-MM-DD)
```javascript
FormValidator.date(value, 'Trade Date')
// Returns error if not valid date
```

### `time(value, fieldName)`
Validates time format (HH:MM, 24-hour)
```javascript
FormValidator.time(value, 'Entry Time')
// Returns error if not valid time
```

### `length(value, minLength, maxLength, fieldName)`
Validates string length constraints
```javascript
FormValidator.length(notes, 3, 500, 'Notes')
// Returns error if outside min/max range
```

### `validateForm(fields)`
Batch validate multiple fields
```javascript
FormValidator.validateForm({
  entryPrice: { value: 100, rules: [required, positive] },
  exitPrice: { value: 105, rules: [required, positive] }
})
// Returns: { isValid: true, errors: {} }
```

### `getFieldStyle(isValid, isTouched)`
Returns CSS properties for field styling based on state
```javascript
const style = FormValidator.getFieldStyle(true, true);
// Returns: {
//   borderColor: 'var(--accent-success)',
//   backgroundColor: 'rgba(16, 185, 129, 0.05)'
// }
```

**Visual Feedback States:**
- **Untouched:** Gray border, neutral background
- **Valid:** Green border, light green background
- **Invalid:** Red border, light red background

**Type Definitions:**
```javascript
ValidationResult = {
  isValid: boolean,
  error: string | null
}

FieldStyle = {
  borderColor: string,
  backgroundColor: string
}
```

---

## RulesEngine

**File:** `src/utils/rulesEngine.js`

**Purpose:** Trade compliance auditing against user-defined rules

**Default Rules:**
1. Clear HTF Structure
2. Trade with Structure Only
3. Confirmation Across All TFs
4. No Choppy Conditions
5. Check Economic Calendar
6. No Emotional Entries
7. No No-News Mondays
8. Max 1 Trade Per Day
9. ES/NQ Correlation

**API:**

### `auditTrade(tradeData)`
Audits a trade against all rules, returns violations
```javascript
const violations = RulesEngine.auditTrade({
  emotion: 'Calm & Collected',
  date: '2026-05-19',
  patterns: ['IFVG'],
  entryPrice: 100,
  stopLoss: 98,
  takeProfit: 105,
  poorDelivery: false,
  newsEvent: false
});
// Returns: ['Rule 6: Emotional entry detected'] or []
```

### `checkRuleCompliance(trade)`
Generates compliance report for logged trade
```javascript
const report = RulesEngine.checkRuleCompliance(trade);
// Returns: {
//   rulesPassed: 8,
//   rulesTotal: 9,
//   violations: ['Rule 5: High-impact news event'],
//   score: '89' // percentage
// }
```

**Type Definitions:**
```javascript
TradeData = {
  emotion: string,           // 'Calm', 'Anxious', etc
  date: string,              // YYYY-MM-DD
  patterns: string[],        // ['IFVG', 'FVG']
  entryPrice: number,
  stopLoss: number,
  takeProfit: number,
  poorDelivery?: boolean,    // 3m wick filter
  newsEvent?: boolean,       // High-impact news
  hasNewsEvent?: boolean,    // No-news Monday check
  riskReward?: number        // Calculated output
}

ComplianceReport = {
  rulesPassed: number,
  rulesTotal: number,
  violations: string[],
  score: string              // '89' (percentage)
}
```

**Usage in TradeLoggerSlides:**
```javascript
const violations = RulesEngine.auditTrade(tradeData);
const enhancedTrade = {
  ...tradeData,
  violations,
  riskReward: (reward / risk).toFixed(2)
};
```

---

## ExportUtils

**File:** `src/utils/exportUtils.js`

**Purpose:** Data backup and export to CSV/JSON formats

**API:**

### `exportTradesToCSV(trades)`
Convert trades to CSV string
```javascript
const csv = ExportUtils.exportTradesToCSV(trades);
// Returns CSV with headers: Date, Time, Symbol, Direction, Entry, Exit, etc
```

### `exportToJSON(data)`
Convert all data to JSON string
```javascript
const json = ExportUtils.exportToJSON({
  trades: [...],
  patterns: [...],
  rules: [...],
  accounts: [...]
});
// Returns JSON with version and metadata
```

### `downloadFile(content, filename, mimeType)`
Trigger browser download
```javascript
ExportUtils.downloadFile(csvContent, 'trades.csv', 'text/csv');
// Browser saves file to Downloads
```

### `exportTradesAsCSV(trades)`
One-shot: Export trades to CSV file with timestamp
```javascript
const trades = JSON.parse(localStorage.getItem('trades'));
ExportUtils.exportTradesAsCSV(trades);
// Downloads: trading-journal-2026-05-19.csv
```

### `exportAsJSON(data)`
One-shot: Export all data to JSON backup with timestamp
```javascript
ExportUtils.exportAsJSON({
  trades: [...],
  patterns: [...],
  rules: [...],
  accounts: [...]
});
// Downloads: trading-journal-backup-2026-05-19.json
```

### `importFromJSON(file, callback)`
Import data from JSON backup file
```javascript
ExportUtils.importFromJSON(fileInput.files[0], (data, error) => {
  if (error) {
    console.error('Import failed:', error);
  } else {
    // Apply data to localStorage
    localStorage.setItem('trades', JSON.stringify(data.trades));
  }
});
```

### `getBackupTimestamp()`
Get human-readable timestamp for backups
```javascript
const ts = ExportUtils.getBackupTimestamp();
// Returns: '5/19/2026, 2:30:45 PM'
```

**Type Definitions:**
```javascript
Trade = {
  date: string,              // YYYY-MM-DD
  time: string,              // HH:MM
  symbol: string,
  direction: string,         // 'Long' | 'Short'
  entryPrice: number,
  exitPrice: number,
  risk: number,
  reward: number,
  riskReward: number,
  result: string,            // 'Win' | 'Loss' | 'Break Even'
  pnl: number,
  patterns: string[],
  account: string,
  screenshot: boolean,
  notes: string
}

ExportData = {
  trades: Trade[],
  patterns: object[],
  rules: object[],
  accounts: string[],
  customPatterns: object[]
}
```

**CSV Headers:**
```
Date, Time, Symbol, Direction, Entry, Exit, Risk, Reward, Risk/Reward, 
Result, P&L, Patterns, Account, Screenshot, Notes
```

**CSV Format:**
- Each row is one trade
- Patterns separated by semicolon (IFVG;FVG)
- Screenshot as Yes/No
- All text quoted for safety

---

## ErrorHandler

**File:** `src/utils/errorHandler.js`

**Purpose:** Error formatting and logging

**API:**

### `log(context, error)`
Log error with context for debugging
```javascript
ErrorHandler.log('TradeLogger', error);
// Logs: [TradeLogger] Error occurred...
```

### `formatForDisplay(error)`
Convert error to user-friendly format
```javascript
const formatted = ErrorHandler.formatForDisplay(error);
// Returns: {
//   title: 'Trade Logging Error',
//   message: 'Could not save trade. Please try again.',
//   details: originalError
// }
```

---

## localStorageAPI

**File:** `src/utils/localStorageAPI.js`

**Purpose:** Abstraction layer for browser localStorage

**Data Structure:**
```javascript
localStorage = {
  trades: JSON.stringify([...]),
  patterns: JSON.stringify([...]),
  tradingRules: JSON.stringify([...]),
  tradingAccounts: JSON.stringify([...]),
  customPatterns: JSON.stringify([...]),
  aiModeEnabled: boolean,
  theme: 'dark' | 'light',
  font: 'jetbrains' | ...
}
```

**Initialization:**
Runs on app startup to set defaults if not present

---

## generateSampleData

**File:** `src/utils/generateSampleData.js`

**Purpose:** Create demo trades for first-time users

**Features:**
- Generates 10-20 sample trades
- Realistic data with patterns, entries, exits
- Mix of wins and losses
- Includes rule violations for learning

**Usage:**
Called automatically on first app launch if no trades exist

---

## aiAnalyzer

**File:** `src/utils/aiAnalyzer.js`

**Purpose:** Optional AI trade analysis via Claude API (backend)

**Endpoints:**
- POST `/api/ai/analyze-trade` — Get trade insights
- POST `/api/ai/analyze-pattern-health` — Pattern decay detection
- POST `/api/ai/get-recommendations` — Personalized tips

**Note:** Requires backend running (Express.js server)

---

## Utility Patterns

### Chaining Validations

```javascript
const rules = [
  (value) => FormValidator.required(value, 'Field'),
  (value) => FormValidator.number(value, 'Field'),
  (value) => FormValidator.positiveNumber(value, 'Field')
];

const isValid = form.validateField('myField', rules);
// Stops at first error
```

### Error Handling Pattern

```javascript
try {
  const result = await API.call();
} catch (error) {
  const formatted = ErrorHandler.formatForDisplay(error);
  showError(formatted);
}
```

### Data Persistence Pattern

```javascript
// Save
const trades = [...];
localStorage.setItem('trades', JSON.stringify(trades));

// Load
const trades = JSON.parse(localStorage.getItem('trades')) || [];

// Update
const updated = trades.map(t => 
  t.id === targetId ? { ...t, ...updates } : t
);
localStorage.setItem('trades', JSON.stringify(updated));
```

---

## Utility Checklist

- [x] formValidator — Field validation with visual feedback
- [x] rulesEngine — Trade compliance auditing
- [x] exportUtils — CSV/JSON export and import
- [x] errorHandler — Error formatting and logging
- [x] localStorageAPI — Data persistence abstraction
- [x] generateSampleData — Demo data generation
- [x] aiAnalyzer — Optional AI integration (Claude API)

All utilities are fully typed with JSDoc.
