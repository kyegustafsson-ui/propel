# Example: What Your Memory Files Look Like

When you log a trade, this is what gets created automatically in your Trading folder.

---

## File: trade_20260515.md

```markdown
# Trade Log — 2026-05-15

**Account:** XFA #2 | **Setup:** IFVG

---

## Trade Details

| Field | Detail |
|-------|--------|
| Direction | Long |
| Setup | IFVG |
| Entry | 29,226 @ 9:41 AM EST |
| Stop | 29,190.25 |
| Exit | 29,262.25 |
| R:R | ~1:1.54 |
| Result | **WIN** |
| Emotion | Calm |
| Grade | **A** |

---

## Rule Audit

| # | Rule | Status |
|---|------|--------|
| 1 | Clear HTF structure | ✓ PASS |
| 2 | Trade with structure only | ✓ PASS |
| 3 | All TF confirmation | ⚠️ FLAG |
| 4 | No chop | ✓ PASS |
| 5 | Economic calendar checked | ✓ PASS |
| 6 | No emotional entries | ✓ PASS |
| 7 | No no-news Mondays | ✓ PASS |
| 8 | Max 1 trade/day | ✓ PASS |
| 9 | ES/NQ correlation | ✓ PASS |

**Verdict:** 8/9 rules passed. Rule 3 flagged but handled via neutral bias approach.

---

## Context

CPI day. Entered 70+ minutes after 8:30 AM release — traded the reaction, not the event. 

Neutral bias going in with targets in both directions, sitting inside a 4hr bearish FVG. Let LTF price action decide: 5m FVG fill + 1m IFVG + huge displacement candle triggered the long. 

Waited for retrace, got a better entry. SL placed under the FVG (structural logic: if trade is valid, FVG holds). TP set above draw on liquidity — price overran again, confirming the pattern.

---

## Key Takeaways

1. **Displacement was present** - Confirmed green light pattern
2. **Neutral bias worked** - Let market pick direction instead of forcing
3. **TP overrun executed** - Set above liquidity, not at it — worked again
4. **One trade, walked away** - No revenge, no second trade temptation
5. **Discipline held post-win** - Didn't get greedy after a W

---

## Performance Analysis

- **Risk:** $35.75 (entry 29226 - stop 29190.25)
- **Reward:** $36.25 (TP 29262.25 - entry 29226)
- **Actual R:R:** 1:1.54 (better than expected)
- **PnL:** +$36.25 (on 1 lot)
- **Account impact:** +0.07% on $50K

---

## Pattern Confirmation

- [x] Displacement present
- [x] IFVG formed on 1m
- [x] Neutral bias + LTF
- [x] Clean HTF structure
- [x] TP overrun (set above, not at)

**Status:** All 5 confirmed patterns present on this trade.

---

## Next Session Notes

- Replicate this exact setup
- Same approach: neutral bias, wait for displacement
- TP overrun is a confirmed edge (2/2 now)
- Account integrity maintained
- 1 of 5 winning days toward payout

---

*Trade logged: 2026-05-15T17:30:00Z by Trading Journal App*
```

---

## What This Means

### For Claude AI (Future Sessions)
When you discuss trades with me, I can:
- Read these markdown files directly
- See your exact rules, positions, results
- Analyze patterns empirically (not guesses)
- Identify what's working vs. what isn't
- Hold you accountable to your rules

### For You
- **Readable:** Just a text file, no weird formats
- **Searchable:** Find trades by date, setup, result
- **Editable:** Update manually if needed
- **Backed up:** OneDrive means redundant storage
- **Auditable:** Every rule check is documented

---

## How to View/Edit

1. Open File Explorer
2. Navigate to: `C:\Users\kyegu\OneDrive\Documents\Claude\Projects\Trading\`
3. Open any `trade_*.md` file with Notepad or Word
4. Edit if needed (update result, fix prices, etc)
5. Save

That's it. No special tools needed.

---

## The System Works Because

✓ **Automatic** - App creates the file  
✓ **Transparent** - Markdown is human-readable  
✓ **Persistent** - Files stay in OneDrive  
✓ **Auditable** - Rules are documented  
✓ **Searchable** - Future Claude can read them  
✓ **Backed up** - OneDrive = redundancy  

This is your journal, accessible to both you and AI, forever.

Start logging trades. Watch the patterns emerge.
