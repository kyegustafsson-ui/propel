# Changelog — Trading Journal App

## v1.6.0 (June 13, 2026)
**Aurora Glass theme + reactivity**

### Added
- Third theme "Aurora Glass": frosted translucent panels over an animated gradient mesh, app-wide (Settings -> Display -> Glass)
- Reactive background: aurora blobs drift on a loop, plus a soft glow that follows the cursor
- Glass cards brighten on hover; all surfaces (sidebar, header, cards, inputs, tables) frosted via backdrop-filter
- Propel logo wired into sidebar + browser favicon/title

## v1.5.0 (June 6, 2026)
**Trader Profile — behavioral coaching from your journal**

### Added
- New "Profile" tab: a behavioral profile built from your own logged trades (offline, no AI model)
- Tilt check (win rate after a loss vs after a win), winner-vs-loser hold time, edge-by-hour, win rate by emotion, grade honesty, long/short split
- Synthesized plain-English summary that flags your strongest behavioral patterns (revenge trading, sizing up after losses, cutting winners early, your best trading hour)
- Sample trades now include exit times so the profile demos meaningfully

## v1.4.0 (June 6, 2026)
**Dashboard redesign — hero layout + ambient glow**

### Added
- Hero zone on the dashboard: giant win-rate headline paired with net P&L (win rate alone can mislead), plus account / trades / profit factor / avg R:R metadata
- Segmented win/loss/open pill bar, sized by dollar value
- Ambient color glow behind the header and hero
- Insights panel restyled as bright pastel cards (violet / amber / rose / mint), keyed by severity
- Widget board (bento): equity curve, daily P&L calendar, R-multiple spread, win/loss streaks — pure SVG/CSS, no dependencies; on Dashboard and Consistency

### Changed
- App-wide visual language: translucent soft-surface cards, larger corner radii, circular icon buttons, pill accents — applied through shared classes so every screen inherits the look
- New theme variables (`--surface-card`, `--surface-border`, `--glow-1`, `--on-accent`, `--radius-card`) adapt the redesign to both dark (Midnight Indigo) and light (Clean Daylight) modes

## v1.3.0 (June 1, 2026)
**UI redesign — modern theme system + offline insights**

### Added
- Offline insights engine (`utils/insightsEngine.js`): deterministic, on-device trade analysis — no API key, no network, no cost
- Trade insights now always on: recommendations, pattern-health/decay detection, and per-trade confidence/edge/risk scoring computed locally from your own trade history
- Insights surface negative expectancy, low R:R, low-grade overtrading, emotional-state leaks, and your best/worst patterns

### Removed
- AI Mode on/off toggle and Claude API key field in Settings (insights are now built in)
- Backend-dependent `aiAnalyzer` client (required a separate server that most users never ran)

### Changed
- New dark theme "Midnight Indigo" (deep slate + indigo accent) replacing pure-black/neon-green terminal look
- New light theme "Clean Daylight" (white surfaces + blue accent)
- Default font switched to Inter; numeric values (P&L, stats, tables) kept in monospace for legibility
- Softened corner radii (cards, stat boxes, buttons, inputs)
- Trimmed all-caps styling from buttons, card titles, sidebar nav, and form labels
- Accent hover/glow/focus states unified via `--accent-hover` and `--accent-glow` variables
- Win/loss P&L coloring (green/red) preserved as semantic indicators

## v1.0.0 (May 16, 2026)
**Initial stable release**

### Features
- Multi-pattern trade logging (CISD, IFVG, FVG, ATH, EQH, EQL, Data High, Displacement)
- Quick trade entry form
- Risk management (entry, stop loss, take profit, R:R calculation)
- Account tracking (XFA #1, XFA #2, EVAL, Demo)
- Result tracking (Win, Loss, Break Even, Pending)
- Trade grading (A-D)
- Emotion tracking
- Trade notes
- Pattern-based performance dashboard
- Win rate analytics by pattern
- Pattern confirmation tracker
- Recent trades table with delete functionality
- Weekly goals tracker with completion percentage
- Rules engine with violation auditing
- Memory file sync (saves trades to journal as markdown)
- Transcript/meeting notes parser
- Rule violation highlighting
- Desktop app (Electron)

### Technical
- React frontend
- Electron desktop wrapper
- Local JSON database (AppData/Local/trading-journal-app)
- IPC communication
- Context isolation for security

---

## v1.0.1 (May 16, 2026 - Evening)
**UI/UX Overhaul & Theming System**

### Major Changes
- **Black Theme**: Replaced blue accents (#3b82f6) with black (#000000) throughout
- **Slide-Based Trade Logger**: 6-step wizard interface (date/time → patterns → entry → risk → exit → psychology)
- **Integrated Weekly Goals**: Weekly goals now appear as a subcategory in Goals tab
- **Settings Modal**: New ⚙️ settings button in top left corner
- **Theme Toggle**: Dark/Light mode switcher in settings
- **Font Customization**: 5 font choices (Inter, Roboto, Poppins, Open Sans, Lato)
- **Dynamic CSS Variables**: Complete theme system for future customization
- **Better Visual Hierarchy**: Improved contrast and spacing

### Technical
- Created ThemeContext for global theme management
- New Settings component with modal interface
- CSS refactored with CSS variables (:root)
- TradeLoggerSlides component replaces TradeLogger
- localStorage integration for persisting user preferences
- Conditional rendering in WeeklyGoals for embedded mode

### Fixed
- Blue color references updated to black throughout app
- Font rendering now respects user selection
- Theme persists across app restarts

---

## v1.2 (TBD)
*Planned improvements: custom trading patterns, export to CSV, dark mode advanced options*

---

## Backup Locations
- v1.0.0 copy: `trading-app-v1.0/` or `version-backups/trading-app-v1.0.tar.gz`
- v1.0.1 copy: `trading-app-v1.0.1/` or `version-backups/trading-app-v1.0.1.tar.gz`
- Current development: `trading-app/`
