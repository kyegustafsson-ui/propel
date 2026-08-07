# Propel — session memory

Historical decisions + open loops. Read at the start of any session.

---

## Open loops

### 🔴 Desktop release not yet published (as of 2026-07-14)

Marketing site (propel-web) is deployed on Vercel with the latest copy pass, screenshot mockup, corrected URLs, and stripped placeholder emails.

**Desktop app is not yet released.** These edits are sitting locally and NOT in a published `.exe`:
- Sentry crash reporting wired in (main + renderer + ErrorBoundary). Needs `SENTRY_DSN` env var set at build time to activate.
- APP_VERSION now wired dynamically via `window.electron.getVersion()` (was hardcoded).
- `edgex-open-settings` custom events renamed to `propel-open-settings`.
- Repo pointer changed from `edgex` to `propel` in `package.json`.
- Feedback table + `is_admin()` helper added to Supabase schema (see `supabase/feedback-schema.sql` — needs to be run in SQL editor).
- Admin panel gained a Feedback sub-tab; suggested_rules removed everywhere.
- Light mode: killed pastel-blue gradient sky, tamed insight card fills.
- Clear All Data button now actually deletes from Supabase, not just localStorage.
- Fixed false privacy claim in About tab (was "nothing is ever sent to a server" — untrue since Supabase sync).
- Removed stacked backdrop-blur in Settings modal (was causing lag).

**To ship these to users (and to the friend who's testing):**

1. Fix `GH_TOKEN` (was 401ing — likely expired). Regenerate at github.com/settings/tokens with `repo` scope.
2. Sign up for Sentry, create Electron project, copy DSN (optional but recommended for beta).
3. Bump `package.json` version (currently `1.7.7` — bump to `1.7.8` or higher).
4. In one Command Prompt window:
   ```
   set GH_TOKEN=ghp_...
   set SENTRY_DSN=https://...@sentry.io/...
   npm run electron-release-win
   ```
5. Publish the draft release on github.com.
6. Also run `supabase/feedback-schema.sql` in the Supabase SQL Editor if it hasn't been run yet (adds `feedback` table + `is_admin()` helper).
7. Also run `supabase/drop-suggested-rules.sql` (drops the now-orphaned suggested_rules table).

### 🟡 Uncommitted local work

Trading-app has ~26 modified files + ~11 untracked files sitting local, none pushed to GitHub. Last commit is just "Add CLAUDE.md." If the laptop dies before Kye pushes, all cloud-sync + admin + feedback + Sentry work is unrecoverable from GitHub.

Recommendation: bulk-commit + push once co-dev is ready to see it. Verify `.gitignore` covers `.env.local` first — Supabase anon key would leak otherwise.

### 🟡 Beta testing setup

Friend is going to test soon. Live marketing URL: `https://propel-eosin.vercel.app` (NOT `propel-web.vercel.app` — that was a placeholder that got left in .env.example).

Before sending the friend anything:
- Set `NEXT_PUBLIC_SITE_URL=https://propel-eosin.vercel.app` in Vercel env vars (all three environments).
- Add `https://propel-eosin.vercel.app/**` to Supabase → Authentication → URL Configuration → Redirect URLs.
- Re-enable email confirmation in Supabase (was disabled during testing). Kye said this was done.
- End-to-end incognito test: signup → email confirm → land on `/download` → click download button → get `.exe`.

### 🟡 Broker integration — plan locked, waiting on friend

Kye's target prop firms: Tradeify, Lucid Trading, Apex, Alpha Futures, TopStep. Kye personally uses Alpha Trader (Alpha Futures' new proprietary platform, moved off Tradovate July 2026).

**Scope:** read-only trade history import. No order execution.

**Research verdict (July 2026):**

| Prop firm | Platform | API viable for prop accounts? |
|-----------|----------|-------------------------------|
| Tradeify | Tradovate (default) | ❌ Personal Tradovate API key can't access prop firm subaccounts. Confirmed by Tradovate community forum, multiple users, since 2023. No workaround known. |
| Lucid Trading | Tradovate / NinjaTrader / others | ❌ Same Tradovate limitation. |
| Apex | Tradovate OR Rithmic | ❌ Tradovate: personal-only. Rithmic: $75-100/mo license per user, not consumer-viable. |
| Alpha Futures | Alpha Trader | ❓ Brand new platform, no public API docs found. Assume no API for now. |
| **TopStep** | **TopstepX (ProjectX)** | ✅ REST + WebSocket. JWT auth. $14.50/mo subscription (user pays). Docs: gateway.docs.projectx.com |

**TopStep is the ONLY prop firm in the list with a usable API for prop accounts.**

**Plan:**
1. CSV import first (weeks 1-2). Universal fallback covering Tradeify, Lucid, Apex, Alpha Trader — 4 of 5 prop firms. Design once Kye pastes an Alpha Trader CSV export sample.
2. TopstepX API integration second (weeks 3-4). Only if usage data justifies it — if 3+ of first 10 testers are on TopStep, worth the build. Otherwise defer.

**Waiting on:** Kye's friend to explain how he integrated. If friend confirms he pulled trades via personal Tradovate API on his personal account, that's a nothingburger (already known). If he says "prop firm account via [specific method]" — press hard, might be undocumented Partner API or something new. Report back.

**Do NOT build the naive "Tradovate integration" plan.** It would serve zero of Kye's 5 prop firms because prop firm subaccounts don't get API keys.

---

## Kye's operating principles for this project

- **Windows-only for now.** Mac build is out of scope until launch. Friend is on Windows.
- **Kye handles all Supabase schema migrations** (one person runs SQL at a time).
- **Kye handles all releases** (only he has GH_TOKEN).
- **Co-developer** has Admin access on both GitHub repos and Supabase org. Convention: feature branches + PRs, no direct pushes to main.
- **Dark mode is the "clean" mode.** Light mode is second-class citizen; work on it only when it's ugly enough to complain about.

## Kye's trading profile (for context in trading conversations)

NQ/MNQ day trader. XFA funded $50K account. NY morning session. Risks 1%/trade. Use ICT/SMC framing when discussing trading concepts. Trading journal entries in the stale OneDrive folder — reference if he brings up specific past trades, but never edit anything in that OneDrive folder (source of truth is AppData).

## Kye's communication style

- Terse. Doesn't want quiz-format questions unless truly blocked. Just pick and execute.
- Doesn't want filler agreement ("great question", "absolutely", etc).
- Doesn't drink coffee. Don't suggest coffee.
- Rate confidence on claims: [Certain], [Likely], [Guessing].
- Push back with structure when disagreeing — "I disagree because X. Here's what I'd do instead. Risk in your approach is Y."
