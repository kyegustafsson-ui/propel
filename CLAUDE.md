# Propel — Desktop App

Electron + React trading journal. Cloud sync via Supabase. Auto-updates via GitHub releases.

---

## Source of truth

**Edit files here:** `C:\Users\kyegu\AppData\Local\trading-app\`

**DO NOT edit:** `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\trading-app\`
That OneDrive copy is stale (pre-v1.4) and should be ignored. Always work in AppData.

---

## Stack

- Electron 27 wrapping a Create React App (React 18, JavaScript with JSDoc — not TypeScript)
- Supabase (Postgres + auth + RLS) for cloud sync — same project as the marketing site at `propel-web`
- electron-updater publishes installers to GitHub release of `kyegustafsson-ui/propel` (repo is public; formerly `edgex`, GitHub redirects the old URL for now)
- localStorage acts as a write-through cache; Supabase is source of truth on login

---

## Architecture in one diagram

```
[Auth gate]
  └── unauth → <Auth /> (login/signup card)
  └── auth   → [Locked gate]
                 └── is_locked → <LockedScreen /> (cannot use app)
                 └── ok        → activateSupabaseAPI() → hydrateFromCloud() → <AppContent />
                                       │
                                       ├── window.tradingAPI = SupabaseAPI  (was LocalStorageAPI before login)
                                       ├── localStorage proxy mirrors writes to Supabase
                                       └── Sidebar tabs (Log Trade · Dashboard · Profile · Visual · Consistency · Goals · Admin)
                                                                                                                  └── only if is_admin
```

---

## Data layer (this is where most bugs hide)

`src/utils/localStorageAPI.js` — bound to `window.tradingAPI` at import time. The fallback for web builds / unauth users.

`src/utils/supabaseAPI.js` — same shape as LocalStorageAPI but reads/writes Supabase. Calls `activateSupabaseAPI()` to rebind `window.tradingAPI` AFTER login. Components don't know which one they're talking to.

`src/utils/preferencesSync.js` — monkey-patches `Storage.prototype.setItem`. Any write to one of these keys mirrors to Supabase tables asynchronously:
- `tradingAccounts` → `public.accounts`
- `accountDetails` → also `public.accounts` (merged on name)
- `customPatterns` → `public.patterns`
- `tradingRules` → `public.rules`

`hydrateFromCloud()` runs on every login, pulls latest preferences from Supabase, writes back to localStorage. **localStorage is always read synchronously** by components — the proxy + hydrate keep it fresh.

`src/hooks/useFirstLoginMigration.js` — one-shot uploader. First time a user authenticates, reads their localStorage trades / patterns / rules and bulk-inserts into Supabase with their `client_id` preserved. Sets a `migration_flag` row so it never re-runs.

---

## Supabase schema gotchas

`supabase/schema.sql` is the original. `supabase/admin-schema.sql` adds profiles + suggested_patterns. `supabase/feedback-schema.sql` adds the feedback table + `public.is_admin()` helper.

**What we had to fix mid-flight (don't repeat):**
- Every table needs `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated;` — RLS alone is not enough
- Every `user_id` column needs `DEFAULT auth.uid()` — otherwise inserts fail RLS even when you have the right session
- Upsert targets need explicit UNIQUE constraints (e.g. `trades(user_id, client_id)`, `patterns(user_id, name)`) — `ON CONFLICT` errors silently otherwise
- The `profiles_select_admin` policy recurses if it queries `profiles` directly. Use the `public.is_admin(uuid)` SECURITY DEFINER function instead
- CHECK constraints on `direction`/`result`/`grade` were too strict for migrating real localStorage data — dropped them

Both schema files are idempotent (use `if not exists` / `drop ... if exists` patterns) so they're safe to re-run.

---

## Admin role

`profiles` table — one row per user with `is_admin` + `is_locked` flags. Auto-populated on signup via a trigger on `auth.users`.

`useAdmin(user)` hook reads it. `<Admin />` component renders only when `is_admin = true`. The Admin tab is conditionally added to the sidebar.

**To promote someone:** open Supabase SQL Editor and run
```sql
UPDATE public.profiles SET is_admin = true WHERE email = 'them@example.com';
```

To lock an account: Admin → Users → Lock button (prompts for reason). The locked user's app replaces the whole UI with `<LockedScreen />` on next load.

---

## Auto-update flow

`main.js` wires `electron-updater`. Publishing a new release on GitHub triggers:

1. Bump version in `package.json` (e.g. 1.7.7 → 1.7.8)
2. `set GH_TOKEN=ghp_xxx` (your personal access token, scope `repo`)
3. `npm run electron-release-win` — builds the .exe, uploads to GitHub as a draft release
4. Publish the draft on github.com
5. Installed apps detect within an hour (or on focus), download in background, show `<UpdateBanner />` with "Restart now"

`oneClick: true` in package.json — silent install on update. Critical: without this, the update downloads but can't apply silently.

---

## Wordmark and branding

Brand wordmark: `prop` (blue `--accent-primary`) + `el` (foreground) + `.` (blue). Plain text, no SVG embedded in the text. Used in:
- Sidebar header (expanded state)
- Auth screen
- Marketing site

The standalone propeller-in-circle SVG (`public/propel-icon.svg` is a **black square with the "propel." text** — used as the in-app favicon and the marketing site favicon. The Windows installer icon is a **black square with a fine-line propeller** in `public/icon.ico`. Two different visual identities for two different contexts.

---

## Perf conventions (learned through pain)

- **Never `setInterval` to poll Supabase.** Used to refetch every 5s — killed it. Reload on user actions + window focus only.
- **Use `useMemo` for any derived data in render** — sorts, filters, aggregations. Dashboard and VisualData have heavy derived data. Don't recompute on every render.
- **Don't add `backdrop-filter: blur()` to regular cards.** Each one creates a GPU compositing layer. Only modals + floating panels (Settings modal, Trade Details modal, Dropdown popover, UpdateBanner) earn it.
- **Lazy-load every tab.** Dashboard / Profile / Visual / Goals / Settings are all `lazy()` imports wrapped in a single `<Suspense>` boundary in App.jsx. Trade Logger is the only eager-loaded tab.
- **ESLint config doesn't have `react-hooks/exhaustive-deps`.** Don't add `// eslint-disable-line react-hooks/exhaustive-deps` comments — they error with "rule not found." Just write the right deps array.

---

## Connection status

`useConnectionStatus()` hits `${SUPABASE_URL}/auth/v1/settings` every 30s + on focus. Returns `online | reconnecting | offline`. Drives the badge in the header and the `<OfflineLogger />` that replaces the trade form when offline — so users don't fill out 7 slides only to fail at save.

---

## Things that look weird but are intentional

- `npm run electron-build-win` is for LOCAL builds only (`--publish never`). Use `npm run electron-release-win` to actually publish.
- The desktop wordmark + marketing site wordmark must match exactly. If you change one, change the other.
- Trade defaults to `account: ''` (empty string) — we explicitly removed `XFA #2` etc. so new users start clean.
- `riskReward` is a client-only field; not in the Supabase schema. `toSnakeTrade()` strips it.
- The `imagePreview` field on form data is also client-only.
- Notification toast at `top: 76px` — moved down from `top: 20px` to clear the Settings gear button.
- The chart-backdrop component (`ChartBackdrop`) exists but is no longer mounted. Kye removed it because the candlesticks behind everything got distracting.

---

## Useful file map

- `src/App.jsx` — root: auth gate, locked gate, hydrate, AppContent shell, sidebar tabs
- `src/contexts/AuthContext.jsx` — Supabase auth wrapper
- `src/supabaseClient.js` — single supabase-js client instance
- `src/components/Settings.jsx` — floating modal, theme/font/account picker, sign out
- `src/components/Admin.jsx` — admin panel
- `src/components/Dropdown.jsx` — custom themed dropdown (replaces native `<select>`)
- `src/components/UpdateBanner.jsx` + `electron/main.js` — auto-update flow
- `electron/preload.js` — `window.electron` bridge for IPC
- `supabase/schema.sql` + `supabase/admin-schema.sql` — full DB schema

---

## When in doubt

- Read `src/App.jsx` first — it's the single source of truth for the app's shape
- Check `MEMORY.md` in Kye's Claude session memory for historical decisions (he keeps notes per project)
- If a Supabase query 4xx's, the response body almost always tells you exactly what column/constraint is missing
- If the lint config complains about a rule, that rule isn't installed — remove the disable comment rather than installing the rule
