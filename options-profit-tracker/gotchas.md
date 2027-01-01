# OptionsProfitTracker — Gotchas

> Hard-won lessons specific to OPT. Add to this file every time something burns hours of debugging.
> Verified against codebase: 2026-05-29 (Group BH prime)
>
> **For cross-app rules** (RTL, LTR, +/-, 2-decimal, KSP-not-kapt, build conventions, branch naming): see `shared/conventions.md`.

## OPT-specific hard rules (from CLAUDE.md)

### Bug Investigation Rule
NEVER say "already correct" when Dima reports something is broken. If Dima says it doesn't work, it doesn't work — regardless of what the code looks like. The bug might be in a different file, a different code path, a race condition, or a caching issue. Always investigate further. "Already correct" is not an acceptable response to a bug report.

### P&L Calculation Rule
NEVER change `realizedPnL()` or any P&L calculation function without EXPLICIT instruction from Dima. If you think it should change, ASK first. Wrong P&L breaks reports, calendar, MTD, best trades — everything.

### Draft Update Rule
`DraftUpdateWorker` must NOT update B-S prices when US market is closed. Market hours: Mon-Fri, 4:00 AM – 8:00 PM Eastern Time (pre-market through after-hours). It also must NOT update CSP draft premiums (active issue S16 — `strategyType == CASH_SECURED_PUT && status == DRAFT` should be excluded).

### LTR Display Rule (project-wide reminder)
The general LTR rule lives in `shared/conventions.md`. **For OPT specifically:** this rule has been violated across 6+ screens repeatedly. PR Reviewer must actively check it on every PR. The rule itself: every Composable showing money/date/English wraps in `CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr)`. +/- always to the LEFT of the number.

---

## IBKR Flex Query parsing

### OWL assignment code lives in `notes` attribute, NOT `code`
**Symptom:** P&L doesn't match IBKR ($4,532.72 mismatch in April 2026, OWL = +283 instead of 0).
**Reason:** When IBKR assigns a position, the OWL marker appears in the `notes` XML attribute on the trade, not in `code` where status flags usually live.
**Fix:** When detecting assignments, check `trade.attribute("notes")` for OWL marker. Keep `code` parsing for other statuses.
**File:** `app/src/main/java/com/dima/optionstracker/data/remote/FlexQueryService.kt`

### Trade dedup must use 6-field composite key
**Symptom:** Duplicate trades after re-syncing the same Flex query.
**Reason:** `tradeId` alone isn't unique across edited/corrected trades. IBKR sometimes re-issues IDs.
**Fix:** Composite = `(tradeId, ticker, strike, expiry, side, executionTime)`. All 6 must match.

### Closing detection must be EXACT "C" match
**Symptom:** Some opens were misclassified as closes (e.g., "CLOSE" or "Cancel" got matched).
**Reason:** Naive `startsWith("C")` matched too aggressively.
**Fix:** Exact equality `== "C"` only.

### Available capital comes from `availableFunds`, not `cashBalance`
**Symptom:** "Available capital" display didn't match IBKR's actual buying power.
**Reason:** `cashBalance` includes pending settlement; `availableFunds` is what TWS reports as buying power.
**Fix:** Parse `availableFunds` from Flex XML.

### Portfolio value = last element of `EquitySummaryByReportDateInBase`
**Symptom:** Portfolio value displayed an old date's number.
**Reason:** The array is ordered chronologically. `.first()` returns oldest.
**Fix:** Use `.last()`. Stored in `equity_summary_nav` DataStore key.

### CC reminder share doubling (duplicate regex)
**Symptom:** Tickers with 100 shares appeared as 200; CC reminder banner doubled.
**Reason:** Duplicate regex in `parseStockPositions()` matched the same row twice across XML sections.
**Fix:** Single regex pass, or dedup by `(ticker, accountId)` after parse.
**File:** `FlexQueryService.parseStockPositions()`

### `fullResync()` and `syncFromIbkr()` are SEPARATE functions
**Pitfall:** Don't assume one calls the other. They have different behaviors:
- `syncFromIbkr()` (`ImportViewModel:109`) — incremental, dedups against existing DB
- `fullResync()` (`ImportViewModel:1260`) — wipes IMPORTED data, re-imports from scratch (preserves MANUAL + TRADESTATION rows via `syncSource` enum)

The "Resync" button calls `fullResync()`; the auto-sync worker and "Sync now" button call `syncFromIbkr()`. When fixing sync bugs, verify which function is being invoked.

### IBKR XML data is `List<Map<String, String>>` not typed DTOs
`FlexQueryService` parse functions return raw maps. Don't refactor to typed DTOs without coordination — many callers index by string keys.

---

## Database

### DB version is 30, with 21 migrations
Each schema change has a migration in the chain. **NEVER bump version without adding a migration.** All migrations live in `OptionsDatabase.kt` companion object as `MIGRATION_29_30`, `MIGRATION_28_29`, etc. The chain must be unbroken.

### ⚠️ Migrations must be registered in 11 places, NOT one
**Symptom:** `IllegalStateException: A migration from X to Y was required but not found` on first launch after install — but only for some users.
**Reason:** OPT does not use a single Hilt-provided `OptionsDatabase` singleton. Multiple files build their own DB instance via `Room.databaseBuilder(...).addMigrations(...)`. If you add a migration only in `OptionsDatabase.kt` companion, it won't be picked up by the other 10 callers.
**The 11 sites that build the DB:**
1. `OptionsTrackerApp.kt`
2. `MainActivity.kt`
3. `di/AppModule.kt`
4. `ui/screens/settings/SettingsScreen.kt`
5. `ui/screens/dashboard/DashboardViewModel.kt`
6. `ui/screens/dashboard/PortfolioNewsScreen.kt`
7. `ui/screens/dashboard/PortfolioHistoryScreen.kt`
8. `ui/screens/dashboard/PortfolioEventsScreen.kt`
9. `notification/DraftUpdateWorker.kt`
10. `notification/AlertWorker.kt`
11. `notification/FlexSyncWorker.kt`

Every new migration must be appended to `addMigrations(...)` in EVERY one of these. Migration Guard agent enforces this.

**Planned fix (roadmap item DI):** consolidate all 11 into a single Hilt-injected `OptionsDatabase` singleton. This whole copy-paste hazard — plus the destructive-downgrade data-loss bug below — exists only because the DB is built in 11 separate places. One source of truth kills both. Until then, treat all 11 as a unit.

### ⚠️ NEVER use `fallbackToDestructiveMigrationOnDowngrade()` — it silently WIPES data (CONFIRMED data loss)
**This reverses the previous note in this file.** That builder option was assumed harmless ("only dev rollbacks"). It is NOT: it caused Dima to lose ALL app data after a reboot. When an OLDER-versioned build (e.g. a Play rollback, or simply opening with an older APK) touches the newer v30 DB, Room treats it as a downgrade and **destroys the database** instead of failing. There is no warning and no recovery.
**Group BA (commit `594a0d5`) removed `.fallbackToDestructiveMigrationOnDowngrade()` from all 16 builder sites across 11 files.** A downgrade now THROWS (recoverable — the user keeps their data, you fix the version) rather than wiping.
- Do NOT re-add it, and do NOT switch to the broader `fallbackToDestructiveMigration()` either — that wipes on ANY missing migration. We want NO destructive fallback at all. The correct builder chain is `databaseBuilder(...).addMigrations(...).build()`.
- The safety net is the **auto-backup folder** (Group BA2): `BackupService.autoBackup()` writes a dated JSON to `getExternalFilesDir/auto_backups` once per day (rotated to the newest 15), so even a catastrophic wipe is restorable.
- Upgrades still MUST ship a real migration in the unbroken chain.

### Position status `CLOSED` does not exist
The enum is: `OPEN | CLOSED_BTC | EXPIRED | ASSIGNED | ROLLED | DRAFT`. Use `CLOSED_BTC` (closed by buy-to-close), not `CLOSED`. Other close paths are tracked via `EXPIRED`, `ASSIGNED`, `ROLLED` as their own statuses.

### Spread legs are columns on the SAME ROW
There is no separate `spreads` table. A vertical spread is one `PositionEntity` row with `spread_leg_*` columns populated (`spread_leg_strike`, `spread_leg_premium`, `spread_leg_type`, `spread_leg_direction`). Don't introduce a separate table — the model is intentional.

### Iron Condor / Straddle / Strangle
Same single-row model. The `strategyType` enum value tells you the structure; for IC, additional legs are stored via `notes` JSON or a separate mechanism (verify in code if you touch this).

### `syncSource` is what protects manual data on `fullResync()`
- `MANUAL` — entered via AddPosition
- `IMPORTED` — came from IBKR Flex
- `TRADESTATION` — came from TS PDF

`fullResync()` only deletes `IMPORTED` rows. Don't change `syncSource` lightly.

---

## Calculations

### Options × 100 multiplier
**Symptom:** P&L numbers off by a factor of 100.
**Reason:** Each US options contract = 100 shares. Premium $1.50 = $150 per contract.
**Fix:** Always multiply premium × contracts × 100 when computing dollars.

### CC P&L has THREE separate values, not one (per CLAUDE.md domain rule)
For an open CC, three numbers matter:
1. **Premium received** (locked-in income)
2. **Unrealized option P&L** (negative if stock rallied past strike)
3. **Total P&L** = premium + share appreciation up to strike

**The "loss" above strike is OPPORTUNITY COST, not real loss.** Never collapse into one number; never present opportunity-cost as a real $ loss.

### Spread leg-matching is fragile (active issue I1)
3-pass SELL+BUY matching exists but breaks on certain Flex imports. Has been "fixed" multiple times. **Verify on every spread import.**

### IV cache sanity bounds: 10% min, 300% max
**Symptom:** Insane IV values (0.01%, 999%) crashed strategy analyzer.
**Reason:** IBKR returns garbage IV in pre-market or low-liquidity windows.
**Fix:** Reject any IV outside `[0.10, 3.00]`. Auto-cleanup runs on app startup over `IvCacheEntity`.

### `ivAtOpen` is FROZEN, `impliedVolatility` is LIVE
- `iv_at_open` — captured at position open, NEVER updated after insert
- `implied_volatility` — current IV, refreshed during sync

When showing "IV change since open", use both. When showing "current IV", use only the live one.

### Abnormal-move alert threshold clamps out big drops on super-volatile tickers (use an absolute floor)
**Symptom:** RKLX dropped **-17.85%** but never appeared in the pre-market abnormal alerts.
**Reason:** the per-ticker threshold is `2× avgDailyMovePct`, clamped to `[3%, 25%]`. RKLX's avg daily move is ~13.28%, so its threshold = `min(2×13.28, 25) = 25%` — a -17.85% drop is "normal" for it and never fires. The relative-only test silently swallows meaningful moves on the most volatile tickers (exactly the ones worth an alert).
**Fix (BF2, commit `d44bb7c`):** added `val ABS_MOVE_FLOOR = 10.0` in the `ReportGenerator` preMarketAlerts loop and fire on EITHER condition: `abs(changePct) >= threshold || abs(changePct) >= ABS_MOVE_FLOOR`. Floor-only fires append "ירידה גדולה (תנודתי רגיל לטיקר זה)" so the user knows it's big-in-points but normal-vol. The BC4 buy recommendation also got a `>= ABS_MOVE_FLOOR → 100`-share tier so floor-fired drops still get a rec (RKLX rarity ≈1.34 < 1.5 would otherwise yield 0). The 10% floor is tunable. (`ABNORMAL_DIAG` per-ticker log added in BE is what pinned this down — remove it once confirmed on device.)
**Note:** `DashboardSummary.ivByTicker: Map<String,Double>` already exists (built from open positions' `impliedVolatility`); the NEW10 high-IV screen reads it directly. There is no per-ticker IV timestamp — only a global `lastIvRefresh`.

### `unrealizedPnL` must match IBKR mark-to-market — NO commission on unrealized
Per CLAUDE.md domain rule. Commission is deducted only on realized P&L (close).

### `initialPremium` preserves the original premium across draft B-S updates
Captured on first save. DRAFT B-S updates may overwrite `premiumPerContract` (for non-CSP); `initialPremium` is the audit trail.

---

## External APIs

### IV source try-order (and the outdated comment/settings text)
`IvService.fetchIv(ticker, avKey, tradierKey, rapidKey, mdKey, …)` is the single IV entry point. The **actual** runtime order (verified in code, follow the `IV_SOURCE` logs):
1. **Cache** (`IvCacheEntity` / `iv_cache` JSON)
2. **Marketdata.app** (primary — `mdKey`)
3. **Massive.com** (`massiveKey`, only if key present; 60s cooldown after 429)
4. **Yahoo** (no key)
5. **Alpha Vantage** (`avKey`, skipped if blank — demo key doesn't work)
6. **Tradier** (`tradierKey`, dev token, 15-min delayed)
7. **RapidAPI** (`rapidKey`, Yahoo wrapper)
8. **Historical volatility** (last-resort fallback computed locally)

**Gotchas to remember:**
- The KDoc comment above `fetchIv` (line ~88) lists a DIFFERENT order ("Cache → Yahoo → Alpha Vantage → Tradier → Marketdata → RapidAPI → Historical") and is **OUTDATED** — Marketdata is actually first after cache, and Massive isn't even in the comment. Trust the code / `IV_SOURCE` logs, not the comment. The Settings IV-key description text is likewise stale.
- Settings exposes **4** IV key fields: **AlphaVantage, MarketData, Massive, RapidAPI**. **Tradier is used in code (source #6) but has NO settings field** — so `tradierKey` is effectively always blank unless added. Worth a settings field if Tradier coverage is wanted.
- IV is persisted on `PositionEntity.impliedVolatility` (open positions) → that's what `DashboardSummary.ivByTicker` is built from. There's **no per-ticker IV row** for watchlist-only tickers; Group BH's `HighIvScreen` holds those in an in-memory `_extraIv` map (not persisted — no DB row, no schema change).

### Alpha Vantage free tier: 25 req/day + 1.5s between calls
**Symptom:** "Note: Thank you for using Alpha Vantage…" returned instead of data; all calls fail rest of day.
**Fix:**
- Throttle: 1.5s between calls
- Cache aggressively in `IvCacheEntity` and `iv_cache` JSON pref
- Track daily count; surface to UI when at 20+/25
- Pre-market sync may consume daily budget — document for user

### Massive API: 60s cooldown after 429
Stored in `massive_rate_limit_at` DataStore key. Skip Massive entirely for 60s after a 429.

### Exchange rates from `open.er-api.com`
Free, no key, 1 req/24h cache. Cached in DataStore. Don't switch to a different provider without coordinating.

### Finnhub doesn't return dividend payment date
Symptom: "תאריך תשלום: לא זמין" hardcoded as fallback because Finnhub omits this. Plan: use Yahoo or Alpha Vantage for payment date when needed (see roadmap S14).

---

## ML Kit

### `text-recognition:16.0.0` triggers 16 KB page-size warning
**Symptom:** Build warning: `lib/arm64-v8a/libmlkit_google_ocr_pipeline.so` not aligned at 16 KB boundaries.
**Why it matters:** Required for Google Play submissions targeting Android 15+ from Nov 1, 2025.
**Active issue:** I5 — needs ML Kit version bump or workaround.

### ML Kit is declared TWICE in `app/build.gradle.kts`
Lines 73 and 97 both declare `com.google.mlkit:text-recognition:16.0.0`. Harmless dependency-wise, but worth cleaning up when touching the file.

---

## Background work

### `FlexSyncWorker` can be killed by Android battery optimization
**Symptom:** Auto-sync stops working "for some users" — no error, just silence.
**Reason:** Aggressive vendor battery optimizers (Xiaomi, Samsung, Huawei) freeze WorkManager periodic workers.
**Fix:** Show a settings option that opens battery-optimization exclusion intent. Document in settings. Cannot be auto-fixed.

### `AlertWorker` scheduling is in `OptionsTrackerApp.onCreate()` directly
Not behind coroutine/prefs check. Logs `ALERT_SCHEDULE`. If `adb logcat | grep ALERT_SCHEDULE` is empty after a Clean Build, the Application class isn't being instantiated — check `AndroidManifest.xml` `android:name=".OptionsTrackerApp"`.

### `DraftUpdateWorker` should NOT update CSP draft premiums (active issue S16)
Per CLAUDE.md Draft Update Rule + Dima's request. Currently still updates CSP premiums; needs disable for `strategyType == CASH_SECURED_PUT && status == DRAFT`.

---

## UI / Compose (OPT-specific)

For general UI rules (RTL, LTR wrapper, +/-, hardcoded colors, 2-decimal numbers): see `shared/conventions.md`.

### OPT history: 29 hardcoded color replacements in April
Background agent did 29 `Color(0x...)` → `AppTheme.colors.X` replacements across 7 files in April 2026. **Two times already.** Grep `Color(0x` to spot regressions before they accumulate again.

### LTR rule has been broken in 6+ screens repeatedly
The general LTR rule lives in `shared/conventions.md`. For OPT specifically, the violation pattern is consistent — newly-added Composables miss the wrapper. Active issue tracked in `state.md`.

### Dates rendering "wrong" was an ISO-FORMAT issue, NOT a bidi/RTL problem
**Symptom:** dividend/event dates showed as `2026-06-16` and looked reversed/foreign to Dima, who wanted `16-06-2026`.
**The trap:** Groups AV→AX burned multiple rounds treating this as an RTL bidi bug — adding `textDirection = TextDirection.Ltr`, then a Left-To-Right-Mark (U+200E) prefix, then both. None were the real fix.
**Root cause + fix (Group AZ, commit `bfbbcc1`):** the dates were simply in ISO `yyyy-MM-dd`. Dima wanted day-month-year. The fix is to **reformat the string** to `dd-MM-yyyy` (a file-scope `fmtDate(iso)` using `DateTimeFormatter.ofPattern("dd-MM-yyyy")`). A plain `dd-MM-yyyy` numeric string renders LTR naturally — once reformatted, ALL the LRM/textDirection hacks were removed.
**Lesson:** when a date "looks wrong," first ask whether it's the **format** (ISO vs dd-MM-yyyy) before reaching for bidi tooling. Money amounts with +/- still need the LTR wrapper (that's a genuine bidi concern); bare dates usually just need reformatting.

### SignedFormatter drops the "+" for positives; per-position values after a Hebrew label need `.percent`; em-dash ranges need an LTR span (Group BI, commits `47a1dcf` BI1/BI2 + `0160887` BI3)
Three related number-formatting lessons from Group BI:
- **`SignedFormatter.currency()`/`percent()` now OMIT the "+" for positives (GLOBAL change).** The positive branch returns `""`, not `"+"`. Only negatives show a sign (a "-", always after the ‎ LTR mark so it sits on the LEFT). This changed every call site of those two functions at once. Do NOT reintroduce a "+". `currencyUnsigned`/`percentUnsigned`/`number` were never signed and are unaffected. Verified nothing parses the "+" back out (`grep .startsWith("+")` = none).
- **A signed value sitting AFTER a Hebrew label must use `SignedFormatter.percent`/`.currency`, not a raw `"%.1f%%".format(...)`.** The per-position "שנתי" annual badge had a `CompositionLocalProvider(LayoutDirection.Ltr)` wrap (BH3) yet the minus STILL rendered on the right — because the badge string starts with the Hebrew label, which sets an RTL paragraph for the whole Text and the layout-direction wrap doesn't change the text's bidi base. The embedded ‎ mark inside `SignedFormatter.percent` is what forces the number LTR. Lesson: layout-direction wrap ≠ bidi base; for a number glued to Hebrew, the ‎ mark is mandatory.
- **Numeric ranges with an em-dash ("$X — $Y") or a "%-%" range reverse in RTL.** The cheapest fix that works: prepend `${SignedFormatter.LTR}` (the ‎ mark) to the START of the whole string — a leading ‎ forces the entire line to an LTR base so the range reads left-to-right while a trailing Hebrew word (e.g. " שנתי") still shapes correctly. That's exactly what BI3 did to the six New-Position premium-tier/annual strings (3 tier "<emoji> <hebrew>: $X — $Y" + 3 "12%-18%"/"18%-25%"/"25%+ שנתי"). A heavier alternative (LTR span via `CompositionLocalProvider(LayoutDirection.Ltr)` around just the numeric part, Hebrew label as a separate Text) also works but is rarely needed — reach for the leading-‎ first.
- **Trap (cost me many rounds in BI3):** those premium tiers are INLINE `Row{Text}` blocks in `AddPositionScreen.kt` (~1690-1718), NOT a `PremiumTierBox` composable — don't trust a stale memory of that name; grep the actual file before editing.
- **Edit-tool trap with emoji in source:** the tier Texts store the check/cross as LITERAL escape text `✅`/`❌` (not the rendered glyph). An Edit `old_string` containing the emoji glyph ✅/❌ will NEVER match (JSON decodes `\uXXXX` in your string to the codepoint, so you send a glyph; the file has the backslash-u text). Fix: either copy the literal `✅` text, or — better — anchor your Edit on a PURE-ASCII unique substring that avoids the emoji entirely (that's how BI3 finally landed: anchored on `"${if (minAchieved)` and `Text("12%-18%`).

### Group BJ (commits `d8ad9ff` + `afca093`) — corrects/extends the Group BI notes above
- **The positive "+" lived in MANY places, NOT just `SignedFormatter`.** BI2 only removed it from `SignedFormatter.currency()/percent()`, but most of the "+" the user actually saw came from `formatCurrency` + `formatCompactCurrency` (DashboardScreen.kt) plus ~13 inline sign sites: the fx-converter `fxSub`/`annualCompact`/top-movers gainers+losers/cleanNote-change/premium-credit lines in DashboardScreen, `Charts.formatBarValue`, `PortfolioHistoryScreen.signed`, `ActivityFeedScreen`, `UnrealizedPnlScreen`, `WatchlistScreen`, `ReportGenerator` daily-change, `AddPositionScreen` theo-price diff. **A global "remove +" MUST `grep -rn '"+"'` and sweep every `if (x >= 0) "+" else …` / `if (x > 0.005) "+" else …` value-sign, changing the positive branch to `""`.** KEEP only: the `"+${chipTickers.size - 4}"` overflow counter and the ReportGenerator DTE-boost NOTE `"+${...}% בגלל …"` (descriptive text, not a value).
- **A leading ‎ is NOT enough when the line STARTS with a Hebrew label** — this corrects BI3's "reach for the leading-‎ first" note above. BI3's leading-‎ fixed the `"12%-18% שנתי"` labels (they start with ASCII digits) but the tier rows `"✅ מינימלי: $X — $Y"` start with the emoji+Hebrew, so the embedded `$X — $Y` range still reversed on device. BJ2 fixed it by SPLITTING each tier row: an inner `Row(verticalAlignment = Alignment.CenterVertically){ Text("✅ <hebrew>: ") ; CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr){ Text("$X — $Y") } }`. Rule: **when a line begins RTL, put the LTR numeric range in its own `LayoutDirection.Ltr`-wrapped Text, with the Hebrew label as a separate sibling Text.**
- **Prefilled strike must be normalized via `fmtStrike`.** Opening Add-Position from the most-profitable-trades route passed the strike as a raw string → field showed `"75.00"`. `prefillFromBestTrade` (AddPositionViewModel) now does `strikeParts[0].toDoubleOrNull()?.let { fmtStrike(it) } ?: it` (also on the spread leg). Other prefill sites (loadPosition, parsed OCR, best/row) already used `fmtStrike` — mirror that.
- **PROCESS FAIL to avoid:** in this round I committed+pushed `d8ad9ff` while `./gradlew :app:compileDebugKotlin` was reporting **BUILD FAILED**, because I didn't read the error output before committing (a botched regex PowerShell had ballooned AddPositionScreen.kt to 3008 lines with an unbalanced brace). Recovery: `git show <good-commit>:<file> > <file>` to restore the known-good version, then re-apply the edits cleanly. **ALWAYS confirm "BUILD SUCCESSFUL" in the output before `git commit`.** Also: prefer a single whole-block PowerShell `IndexOf`-based replace over a multi-match regex when restructuring Compose blocks — the regex `Singleline` `.*?` matched across the wrong boundaries and interleaved tiers.

### Group BK (commits `74f63db` BK1 + `5e7cc88` BK2) — "+" belongs on price-MOVEMENT %, not on money
- **BJ over-corrected by stripping "+" EVERYWHERE.** The user wants "+" BACK on stock daily-MOVEMENT % (a +5% rise reads as meaningfully positive) but NOT on P&L / returns / money. So the rule is now nuanced, not global.
- **Movement-% sites that SHOW "+" (positive branch = `"+"`):** DashboardScreen top-movers gainers (~555) + losers (~620), the abnormal-note changePct (~1594), `ReportGenerator` daily-change string (~672), `WatchlistScreen` day-change (~166, written `if (pct >= 0) "+" else "-"` with `abs(pct)` so negatives show "-X%"). AlertsScreen's `alert.changePercent` renders with its own ▲/▼ arrow (no "+").
- **Money / P&L / return sites stay WITHOUT "+" (positive branch = `""`):** `formatCurrency`, `formatCompactCurrency`, `annualCompact`, fx `fxSub`, `PortfolioHistoryScreen.signed`, `ActivityFeedScreen` $, `UnrealizedPnlScreen` %, `Charts.formatBarValue`, premium credit/debit, theo-price diff. Don't blanket-revert BJ — only the movement-% sites get "+" back.
- **"ייצא מהקאש" (cash leaving on assignment) shows a leading minus `"-$X"` in LossRed** — it's an outflow. The value `netCashOnAssignment = (strike − premium) × 100 × contracts` is positive; the minus is hardcoded in the string (`"-\$${...}"`), and the Hebrew label "ייצא מהקאש: " is a SEPARATE Text from the LTR-wrapped value Text (so the Edit anchor is the `netCashOnAssignment` value line, NOT the Hebrew label).

### Group BP (commit `942af85`+`46f717f`) — MarketData HTTP 203, splitApiKeys no-space, fast build gate
- **MarketData returns HTTP 203 (Non-Authoritative) for a DELAYED data feed — ACCEPT it.** The user's plan serves 24h-delayed option data as `203`, with the SAME body structure and the IV present. Rejecting anything `!= 200` made liquid tickers (NVDA/SOFI/SOXL) fall through to Yahoo/AlphaVantage and end as "—" — *after MarketData had already spent the credits*. Fix in `fetchIvFromMarketdata`: `if (responseCode != 200 && responseCode != 203)`. (The "prefetchContractIvs 203" item from the task was a no-op — that path uses the Massive API, not a MarketData chain.)
- **`splitApiKeys` must NOT split on space.** It split on `"\n", ",", ";", " "`; a key with a stray leading/trailing space got forged into invalid fragments — the device showed `keyIndex 1/3` for a 2-key field (the failover log's count is the quick tell). Split on `\n , ;` only, then trim+filter+distinct.
- **Routine build verification is the FAST gate, NOT `clean assembleDebug`.** Use `./gradlew :app:compileDebugKotlin 2>&1 | tee /tmp/optbuild.log`; PASS only if `grep "^e: " /tmp/optbuild.log` is EMPTY *and* the output has "BUILD SUCCESSFUL". `clean assembleDebug` is slow (caused 30+ min rounds) — run only at the very end for an installable APK. Codified in CLAUDE.md + AGENTS.md. The recurring failure: reading the gradle *tail* instead of grepping `^e: ` pushed broken builds in two prior rounds — grep `^e: ` every time.

### Group BM (commit `34b5ba3`) — IV multi-key failover, 4s timeouts, historical fallback prices, key-log security
- **IV providers now support MULTIPLE keys (failover).** A provider's key field may hold several keys (newline / comma / `;` / space separated). `IvService.splitApiKeys(raw)` parses them; `fetchIv` loops over each key per provider — first non-null wins, on null it logs `IV_KEY_FAILOVER` and `delay(400)` then tries the next, and a blank field → empty list → provider skipped entirely (no wasted call). This is what lets a rate-limited MarketData key roll over to the next. **NEVER log the key value — only keyIndex/size.** Provider order is unchanged (Marketdata→Massive→Yahoo→AlphaVantage→Tradier→RapidAPI→Historical).
- **`withTimeout` does NOT cancel a blocking `HttpURLConnection`.** The VM wraps each fetch in `withTimeout(8_000)`, but a blocking socket read ignores coroutine cancellation — so the REAL bound is the connection's `connectTimeout`/`readTimeout`. They were 10_000; BM cut all of them to 4_000 so a slow/limited key fails fast and failover proceeds. If IV sync ever "feels stuck" again, check the socket timeouts, not just the coroutine timeout.
- **The historical-vol fallback (Source F) only fires when `fetchIv` is given non-null prices.** `syncIvForTickers` used to pass `currentPrice=null, previousPrice=null`, so a ticker whose option-IV sources all failed got nothing. BM reads the stock + watch-scan snapshots once and passes each ticker's `current`/`previous` (the snapshot JSON keys) into fetchIv, so empty tickers get an HV estimate. Snapshot price keys are `"current"` / `"previous"` (per-ticker nested object).
- **Cache fn is `cacheIV(ticker, iv)`** (in-mem, 5-min TTL) — not `saveToCache`. Don't invent the latter.
- **Never log API-key characters or prefix.** Removed the `first4=${key.take(4)}` SAVE logs (openai/anthropic/gemini) → `present=${key.isNotBlank()}`. `len=` alone is borderline; prefer present-only.
- **`syncIvForTickers` had been silently skipping Massive** — the fetchIv call passed only 5 positional key args (massiveKey defaulted to ""). BM passes massiveKey too.

### Group BL (commit `968ca89`) — session badge weekday check, parallel IV sync, Tradier field
- **Session badge ("פרה"/"אחה״צ") must check the WEEKDAY, not just the NY time.** It was computed from `nyTime` (LocalTime) only, so Sat/Sun 4:00–9:30 ET wrongly showed "פרה". Fix: compute `nyNow = ZonedDateTime.now(America/New_York)`, derive `isWeekend = dayOfWeek in {SATURDAY, SUNDAY}`, and gate both windows on `!isWeekend`; badge shows "סגור" on weekends. (DashboardScreen.kt ~482.) Same trap applies to anything that infers market-open from time alone.
- **IV sync must run CONCURRENTLY.** `syncIvForTickers` fetched 25 tickers SEQUENTIALLY, each `withTimeout(20_000)` + `delay(800)` → 6–8 min when sources were slow/failing (felt stuck). Fix: `coroutineScope { list.map { async(Dispatchers.IO){ sem.withPermit { withTimeout(8_000){ IvService.fetchIv(...) } } } }.awaitAll() }` with `Semaphore(6)` and an `AtomicInteger` progress counter; apply results after the join. Finishes ~10–20s. Needs imports `kotlinx.coroutines.async`, `awaitAll`, `kotlinx.coroutines.sync.withPermit` (Semaphore/Dispatchers/withTimeout/coroutineScope were used fully-qualified). Keep the try/finally that resets `_isSyncing`.
- **Tradier had no settings field, and the IV try-order helper text was wrong.** IvService uses Tradier as source #6 but SettingsScreen never exposed an input for it (state.tradierApiKey/updateTradierApiKey/saveTradierApiKey all existed already — just no field). Added the OutlinedTextField. The helper text claimed the order was "Alpha Vantage → MarketData → RapidAPI" — the REAL order is "MarketData → Massive → Yahoo → Alpha Vantage → Tradier → RapidAPI → historical volatility" (prices: Yahoo v8 → Finnhub → Yahoo v7). When you see an order/description string in settings, verify it against IvService, not the comment.

### Calendar arrows feel reversed in RTL
**Symptom:** Right arrow goes to next month, left arrow to previous (per Dima).
**Reason:** RTL flips visual direction but logical "next" should still be ← in Hebrew.
**Fix:** Decouple visual direction from logical action — track open issue S2 in roadmap.

---

## Process / workflow

### "All agents done. Working tree clean" doesn't mean it's verified
Claude Code reports "all 6 background agents have completed successfully" — this means the agents finished, NOT that the work is correct on device. **Always:** `git pull && ./gradlew assembleDebug && install on device && smoke-test the changed screens` before declaring a round done.

### Don't re-prompt completed items
**Symptom:** Claude Code wastes a session redoing P3 items because the spec didn't mention they were already done.
**Fix:** Spec Writer agent must read `roadmap.md` first. State Tracker agent confirms before any new round.

### Clean Build is required after Application/Manifest/DB changes
**Symptom:** Logs that should appear are empty after Run; behavior unchanged despite committed code.
**Fix:** Tell Dima to do **Clean Build** (not just Run) when changes touch `OptionsTrackerApp.kt`, `AndroidManifest.xml`, or Room schema. Lesson learned March/April 2026.

### Background AGP / network errors during build are usually transient
**Symptom:** "Could not resolve com.android.tools.build:gradle:X.Y.Z".
**Fix:** Retry. If repeated, check `gradle.properties` for proxy/mirror config.

### `git sync` alias = fetch + merge + push
Configured in Dima's git config. Don't assume it's a standard git command in other contexts.

---

## Security

- **Don't log Flex XML content** — contains account numbers and balances
- **API keys live in DataStore plain** for now — migration to EncryptedDataStore is open work
- **`API_KEYS` log tag** in `AppPreferences` only logs `len=N first4=ABCD`, never full keys — preserve this pattern when adding new providers

---

## Pitfalls to avoid

- **Don't add new dependencies without flagging them.** Hilt / Compose / Room / WorkManager / ML Kit / Coil / Gson are the load-bearing seven. Resist anything that overlaps.
- **Don't introduce kapt** — KSP only.
- **Don't bump Room DB version without a migration.** v30 with 21-migration chain is the current state.
- **Don't assume `CLOSED` enum value.** It's `CLOSED_BTC`. Other closes are `EXPIRED` / `ASSIGNED` / `ROLLED`.
- **Don't store secrets in plain SharedPreferences** — use DataStore (which we do) until migration to EncryptedDataStore lands.
- **Don't change `syncSource` enum semantics** — it's what protects manual data on `fullResync()`.
- **Don't change the +/- left-of-number convention** — Dima will spot it immediately and ask for revert. NOTE (Group BI): positives now show NO sign at all (the "+" was dropped globally in `SignedFormatter`); only negatives show a "-", and it stays on the LEFT via the ‎ mark. Keep it that way — don't re-add "+".

---

## Log tags reference (OPT)

When debugging, filter `adb logcat` by these tags:

- `IV_CACHE_BUILD` — Massive prefetch / IV cache population
- `IV_LOOKUP` — IV lookup attempts and cache hits/misses
- `IV_SAVE` — Position save events with IV
- `OWL_DEBUG` — IBKR OWL assignment detection
- `FUNDS_TRACE` — `availableFunds` parsing
- `PORTFOLIO_DBG` — portfolio value calc
- `SYNC_SCHED` — FlexSyncWorker scheduling
- `ALERT_SCHEDULE` — AlertWorker scheduling (empty = Application class not instantiated → Clean Build needed)
- `WHEEL` — wheel cycle detection
- `PREMIUM_DAY_TOTAL` — premium-of-day rollup
- `API_KEYS` — masked key presence (`len=N first4=ABCD`)
- `CC_ASSIGNMENT` — CC assignment probability calc
- `CSP_CASH` — CSP cash recommendation calc — *currently EMPTY (branch not reaching)*
- `PROFITABLE_REPORT` — profitable-tickers aggregation — *currently EMPTY*
- `MONTHLY_TARGET` — monthly target unification (planned)
- `ABNORMAL` — abnormal price movement alerts
- `BTL_DEBUG` — temp tag for "בתהליך" duplicate hunt
- `PORTFOLIO_SORT` — portfolio sort mode changes
- `POST_IMAGE` — Coil image fetch (relative URLs failing)

---

## "Toast already killed" log spam

**Symptom:** `Toast already killed` error in Logcat.
**Reason:** Toast shown from a Composable that was already disposed (e.g., navigation happened mid-Toast).
**Fix:** Use `SnackbarHost` for in-app notifications, OR show Toast from Application context only after confirming lifecycle is still active.
**Tracked as:** S20 in roadmap.md.

---

## Color regression watchlist (OPT-specific reminder)

The color semantics defined in `shared/conventions.md` (green = realized profit, blue = premium received, red = realized loss) have been broken multiple times in OPT — most recently after the activity feed dedup change in commit `7df9465`, where editing a position changed the row color from blue (premium) to green (realized profit) even though no realization happened.

**Pattern to watch:** any change to ActivityEventEntity insert/update logic, ProfitCalculator coloring, or feed rendering can silently swap blue↔green. PR Reviewer should grep for `PrimaryGreen\|AccentBlue` near event/feed code on every PR touching those areas.

**Common confusion:**
- An OPEN CC has both: premium received ($1.50 collected) AND unrealized P&L (mark price moves). The premium portion is BLUE (locked income, no realization yet — but it's already yours). Unrealized portion has its own coloring.
- A CLOSED position has only realized P&L → GREEN if profit, RED if loss.
- A position that gets EDITED but stays open should retain its prior coloring (blue if it was a premium-received row, etc.).

---

## Critical: verification logs MUST appear in logcat before declaring "done"

There's a pattern of "fix committed but didn't actually take effect." From now on, EVERY fix that includes a log tag MUST be verified by Dima running `adb logcat | grep <TAG>` after a Clean Build. If the expected log line doesn't appear, the fix is NOT done — even if `git log` shows the commit.

Examples (currently broken):
- `CSP_CASH` log empty → `cashNeeded` calc isn't being called
- `PROFITABLE_REPORT` log empty → aggregation function never runs
- `ALERT_SCHEDULE` log empty → AlertWorker not actually scheduled

When a verification log is empty, the bug is upstream of the calc — find which composable/function should have triggered it and fix that path first.

- (Group BQ) Update agent-memory by APPEND + injected `git rev-parse --short HEAD`, never Edit (anchor-matching fails repeatedly) and never hand-typed hashes. MarketCalendar centralizes NYSE non-trading days (weekend + computed holidays w/ observed shift + Good Friday). NOTE: the calendar grid renders day cells INLINE in CalendarScreen.kt — there IS a separate CalendarDayCell.kt component but it is NOT used by the month grid; edit the inline Text.

- (Group BR) Realized P&L is DISPLAYED as ibkrRealizedPnl ?: calc, and IBKR reports $0 for assignments, so assigned options ALREADY show $0 — do NOT change realizedPnL to "fix" an assigned $0. Only the EXPECTED projection (expectedProfitAtExpiration ~line 286, NOT realizedPnL ~line 100) needed aligning: ITM/assigned->$0, OTM/expires->premium. The real wheel gain lives on the STOCK (fifoPnlRealized of STK trades), not the option.

### Stock realized P&L = IBKR fifoPnlRealized on STK trades (not the option)
**Symptom:** Assigned-wheel gains/losses (RKLB ~+$1504, PLUG ~-$3000) were invisible — the option correctly shows $0 on assignment, but the real gain/loss lives on the STOCK that was assigned then later sold.
**Reason:** IBKR reports it as `fifoPnlRealized` on the STK sale trade. The Flex trades parse (ImportViewModel ~line 221) DROPS all STK rows (`assetCategory != OPT && != FOP -> null`), so it was never captured.
**Fix (Group BS prime):** a SEPARATE pass `captureStockRealized(xmlTrades)` aggregates STK `fifoPnlRealized` per ticker per month into AppPreferences JSON (`stockRealizedByTicker`, no DB migration) — STK is NOT turned into a position. Shown in a SEPARATE dashboard section, kept apart from the options/premium realized totals. Do NOT fold stock realized into `realizedPnL()` / the options total.

### Stock section shows REALIZED stock P&L only (completed sales), not open-CC unrealized
**Context:** The "💰 רווח/הפסד מניות (ממומש)" section / StockRealizedScreen reflects IBKR `fifoPnlRealized` on COMPLETED STK sales only. An OPEN covered call whose underlying stock has an unrealized loss/gain does NOT appear there until the shares are actually sold (assignment or manual close) — this is CORRECT, not a bug. Example: PLUG still open → not shown; RKLB closed/sold → shown. Do not "fix" the absence of an open holding by injecting unrealized numbers into this section; if projected/unrealized stock P&L is wanted it belongs in a SEPARATE clearly-labeled view (open question, pending user decision).

### Projected stock P&L (open ITM CCs) is DISPLAY-ONLY — never feeds realized/expected
**What:** `DashboardViewModel.projectedStockPnl` computes (strike − avgCost) × shares for OPEN covered calls that are ITM (currentStockPrice >= strike). It is shown on the compact card ("📊 צפוי (CC פתוח)") and as a separate section in StockRealizedScreen.
**Rules:** ITM gate is `currentStockPrice >= strikePrice`; OTM CCs (keep the stock — no forced sale) and CSPs (no shares yet) are EXCLUDED. It is the same stockDelta BR1 removed from `expectedProfitAtExpiration` — recomputed for display only. Do NOT let it feed any realized/expected/options total, and do NOT change expectedProfitAtExpiration / realizedPnL / ibkrRealizedPnl to source it. Realized stock section (BS/BT) still shows only completed sales; projected is the pre-assignment view.

### Imported CCs have NULL stockPurchasePrice/sharesHeld on the entity — cost+shares live in stockSnapshot
**Symptom:** A calc that reads `pos.stockPurchasePrice` / `pos.sharesHeld` silently drops every IMPORTED covered call (e.g. PLUG), keeping only manually-entered ones (MULL/ASTS).
**Reason:** The Flex import stores a CC cost basis + share count in the stockSnapshot JSON (AppPreferences.getStockSyncSnapshot, keys `avgCost`/`shares`/`current`) + manual overrides — it only sets `currentStockPrice` on the position entity, NOT stockPurchasePrice/sharesHeld.
**Fix:** For ANY CC cost/share math use `AvgCostResolver.resolve(ticker,pos,prefs)` (suspend) or `AvgCostResolver.resolveFromSnapshot(ticker,pos,mergedSnapshot)` (sync, for Flow `combine` builders) for avgCost, and read shares from the snapshot (`optInt("shares")`, override-first) — NEVER trust the raw entity fields. Canonical reference: the `openPositions` StateFlow + `projectedStockPnl` (Group BV) in DashboardViewModel.

### The recurring RTL-date bug is now solved by the shared LtrText component — USE IT
**Symptom:** dates/numbers reverse inside the RTL Hebrew UI (e.g. "2026-06" → "50-2026"); totals wrap/truncate to a second line. This kept recurring because each new composable forgot the `CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr)` wrap.
**Fix (Group BW prime):** use `com.dima.optionstracker.ui.components.LtrText` for EVERY date / number / price / English string (it wraps the LTR provider and defaults `maxLines=1, softWrap=false`). For a header row, give the Hebrew title `Modifier.weight(1f, fill=false)` + maxLines=1 + TextOverflow.Ellipsis and put the amount in an LtrText so the number never wraps. Hebrew labels stay a normal Text. Codified in CLAUDE.md + AGENTS.md.

### LtrText fixes DIRECTION, not FORMAT — month/date format must be MM-YYYY / DD-MM-YYYY
**Symptom:** even after LtrText (LTR), a month chip reads "2026-06" — correct direction but wrong order; the app convention is month-before-year.
**Fix:** format the displayed string month-before-year (`fmtMonth("2026-06") -> "06-2026"`), keep LtrText so it stays left-to-right. Keep the underlying KEY ("YYYY-MM") for lookup — change only the shown string.
**Header layout rule:** the TITLE wraps (`softWrap=true` + `Modifier.weight(1f)`, NO maxLines/ellipsis — never truncate the title) and only the NUMBER is one line (LtrText, maxLines=1, softWrap=false, no weight). BW3 had wrongly truncated the title with ellipsis.

### IV quota cooldown: Double.NaN is the "quota" signal; cooldown is MONTHLY, key is hashed
**What:** to skip a provider key that hit its credit/quota until next month, the keyed IvService providers return `Double.NaN` on a QUOTA error (MarketData 402/429, AlphaVantage Note/Information/Error-Message, Massive/Tradier/RapidAPI 402/429/403). NaN is DISTINCT from null (= other failure) and from a value (= success).
**Rules:** NaN must NEVER be cached or returned as an IV — each per-key loop guards `value != null && !value.isNaN()` before cacheIV/return; on NaN it calls markKeyExhausted + logs, then tries the next key. fetchIv still only ever returns a real value or null externally. Cooldown is MONTHLY for ALL providers (MarketData credits reset monthly; AlphaVantage daily 25 treated as monthly — acceptable, it is a weak fallback). The key is identified by `k.trim().hashCode().toString(36)` (one-way) stored in AppPreferences `exhausted_keys_json` as hash->"YYYY-MM" (auto-resets when the month rolls over); the RAW key is NEVER persisted or logged — logs show only provider + keyIndex.

### IV key-status UI MUST reuse IvService.splitApiKeys + IvService.keyHash (1-based #N)
The IV failover loop logs keyIndex=i+1/size (1-based) — any key-status UI MUST reuse `IvService.splitApiKeys` (now public) + `IvService.keyHash` so the displayed "#N" AND the cooldown hash both match the failover loop exactly (no second hash, no drift). Finnhub is a SHARED key (prices + news + dividends), Massive = IV + dividends → group Settings sections BY PROVIDER with usage notes, not a key per feature. Never render or log a key value — status shows provider + #N + state only.

### IV status card #N count = IvService.splitApiKeys count
The IV status card "#N" comes from IvService.splitApiKeys (delimiters: newline, comma, semicolon) — real API keys contain none of these, so "shows 3 but I entered 2" means two keys are comma/semicolon-joined on one line (or a hidden extra line) in the STORED value, NOT a bug; the failover loop sees the same count (Logcat keyIndex=X/N).

- (Group CB) The rotating Sync icon on the dashboard is keyed on _isSyncing — any sync entry point (e.g. refreshAllPositionIVs) MUST set _isSyncing=true (guard + finally-false) or the icon will not spin and the buttons will not disable; one-shot getLastIvRefresh() reads go stale, observe the appPreferences.lastIvRefresh Flow for live UI.

- (Group CC) NEVER associate news (or any text->ticker mapping) by substring contains() — short symbols like ASTS hit forec/broad/pod-CASTS and arbitrary URL paths; carry the fetched source ticker on the item and match extra mentions with word boundaries (TICKER) on headline+summary, never on url.

- (Group CD) CompositionLocalProvider(LocalLayoutDirection=Ltr) sets LAYOUT direction only — it does NOT set a Text's bidi base direction. A Text whose string starts with a Hebrew char still resolves RTL and reverses embedded LTR number runs; force `style = TextStyle(textDirection = TextDirection.Ltr)` on mixed Hebrew+number labels that must read left-to-right.

- (Group CE) For a progress bar that must FILL left-to-right under an RTL app, wrap the fill Box in LocalLayoutDirection=Ltr (fillMaxWidth(fraction) aligns to start, which is RIGHT under RTL); and to mix a Hebrew label with LTR numbers, split them into separate Texts in a Row rather than one bidi-mixed string.

- (Group CG) To make a fill Box align to the LEFT under an RTL app, the LocalLayoutDirection=Ltr must wrap the PARENT Box (child alignment follows the parent's direction); wrapping only the children does NOT change where the fill sits.

Partial closes: partialNets + FlexSyncWorker create a closed slice record (fifoPnlRealized from the closing trade rows, never computed) + ActivityEvent; idempotent on re-import (explicit non-open ticker+strike+type+expiry+closeDate+qty guard — repository.isDuplicate would match the still-open row and must NOT be used for slices). CC reminder premium: prefers a daily Yahoo chain quote (strike >= max(price*1.02, costBasis), DTE 21-35, bid per share -> per-contract display); heuristic fallback. NOTE: premiumPerContract app-wide is per SHARE (total = x100xcontracts).

Feed shows ActivityEvent.amount (STORED at creation), NOT recomputed — so a P&L calc fix doesn't retroactively fix old feed rows; a one-time OptionsTrackerApp migration (FT2) reconciles amount/timestamp to ibkrRealizedPnl ?: realizedPnL and expiry/close@16:00 ET (amount only for rows that already had one; amount-less expiry rows keep null, timestamp-only). Auto-expire fires at 16:00 ET on the expiration date, not at ET-midnight (FT1).

Feed migration: ASSIGNED event timestamp must use the assignment date (assignmentDate ?: closeDate) — early assignments happen BEFORE expiry, so expirationDate@16:00 can even be a future date; only EXPIRED uses expirationDate, CLOSED uses closeDate.

Stock-sale realized P&L lives as STOCK_SOLD ActivityEvents (NOT positions) — fifoPnlRealized is already net of commission. Realized TOTALS sum closed POSITIONS in DashboardViewModel + ReportGenerator, so STOCK_SOLD is NOT yet counted there (Phase 2). EventType is exhaustive-when across feed + dashboard (icon-map, amtColor, eventPriority/feedEventPriority) — appending a value breaks EVERY no-else when at compile time; rely on the build to find them all (6 found for STOCK_SOLD). Feed migration: ASSIGNED timestamp uses assignment date; only EXPIRED uses expirationDate.

'מחק וייבא' must NEVER deleteAllPositions() — that wipes manual positions. Use deleteImportedNonDraftPositions() (sync_source!='MANUAL' AND status!='DRAFT'); don't wipe the stock snapshot (saveStockSyncSnapshot('{}')) either — BA3 prune handles refresh/removal while preserving manual entries.

Much of the app logs DEBUG at Log.e level (CC_ENTRY/UNREAL_DISPATCH/CC_CALL etc.) — these flood 'level:error' in Logcat. CC ones demoted in FX (Log.e→Log.d); others (startup tags: APP_ONCREATE/FEED_FIX/BACKFILL/FEED_CLEANUP) remain at Log.e but are once-per-startup, not per-recomposition spam.

NEVER run the Flex import/sync in viewModelScope — switching tabs clears the Settings VM and cancels it mid-way (JobCancellationException in doImport), silently aborting the capital update (applyPortfolioToSettings) + stock-sale capture (importStockSoldEvents/captureStockRealized). Use the app-scoped @Singleton CoroutineScope (AppModule.provideApplicationScope). Light helpers can stay on viewModelScope.

applyPortfolioToSettings saves capitalAllocatedOptions (the dashboard 'הון זמין' = summary.allocatedCapital). It must run INLINE in the app-scoped import coroutine (now a suspend fun) — if it launches its own viewModelScope, a tab-switch cancels it and capital is silently NOT saved, while portfolioValue still updates via saveEquitySummaryNav in fullResync. Pairs with FY (import on appScope).

Dashboard 'הון זמין' (allocatedCapital) priority in ReportGenerator: manual(getAvailableFundsManual + isAvailableFundsManuallySet) > getAutoEstimatedFunds > MonthlyTarget.capitalAllocatedOptions. A manual pin overrides sync forever unless cleared; the sync now clears it (GA) when it has a real cash value (cash>0) via setAvailableFundsManuallySet(false) + saveAutoEstimatedFunds(cash). AppPreferences setter names: saveAutoEstimatedFunds / setAvailableFundsManuallySet (NOT set*Funds/save*ManuallySet — verify before calling).

STOCK_SOLD ActivityEvents are the per-sale source of truth (ticker + 'qty מניות @ $price' description + realized fifoPnl amount + trade timestamp); query via getEventsByTypeAndTicker(STOCK_SOLD,ticker). captureStockRealized stays the per-MONTH aggregate (DashboardViewModel.stockRealized). They are intentionally NOT a duplication: month total (card) vs per-sale detail (drill-down) vs chronological feed. Two feed surfaces both render STOCK_SOLD and both now route taps to stock_realized: ActivityFeedScreen.ActivityEventCard + DashboardScreen.DashboardActivityRow.

Short stock: parseStockPositions returns SIGNED qty (do not re-add abs). Snapshot merge is flip-aware (sign change always wins; else larger |qty|). Shorts (shares<0) are intentionally value=0/excluded from the portfolio total in GD1 — GD2 adds liability/MtM value + inverted unrealized P&L ((entry-current)*|qty|). The CC-projected-P&L loop skips shares<=0 by design (a short isn't a CC). KNOWN GD1 GAPS for GD2/GD3: (a) PortfolioEventsScreen still computes shares*price (שווי נוכחי) + dividend projections per-ticker → shows negative for a short; (b) FlexSyncWorker background merge keeps the >0 filter so shorts persist via MANUAL import only; (c) most snapshot reads use takeIf{>0} so they silently drop shorts.

StockRealizedScreen feed-tap (GB2/GE): the auto-expand+highlight LaunchedEffect MUST key on initialSaleTs too (not just initialTicker), else tapping a different sale of the same ticker won't re-fire. And the month chip must be set from the tapped sale's month (monthKeyOf(initialSaleTs)), else GC's month filter hides the sale. Zone nuance: data.byMonth/chips use IBKR tradeDate (ET) while monthKeyOf uses systemDefault (Thailand) — can disagree at month boundaries (pre-existing); GE picks monthKeyOf to stay consistent with the drill-down filter.

Short stock value = (avgCost - current)*|shares| (NOT shares*price = gross liability, which double-counts the cash proceeds). avgCost for a short MUST come from the short entry (Flex costBasisPrice captured on the flip), not the old long basis — GD2 overwrites it for shares<0 (snapshot avgCost-save block in ImportViewModel). Verify via SHORT_AVGCOST log (~714.78 for MULL). In PortfolioBreakdownScreen a short's value cell is colored as P&L (green value>0 / red value<0); included=true so it shows in the MAIN list. If no avgCost, GD2 falls back to GD1 (value=0/excluded, SHORT_VALUE log) — never guesses.

GF1 root cause: StockRealized drill-down month filter (monthKeyOf) MUST use America/New_York, not systemDefault — captureStockRealized byMonth keys + STOCK_SOLD ts are ET (IBKR tradeDate). A Thailand-zone monthKeyOf drifts the deep-linked month off the ticker's byMonth key so perTickerForMonth hides the row (symptom: only MULL/mid-month worked). Also match ticker case-insensitively (event ticker = raw symbol; row key = uppercased) and treat saleTs<=0 as the no-value sentinel.
GF3 split rule: a STK SELL with openCloseIndicator containing BOTH 'C' and 'O' is an assignment that CLOSED part of a long + OPENED a short. Displayed sale count = |tradeQty| - |resulting short (parseStockPositions, signed)|; realized stays IBKR fifoPnlRealized (already the closed-portion P&L). The short-open is the -N snapshot position, NOT a separate sale event. If the closed qty can't be determined, leave full qty (never guess).

Short <100 shares → 'לא נכלל' (not main 'מניות בתיק'); the main holdings list is 100+ only (longs via shares>=100||assignment, shorts via |shares|>=100). A sub-100 short KEEPS its inverted-P&L value (NOT 0) in 'לא נכלל' + the dashboard open-positions row. openPositionsCount includes distinct short-stock tickers (shares<0 + valid avgCost, not an existing option leg). Background sync (FlexSyncWorker) now mirrors GD1b+GD2a for shorts. PortfolioEventsScreen already excludes shorts from dividends via shares>0 guards (no change needed — a short pays, doesn't receive, dividends).

Feed-tap scroll (GH1): StockRealizedScreen's per-ticker table is a SINGLE LazyColumn item, so animateScrollToItem can't target a specific ticker row — use BringIntoViewRequester on the expanded row + bringIntoView() in a LaunchedEffect keyed on expandedSales (fires after the drill-down composes). Gate on a real feed tap (initialSaleTs>0); manual tap clears the pending scroll.
Assignment two-event rule (GH3): a STK SELL with openCloseIndicator containing BOTH 'C' and 'O' = assignment that CLOSED part of a long + OPENED a short. Emit TWO feed events: STOCK_SOLD (closed qty = |tradeQty|-|short|, realized = fifoPnlRealized) + STOCK_SHORT_OPENED (qty = |short|, amount 0, realized 0, non-clickable). 46 closed + 54 short-open = 100. STOCK_SHORT_OPENED amount=0 so realized totals never change; it's NOT in getStockSalesForTicker (STOCK_SOLD only). Movers: a short (shares<0) is a real position — phantom filter is shares==0 (NOT <=0).

Feed-tap scroll (GI1, FINAL): StockRealizedScreen's per-ticker table is ONE LazyColumn item — BringIntoViewRequester on an inner row does NOT scroll the outer list (GH1 failed). Use rememberLazyListState + onGloballyPositioned to measure the expanded row's offset within the table item (targetRowY - tableTopY via positionInRoot, an EXTENSION fn needing import) then listState.animateScrollToItem(1, offset). Gate on initialSaleTs>0; manual tap clears pendingScrollTicker.
STOCK_SHORT_OPENED (GI2): shows proceeds (qty × short-entry avgCost from snapshot) in the DESCRIPTION as neutral info ('@ 714.78 · התקבל $38,598'); amount=null so no $0.00 and never in a realized total. Emission is find-or-insert-or-update by ticker+timestamp (so re-import upgrades older rows). Realized totals come from captureStockRealized/positions, NOT feed-event amounts — short-open never affects them.

StockRealizedScreen scroll REQUIRES discrete LazyColumn items + animateScrollToItem(index) — offset-math via positionInRoot/onGloballyPositioned FAILS because the table top (tableTopY) is often still 0f when the LaunchedEffect runs. Discrete items: header card (0), sort header (1), itemsIndexed rows (2..); index = 2 + ticker index in the CURRENT sorted+month-filtered list. Removed global spacedBy; use per-item card background (rounded top on sort header, rounded bottom on last row) so rows still read as one card.
Short-open proceeds (STOCK_SHORT_OPENED) MUST come from rawFlexXml OpenPosition costBasisPrice (svc.parseOpenPositions), NOT the snapshot avgCost — the snapshot avgCost is unpopulated when importStockSoldEvents runs (it returned $0). Proceeds = qty × costBasisPrice, amount=null (informational, never a realized total). Tapping a short-open row routes to PortfolioBreakdown (no sale to drill into).

Feed-tap scroll index MUST be computed in a SEPARATE effect keyed on the FRESH filtered rows (the body list itemsIndexed renders) — computing it right after setting selectedMonth reads the STALE list (new-month ticker absent) → idx=-1 (GK1 bug). headerItems before ticker rows = 2 (total/chips card + sort header). If idx<0, leave pendingScrollTicker set to retry on the next rows change.
Short-open proceeds MUST mirror the ~595-606 open-positions parse: svc.parseOpenPositions(rawXml), key = underlyingSymbol?:symbol.first() (NOT uppercased), value = costBasisPrice?:costPrice → 714.78. The snapshot avgCost is NULL when importStockSoldEvents runs (don't rely on it). Tapping a short-open row shows a details DIALOG (qty/entry/proceeds/date from the description), not the general שווי תיק page.

Short-open feed row → REAL DETAIL PAGE, not a dialog (GL4, hash bfdaf84): the GL3 AlertDialog parsed the entry from the event DESCRIPTION (qty/@price/proceeds) which carried the trade price ≈690 — wrong. The detail page (ShortPositionDetailScreen, route short_detail/{ticker}) instead reads the LIVE snapshot via DashboardViewModel.shortHoldingFor(ticker) (same appPreferences.stockSyncSnapshot Flow as portfolioHoldings). avgCost there is the short ENTRY (≈714.78, GD2a overwrites the stale long basis for shares<0). Inverted P&L = (avgCost-current)*|qty|, green when price<entry. shortHoldingFor emits null when shares>=0 (not a short) so the page shows an empty state. Pattern: a feed row with no positionId that needs live position data should nav to a ticker-arg detail screen + read the snapshot, NOT embed a description-parsed dialog.

Feed "position not found" after re-import (GL4 TASK B, hash bfdaf84): an ASSIGNMENT/expiry feed event (e.g. "ASTX פקע והוקצה") keeps a positionId that points to an option position DELETED on re-import (NET-zero close) → tapping dead-ended on ClosePositionScreen.positionNotFound ("פוזיציה לא נמצאה"). isDeletedPosition (strikethrough) only catches positions removed via a POSITION_DELETED event with deleteTime>eventTs — a re-import removal has NO such event, so it was missed. Fix: VM exposes existingPositionIds (repository.getAllPositions().map{id set}); feed onClick routes positionGone (id !in set, guarded on set.isNotEmpty() to skip the load window) to onNavigateToTickerDetail(ticker). Working records (id still present) are unchanged. Both feed surfaces (DashboardActivityRow + ActivityFeedScreen.ActivityEventCard) fixed; ActivityFeedViewModel now injects OptionsRepository. Log tag FEED_CLICK "resolve positionId=.. gone=..".

- 2026-06-20 short-open flip (fb8b538): Never exact-match raw Trade and OpenPosition ticker strings for resulting stock quantity. Canonicalize to the trade key and retain the signed position (position ?: quantity ?: currentQuantity); otherwise netStockPos silently becomes 0 and no STOCK_SHORT_OPENED/proceeds log is produced. Keep amount=null so realized totals remain unchanged.

### 2026-06-20 — Stored mixed RTL/LTR feed descriptions need isolates
- OPT: d583a7e
- A single stored string that interleaves Hebrew with numbers, @, or currency may reorder segments in an RTL Text. Wrap each numeric/Latin run with FSI (`\u2068`) and PDI (`\u2069`); a Compose layout-direction wrapper cannot repair the stored string itself.

Assignment/expiry feed records: resolve a null/0/STALE positionId by TICKER before falling back to the ticker page (GL6, hash 4c9ee9a). GL4 over-routed because it treated positionId !in existingPositionIds as "gone" — but a re-imported assignment record (e.g. ASTX) keeps a stale/null positionId while a live position for the ticker STILL exists. Order: (1) valid stored id (>0 && in existingPositionIds) → its position page; (2) null/stale id on a LIFECYCLE event → positionIdByTicker[ticker.uppercase()] (VM map: getAllPositions filter status!=DRAFT, groupBy ticker, max id) → open that position; (3) ticker has no position → onNavigateToTickerDetail. The outer onClick branch must gate on eventType (NOT positionId!=null) or a null-id assignment never enters resolution (silent dead-end). Drafts/targets stay edit-nav, never ticker-resolved. MULL (valid id) keeps working; ASTX (stale/null id) now opens its real position page. Log tag FEED_CLICK "ASTX-case ... resolved=..".

Monthly-target card stock-realized subline (GL7, hash ab3e00e): the "יעד חודשי" card reflects the CURRENT month (summary.totalRealizedProfitThisMonth uses ReportGenerator YearMonth.now(), systemDefault). To add a "ממומש מניות: +$X" subline that is CONSISTENT with the adjacent options figure, compute the month key with the SAME java.time.YearMonth.now().toString() and read DashboardViewModel.stockRealized (StockRealizedData) via .totalForMonth(monthKey) — NOT a different zone. Note: StockRealizedData.byMonth keys come from captureStockRealized using IBKR tradeDate (ET); YearMonth.now() is systemDefault (Thailand) — they agree mid-month, can differ by one month for ~1 day at a month boundary (pre-existing nuance, same as GE/GF1). Matching the options figures YearMonth.now() was chosen so the two sit-side-by-side figures always show the same month label. combinedTotalRealized (the options "ממומש החודש") is OPTIONS-only (closedThisMonth positions) — it does NOT include stock realized, so the subline is purely additive. Render only when abs>=0.005; pnlColor; number in LtrText for RTL safety.

### 2026-06-21 — CC reminder must not infer current holdings from position history
- OPT: f45e1f7
- PositionEntity.sharesHeld survives after a CC closes/expires, and assignment history is historical rather than proof of a current stock holding. For CC reminders, accept only live OPEN rows (not assigned and not past expiry@16:00 ET), explicit manual overrides, or a stock snapshot that does not predate the latest CC close; log the decision with CC_REMINDER_FILTER.

Reusing dashboard stock-realized in OTHER screens (GL8, hash 48ddf3b): to show per-month stock-sale realized in a screen that uses a DIFFERENT VM (e.g. CalendarScreen → CalendarViewModel), inject DashboardViewModel = hiltViewModel() as a SECOND defaulted param and read its stockRealized (StockRealizedData), then .totalForMonth("YYYY-MM"). Do NOT recompute or add the source to the other VM. DashboardViewModel.init only schedules idempotent unique/KEEP WorkManager jobs + logs, so a second nav-scoped instance is safe, and only the light stockRealized prefs-flow is actually collected (the heavy flows stay cold). Month key = the screen's displayed month (currentMonth.toString() for the calendar; YearMonth.now() for the dashboard card) so the stock figure follows the same month as the adjacent options figure. CalendarViewModel.monthlyRealized / allTimeRealized are OPTIONS-only (closed positions, ibkr ?: ProfitCalculator) — stock is additive, never double-counted. Combined "total" lines are gated on the stock value being non-zero (else they'd just repeat the options figure).

### 2026-06-21 — Keep reports stock realized additive
- OPT: f561eeb
- MonthlyReport/OverallReport realized fields remain options-only. For Reports, aggregate the persisted stockRealizedByTicker JSON across tickers by YearMonth in the reports view model, filter it to the selected month/year/all-years, and add it only at presentation time; do not fold stock P&L into ReportGenerator, options target progress, or realized math.

Calendar layout stability (GL9, hash d9c94fd): the calendar JUMPED on month nav from THREE variable-height sources, all in CalendarScreen.kt. (1) CalendarGrid rows = (totalCells+6)/7 = 5 OR 6 → force val rows = 6 always. (2) the out-of-range trailing cell was Spacer(Modifier.weight(1f)) which has ZERO height, so a fully-empty 6th row added nothing — must be Box(Modifier.weight(1f).aspectRatio(0.85f)) (same as a real day cell) to reserve a full row. (3) the per-week "שבוע: $X" total row and the GL8 stock-realized/combined header lines were conditional if-blocks → reserve their height by ALWAYS rendering them and toggling Modifier.alpha(if (cond) 1f else 0f) (no hardcoded dp, font-scale-robust). Header title-row jump: a go-to-today TextButton placed BELOW the month name grows the center Column past the ~48dp IconButton row only when shown → put the chip INLINE in a Row beside the name so the row height is constant. RTL note: in a Row, the 2nd child renders to the visual LEFT of the 1st, so Row { monthName; todayChip } puts the chip on the name's left. Left the progress bar (monthlyTarget>0) conditional — targets are consistent across the recently-navigated months.

### 2026-06-21 — PUT risk and intel must share one volatility-buffer assessment
- OPT: 24c50b6
- Never infer "far" from raw assignment probability alone: a short DTE can drive probability below 10% while the strike remains only ~4% OTM. Compute bufferPct=(price-strike)/price*100 and expectedMovePct=effectiveIV*sqrt(max(DTE,1)/365)*100; VERY_LOW requires at least 8% buffer and 1.5 expected moves after probability thresholds. For short PUTs, buffer<8%, MEDIUM+, or ITM must also cap StrategicRiskAnalyzer below the green threshold so high-IV premium bonuses cannot contradict the risk card. Keep this heuristic display-only; do not route it into ProfitCalculator/P&L.

### 2026-06-21 — Reports must use persisted stock month keys verbatim
- OPT: 65014e2
- stockRealizedByTicker month keys are stored as "YYYY-MM" strings. For Reports, consume the proven DashboardViewModel.stockRealized flow (as Calendar does), resolve a selected month with YearMonth.toString(), and resolve a selected year by the "<year>-" prefix. Keep the reports VM's read-only flow eager/period-resolved, and use REPORTS_STOCK to verify period/options/stock/combined without logging raw preferences.

Calendar summary-card height STILL varied after GL9's alpha fix (GL10, hash 9da346f): alpha keeps a row in layout but does NOT stop its TEXT from wrapping — a large "סה"כ החודש (כולל מניות): +$38,598.00" wrapped to 2 lines on stock months while the invisible "$0.00" placeholder stayed 1 line, so the card grew. Always add maxLines=1, softWrap=false to alpha-reserved lines whose value length varies, or the reserved height is not actually constant. Month-title reflow (GL10 TASK B): a variable-length month name in a Row reflows the surrounding arrows/chip. Pin them by putting the name in a FIXED-WIDTH centered Box (Modifier.width(140.dp) fits the longest Hebrew month+year at titleLarge, maxLines=1) and RESERVING the "היום" chip slot always (enabled=!isCurrent + alpha(if isCurrent 0f else 1f), NOT an if-block) so the center group is constant width; SpaceBetween then centers that constant-width group between the fixed arrows → nothing around the name moves. alpha reserves WIDTH the same way it reserves height (layout still runs; only drawing is skipped).

### 2026-06-29 Covered Put accounting pitfalls
- **Short-share NETTING on assignment.** A Covered Put put assignment BUYS shares at the strike that REDUCE the short (buy-to-cover). It must NEVER open a new long that stays open. `CoveredPutCalculator.assign` clamps covered shares to the short (`buyToCoverShares.min(shortShares)`) so an oversized assignment can't flip the position long. Short stock lives in the IBKR snapshot JSON (not the positions table) — the option entity only models the economics.
- **Premium double-counting.** On a CSP assignment the premium FOLDS into the acquired long shares' cost basis → option realizes $0 (existing behavior, unchanged). On a COVERED_PUT assignment it does NOT fold — the buy-to-cover is at the raw strike and the option premium is realized as income. ProfitCalculator.realizedPnL handles COVERED_PUT in the ASSIGNED branch (realize totalPremium) and EXCLUDES it from `isAssignedCspNoSale` zero-out. Do NOT also add the short-stock realized gain on the option side — that gain is tracked separately via the snapshot/StockRealized, so adding it here would double-count.
- **Partial assignment.** Only the assigned slice realizes: shortRealized = (entry-strike)*coveredByThisSlice, premiumRealized = perContractPremium*assignedContracts. Remaining contracts stay OPEN, remaining short = short - coveredByThisSlice. 5 of 13 MULL puts → 500 covered, 850 short remain, 8 contracts open.
- **Coverage is directional and must not be silently relabeled.** Two ways to become uncovered: (a) puts bigger than the short at open (oversized → `uncoveredPutShares > 0`, warn, don't label "fully covered"); (b) the user independently buys to cover the short before expiration, shrinking it below the put-covered shares (`recheckCoverageAfterShortReduction`). Covering 1300 of 1350 MULL short → 50 short vs 1300 put shares → 1250 now uncovered.
- **Split-adjusted contracts.** A Covered Put opened AFTER a forward split uses ordinary 100-share contracts — only the SHORT stock is split-adjusted (54@714.78 -25:1-> 1350@28.5912, economic value 38598.12 invariant). Do NOT assume every option after a split is standard: a PRE-split option adjusts strike/ratio (or deliverable/multiplier for odd splits) — `applyForwardSplitToOption` handles whole-number forward splits (strike/ratio, count*ratio, multiplier unchanged).
- **Prices keep 4 decimals; only money totals round to cents.** `effectiveCoverPrice`/`upsideBreakEven` are per-share PRICES (28.5912+1.40 = 29.9912) and must NOT be cent-rounded — early version rounded upsideBreakEven to 29.99 and the test caught it. Only money() (premium, P/L totals) rounds to 2dp HALF_UP.

### 2026-09-06 S1-final — phone install-loop lessons (Claude Code; OPT 7225b7af16c183de00a9f064ead03a01ad6af1d3)
- **Debug-keystore continuity = ONE file.** The build has no custom signingConfig, so `/root/.android/debug.keystore` is the entire debug signing path. The only identity that can update the installed app is the computer's ORIGINAL keystore (SHA-1 `5D:3D:85:5C:6C:6C:39:7F:81:7D:F2:BD:0C:62:F1:6F:94:0B:15:51`, created 2026-02-22); it now lives on the phone (the 2026-07-22 phone-generated one is retired as `debug.keystore.phone-generated.bak` — never restore it). Before EVERY `adb install -r`: `keytool` on the keystore + `apksigner --print-certs` on the new APK + on the freshly PULLED installed base.apk — all three fingerprints must be identical. Never "fix" a mismatch by uninstalling (wipes the Room DB / DataStore).
- **Gradle `UP-TO-DATE` on `:app:testDebugUnitTest` means the tests did NOT run.** With unchanged inputs Gradle re-uses the old result; for real evidence run `:app:cleanTestDebugUnitTest :app:testDebugUnitTest` and read `tests=` / `failures=` / `errors=` from `app/build/test-results/testDebugUnitTest/*.xml`. Same logic for the compile gate: `UP-TO-DATE` is only a valid pass because the inputs are byte-identical to the last real compile.
- **`adb shell date '+%m-%d %H:%M:%S.000'` loses its quotes.** `adb shell` re-splits the argument on the device ("date: Max 1 argument"), the `logcat -T` marker comes back EMPTY and the "bounded" dump silently holds ~3 lines. Wrap the whole remote command in double quotes: `adb shell "date '+%m-%d %H:%M:%S.000'"`. Fallback that always works: `adb logcat -d --pid=$(adb shell pidof -s com.dima.optionstracker)`.
- **"AndroidRuntime" in a full logcat dump is not necessarily a crash.** The `monkey` launcher itself logs `AndroidRuntime: >>>>>> START com.android.internal.os.RuntimeInit uid 2000 … VM exiting with result code 0`. Grep for `FATAL EXCEPTION` and restrict to the app PID before calling anything a crash.
- **Dashboard load emits ~100k logcat lines** (`PNL_TRACE` ≈96.8k + `PnLDebug` + `PNL_DBG` within ~10 s on this data set). It floods the ring buffer (real errors get harder to find) and prints per-position trade details. Diagnostic-only; the gating/removal TODO is in roadmap.md.
- **Another app taking the foreground is not an app failure.** Samsung `Pageboost: moveTaskToFront` lines mark a Recents-style switch by the person holding the phone. Verify OUR activity with `Displayed …MainActivity` + `scheduleTopResumedActivityChanged onTop=true` + a stable PID, not with `topResumedActivity` sampled at a random later instant.
- **`agent-memory-finalize` needs a CWD whose git toplevel basename is `options-profit-tracker`.** The script derives the agent-memory sub-directory from `basename $(git rev-parse --show-toplevel)`; run from the OPT clone (`/root/work/OptionsProfitTracker`) it looks for `agent-memory/OptionsProfitTracker` and exits 66. Working invocation (S1-final): `mkdir -p <scratch>/options-profit-tracker && git -C <scratch>/options-profit-tracker init -q && (cd <scratch>/options-profit-tracker && /root/work/bin/agent-memory-finalize "<msg>")` — the throwaway repo only supplies the name; staging (`options-profit-tracker/` only), the `--only` commit, and the push still happen inside the finalizer under its lock.

### 2026-09-07 S2 lessons (Claude Code; OPT f327a7e, PR #19)
- **"One-time" startup passes that are not flagged run on EVERY cold start.** The FT2 feed reconciliation in OptionsTrackerApp had no done-flag, so it rewrote every close row's timestamp to 16:00 ET on each launch — that alone produced the owner's "15.08 03:00" feed rows (16:00 ET = 03:00 next day in Thailand). Any startup "migration" must either carry a flag or be idempotent AND never clobber a real value.
- **Never write a stale entity copy.** Both price-sync loops did `updatePosition(dbPos.copy(...))` with `dbPos` read at the start of the sync; a manual close in between was silently reverted (row resurrected OPEN). Re-read by id right before writing and skip if the status changed.
- **A heuristic that marks "closed at 0 on/after expiry" as ASSIGNED matches every auto-expired row.** ImportViewModel's scan skipped EXPIRED/EXPIRED; FlexSyncWorker's copy did not → every expired short option became "הוקצה $0" on the next background sync. Expiry is not assignment evidence; explicit priced BTC/ROLLED rows are terminal; OptionEAE matches must include the expiry.
- **`updatedAt` is not an event time.** The CC-reminder staleness rule compared the snapshot with a closed CC's `updatedAt`, which every auto-expire, buy-to-close, re-import and re-scan bumps — hiding genuinely held tickers. Compare against the actual assignment settle (16:00 ET of the assignment date), the only CC outcome that removes shares.
- **IBKR `ibCommission` is SIGNED (negative = charge, positive = rebate).** Normalize by negation into the app's +expense convention; `abs()` silently turns rebates into charges.
- **Manual rows were invisible to the import by design** (`isDuplicate` skip + MANUAL refusal in `updateDuplicatePremium`). Reconciliation must be an explicit unique-match pass (IbkrReconciler) that keeps `syncSource=MANUAL` so a resync never deletes the owner's row.
- **Codex review can be unavailable for account reasons** ("usage limits for code reviews") — the Codex Gate then stays red as "not reviewed"; that is not a finding and must not be worked around by the agent (owner decides: credits or `codex-p1-acknowledged`).
- **This repo's protected-path label is `needs-owner`, not `needs-dima`** (merge-bot.yml LABEL_ESCALATE); `no-automerge` is the permanent human opt-out.
- **Wireless ADB can drop mid-task and the connect port changes**; `/proc/net/tcp` is unreadable in PRoot and a localhost connect scan (1024–65535) found no adbd port — when that happens the owner must re-enable Wireless debugging and provide the new IP:PORT (and pairing code if pairing was lost). Do not guess ports.
- **Subagents can die on the account's session rate limit** (all four investigators terminated with HTTP 429 "session limit"); plan for doing the investigation inline.

### 2026-09-07 S2 device-QA lessons (Claude Code; OPT 1ab4c82, PR #19)
- **One stored row can be claimed by SEVERAL broker cycles.** Matching each cycle independently and writing immediately lets the LAST cycle overwrite the previous one's realized P&L (BKSY: a +171.95 buy-to-close became an ASSIGNED $0). Resolve ALL claims first, give the row to the cycle whose dates agree, and insert the losers as their own rows — otherwise every re-import silently rewrites history.
- **`findDuplicate`-style helpers with `LIMIT 1` and no quantity are unsafe once a contract has two rows.** They return an arbitrary row and write the wrong cycle's values onto it, forever (PLUG/QQQ premium churned on every single import).
- **Never infer a commission sign convention from the majority of a payload.** IBKR's `ibCommission` is per-fill: negative = charge, positive = maker rebate, and BOTH appear in one export (81 of 1399 fills were credits). Verify against `fifoPnlRealized`: gross − Σ(−ibCommission) must equal IBKR's realized figure. `abs()` is always wrong; a per-payload "detected sign" is also wrong.
- **A price snapshot is not "today" when the market is closed.** Anything that renders a daily move must be gated on a trading day or it presents the last session as today's.
- **The dashboard log storm was real and is measurable**: 63k `PNL_TRACE` + 3k `PnLDebug` + 2.3k `PNL_DBG` on one load, 0 after gating. Measure the old build first so the "fixed" claim has a baseline.
- **Driving the app over ADB works well for QA**: `uiautomator dump` + regex tap (see the S2 scratch helper) reaches Settings → ייבוא מלא → סנכרן מ-IBKR → ייבא N פעולות without touching any destructive button; `adb shell am start -n com.termux/.app.TermuxActivity` hands the screen back afterwards.
- **IBKR Flex rate-limits repeat pulls** ("Too many requests have been made from this token") — wait ~90 s and retry rather than re-driving the whole flow.

### 2026-09-07 S2 review-round lessons (Claude Code; OPT 2ee5d84, PR #19)
- **A timestamp is only evidence of what actually writes it.** The CC-reminder staleness rule leaned on the snapshot's `updatedAt`, which price-only syncs bump — so it could not distinguish a held position from one that was assigned away. When you need "is this fact still true", stamp the FACT (`sharesUpdatedAt` beside `shares`), never a shared record-level timestamp.
- **When you fix a bug pattern, grep for the pattern.** The stale-copy resurrection was fixed in the worker's price loop and left untouched in the same file's partial-close block 65 lines below. Same for the ORDER/EXECUTION filter: added to the import path, missing from the worker's own `<Trade>` scrape.
- **A "read-modify-write one JSON blob" preference store is O(n²) and loses concurrent writes.** One key per id gives O(1) reads and collision-free writes for free.
- **A side table keyed by row id must record WHICH row it was learned for.** Room ids are not reused by AUTOINCREMENT, but a backup restore re-inserts rows with their original ids — without a contract check a stale record then freezes a wrong execution time and suppresses assignment detection on an unrelated position.
- **Only claim what the data says.** A worker alert line "דוח בעוד 5 ימים" is not "tomorrow"; a bare ticker regex matches ordinary English words (KEY, ALL, IT); and a price snapshot before the 04:00 ET pre-market open is still the PREVIOUS session — each one produced a confidently wrong sentence in the daily brief.
- **In a Compose Row, an unweighted wrapping label can starve its sibling to zero width** — the LTR detail carrying the ticker simply disappears at large font scales.

### 2026-09-07 S2.1 gotchas
- **Logcat is not private.** The import path was printing the raw Flex XML, the IBKR account number and the WHOLE <AccountInformation> element (legal name, home address, email, trading permissions) on every sync, plus the AlphaVantage key inside its URL. Anything with READ_LOGS, any adb logcat and any bug report could read it. Before logging a broker payload, log its SHAPE (length, offsets, presence) — never its content. FlexLogRedaction exists for the rest.
- **"unchanged" is not "correct".** The reconciler counters (updated/inserted/unchanged) describe what was WRITTEN. A row can be left unchanged and still disagree with the broker. That is why ReconciliationAudit compares against the value the app will DISPLAY (ibkrRealizedPnl ?: local) after the write, not against what was stored.
- **Grep for the precedence, not for the function.** Every bucket-(B) violation was a call to ProfitCalculator.realizedPnL(row) on a raw PositionEntity. The surfaces that were correct all went through PositionSummary, whose single constructor already applies `ibkrRealizedPnl ?:`. If a new screen touches a PositionEntity directly, it is a suspect by default.
- **All-or-nothing precedence silently drops money.** The spread-pair row used `if (either leg has ibkr) (a ?: 0.0) + (b ?: 0.0)`, so a spread with only one leg reconciled dropped the other legs entire P&L. Precedence must always be applied PER VALUE.
- **A live mark-to-market must never be titled as a result.** The Covered Put detail card said "רווח/הפסד" once the position closed while still computing from the current price. If isClosed, source the number authoritatively or do not show the card.
- **Equal quantities that SUM to the cycle mean a split, not a tie.** The three "ambiguous" contracts were one broker round trip the owner entered as several partial-close rows. Picking a winner would rewrite its numContracts to the whole cycle and stamp the whole realized P&L on it while the siblings kept theirs. Check `candidates.sumOf { numContracts } == cycle.contracts` before ever reaching for a tie-break rule.
- **observed() means a weekend can never be named as a holiday.** Fixed-date NYSE holidays shift Sat→Fri and Sun→Mon, so on Sunday 25-Dec the market-closed reason is the WEEKEND (that year the holiday is Monday the 26th). closedReason() checks isWeekend first, exactly as isNonTradingDay does.
- **A bare \bTICKER\b match is not evidence.** analyzedTickers is built that way, so "the KEY takeaway", "ALL of them" and "IT spending" became stated reasons for price moves — and passing it as one arm of an || defeated the cashtag guard entirely. A reason needs an explicit $/@ cashtag or a real company-name hit.
- **"Today" has a timezone.** The brief filtered social posts with LocalDate.now() in the DEVICE zone (Thailand, UTC+7) while every other value on the card was America/New_York, so for ~11 hours a day it mixed a Bangkok-today list into a New-York-today briefing.
- **The NYSE closes at 13:00 ET on three days a year** (day after Thanksgiving, Christmas Eve, July 3 when each is a plain weekday). A hard-coded 16:00 boundary claims regular trading for three hours after the bell. MarketCalendar.regularCloseOn(d) is the only correct source.
- **Do not claim an event lifecycle the data cannot support.** The app stores only an earnings DATE (AlertWorker caches {checked, next} and throws away Finnhub hour/epsActual), so "פורסם היום" and "צפוי בהמשך היום" are both unprovable. Expiry and price moves DO have a knowable lifecycle — they resolve at the regular close — so only those change tense.

### 2026-09-07 S2.1 (review round) gotchas
- **A partial-close slice must take only ITS OWN fills.** Filtering the Flex payload by contract alone means every earlier closing fill still inside the window is summed into each new slice, so the second partial close re-adds the first one's realized P&L. Consume fills newest-first for exactly the quantity the slice covers, and prorate one that straddles the boundary.
- **When you SPLIT a fill, split its commission too.** A zero-crossing fill belongs to two cycles; copying the whole commission into both makes realizedPnL subtract it twice. Prorate by quantity and give the rounding remainder to the half that becomes a realized number.
- **A write-only persisted value is a bug waiting for a sign change.** The tax loss carry-forward was only ever written on a loss and never cleared, so a year that later turned profitable kept deducting a stale loss forever. If you persist a derived number, write it on EVERY branch, including the zero case.
- **Never put a realized P&L on a row that stays OPEN.** applyClosed's fall-through kept the status OPEN but still stamped the cycle's realized figure and close commission. Nothing clears that field, so it silently overrode the owner's later manual close and made the ticker analysis count an open row as a finished trade.
- **A fallback matcher must never touch a live position.** Re-homing a losing cycle onto "any free row of the same contract and quantity" could pick a still-OPEN row and close it. A cycle with no closed row of its own belongs in an orphan insert.
- **Splitting a row invalidates its broker figure.** ibkrRealizedPnl describes the whole cycle, so copying it onto both halves of a partial close double-counts it in every aggregate that prefers it. Clear it and let the next sync re-reconcile. Likewise, if the owner explicitly edits a reconciled close, drop the broker value — otherwise the screen accepts input and changes nothing.
- **An audit that compares a value against itself proves nothing.** The first version compared the object applyClosed had just built against the cycle it was built from. Audit the PERSISTED row, and make the verdict account for what was REFUSED — a run that skipped cycles has not verified them, so it must not call itself CLEAN.
- **"Nothing happened" is a claim and needs evidence.** An empty movers list means either nothing moved OR no price could be computed for any ticker. Check that at least one real datum exists before asserting the negative.
- **A keyless `remember { now() }` freezes the clock for the life of the composition** — in a LazyColumn it also re-runs only when the item scrolls out and back, so the value depends on scroll history. Use produceState with a delay loop, and give a Flow that reports "now" its own ticker.
- **Removing a truncation is only half the job.** Dropping the "(+N)" suffix while a maxLines clamp remains just replaces a counted truncation with an uncounted ellipsis. And an unbounded wrapping list needs non-breaking spaces inside each item, or a ticker ends up on a different line from its own number.
- **New Year's Day is the exception to the NYSE observed shift.** Sat→Fri does not apply: the exchange traded Fri 31 Dec 2021 and 2010. A blanket shift also puts a PREVIOUS-year date into this year's holiday map.
- **A masking regex is code, so test its edges.** The first FlexLogRedaction missed the LAST attribute of an element (the lookahead demanded that something follow), stopped at a comma inside an address, and overflowed the stack at ~15 KB from a nested lazy quantifier. Explicit quoted / bare alternatives are linear and cover the real shapes.
- **An exception message can carry a credential.** On Android an HttpURLConnection failure uses the full request URL as its message, so the Flex token reached logcat and the settings screen through FlexResult.error. Redact where the exception is caught, not at each of the places that print it.

### 2026-09-09 (S2.2) — a partial close leaves TWO rows; the feed event belongs to the CLOSED one
When part of a position is closed, the app inserts a new CLOSED slice and keeps the ORIGINAL row OPEN
with the remainder. Anything that writes a feed event for that close must target the SLICE. Attaching
it to the original row looks harmless at write time — the amount is right — but the cold-start
FEED_FIX pass in `OptionsTrackerApp` recomputes every close event from its linked position, and an
OPEN position has realized 0 and no close date, so the row silently becomes **$0.00 at 16:00 ET of the
EXPIRATION**. The description is not recomputed, which is the tell: a row showing money in its text
and $0.00 as its amount is a close event stranded on an open row. Corollaries:
- `findLatestByPositionId(pos.id)` + update-over-insert is WRONG for a partial close: the original
  row's latest event is its own (still valid) history, and mutating it both mislabels the partial as a
  full close and destroys that history. Insert against the new slice instead.
- The repair pass must never recompute a close event whose position is OPEN. Re-home it onto the
  closed sibling slice, or leave it alone — recomputing can only ever produce a wrong number.

### 2026-09-09 (S2.2) — the stock snapshot could only ever GROW
Both merge sites clamped share counts with `if (flip || abs(new) >= abs(existing))`, so selling part
of a holding was invisible forever: the device held 1,800 SPCH shares while IBKR reported 800, and the
CC reminder announced 1,000 uncovered shares that no longer existed. The clamp was compensating for a
parser bug, not a broker one — `parseStockPositions` kept only the FIRST `<OpenPosition>` row per
ticker+account, so a multi-lot holding was under-counted. Fix the parser (`levelOfDetail`: SUMMARY
rows win over LOT rows, otherwise sum the lots) and the clamp can go, except for a genuinely ambiguous
unlabelled multi-row payload. A third site wrote the broker number unconditionally, so which rule
applied depended on whether the ticker happened to have an open option with a quoted underlying —
when a rule exists in more than one place, check every copy.

### 2026-09-09 (S2.2) — a broker "open" quantity is not always the whole truth
If the owner records a close the Flex statement does not (yet) contain, `buildNetPositionCycles`
produces a plain OPEN cycle for the FULL original quantity, and taking it literally rewrites the
remainder back to the full amount — leaving the app holding the closed slice AND the full open row
(28 contracts where 18 existed) and charging the opening commission on both. `applyOpen` must subtract
closes the app recorded out of the same opening (`openDate >= cycle.openDate`, not already claimed by
a closed cycle) and prorate the opening commission to the contracts the row keeps. When the deduction
would leave nothing, the two sides disagree about something else — leave the row alone.
And report the disagreement: on this device it meant IBKR still considered 18 calls short against 800
shares, which is a risk fact the owner needs, not a number to quietly overwrite.

### 2026-09-09 (S2.2) — "no explanation available" is not an explanation
The market-brief card exists to say WHY something moved; a price-only line duplicates the raw movers
card below it. Per the owner's ruling, a mover with no source-backed reason is dropped from the card
entirely rather than listed with an apology. Rules that keep it honest: only a headline published
TODAY in **New York** counts (a 21:00 ET item is still yesterday's, and the device timezone is +7);
earnings are described as *scheduled* because the app stores only the date, never the release or the
result; litigation-advertising headlines are filtered out (they are published about anything that
moves); and there is deliberately no sector/macro branch, because the app has no factual sector
attribution and such a line could only be invented. Watch the log volume: the brief rebuilds on every
source-flow emission and once a minute, so a per-mover diagnostic must be gated on the decision
CHANGING — an unconditional one produced 288 lines in half an hour.

## S2.3 addendum — five that cost real money or real trust

### A withdrawal is a CATEGORY, never a negative number
IBKR's `CashTransaction/@type` enum has ELEVEN members and exactly one is a transfer of your own cash:
"Deposits & Withdrawals" (also shipped "Deposits/Withdrawals"). Six of the other ten are routinely
negative — Broker Interest Paid, Withholding Tax, Other Fees, Advisor Fees, Bond Interest Paid, a
negative Commission Adjustment. Sum the negatives and you report the owner's margin interest and tax
withholding as money they withdrew. Consult the sign only AFTER the category; IBKR documents it
("withdrawals are shown as negative numbers"). And IBKR does NOT publish the Statement-of-Funds
`activityCode` table anywhere reachable, so `WITH` meaning "withdrawal" is a guess, not a fact.

### Yahoo's `expirationDates` are UTC-midnight epochs
`Instant.ofEpochSecond(e).atZone(America/New_York).toLocalDate()` lands at 20:00 the PREVIOUS day, so
every expiry comes out a day early — a Thursday date for a Friday contract, carried into a saved
position's expiration, its DTE, its auto-expire date and its calendar bucket. Use `ZoneOffset.UTC`,
which is what `IvService.fetchCcQuote` already did. Two code paths reading one field two ways means
one of them is wrong.

### `hiltViewModel()` inside a `composable {}` gives THAT destination its own ViewModel
Not the activity's, not the dashboard's. Any TTL stamp, day stamp or in-flight guard held in ViewModel
state is destroyed the moment the user navigates back, so "safe to call on every entry" is false and
each re-entry runs the whole fetch again. The dashboard's own gates only survive because the dashboard
is the start destination and is never popped. Put cross-screen network gates at process scope.

### A StateFlow that is BOTH an input and a rebuild trigger cascades
`industriesByTicker` fed the brief and also re-triggered the brief. Each bounded batch of 8 emitted →
rebuild → request the next 8. "Bounded per refresh, filling across the day" became one burst on a
shared API key. If a flow you write from a fetch also drives the rebuild that starts that fetch, you
need a time-based claim, not just a per-item claim.

### Level-of-detail and section filters must be scoped to what they are about
A DETAIL/SUMMARY rule applied over a list that mixes Flex sections AND transaction types let a DETAIL
*dividend* row suppress a SUMMARY *withdrawal* — the card showed $0 while $5,000 had left the account.
Filter to the rows the rule is about FIRST, then apply it within one section.

### A `lastPrice` from a book with bid 0.00 AND ask 0.00 is not a price
It is the last time anyone traded that contract, which may have been weeks ago at a completely
different spot. The owner's "פרמיה משוערת לחוזה $1,642.00" was `SOXL 129C 2026-10-09` last = 16.42,
from a contract with **zero open interest** and no two-sided market at all. Replaying the selector
against real chains (Yahoo needs cookie + `getcrumb`; a bare curl returns 401 "Invalid Crumb") is what
proved it — SOXL, NOK and PLUG all behaved the same way. Select on the BID, and refuse a crossed book
(`ask < bid`). Before blaming a units bug, check the multiplier: this one was applied exactly once and
had never been wrong.

### A once-per-calendar-day cache is not a freshness contract for a market price
A premium captured at 09:31 sat on the card until tomorrow while the stock, the bid and IV all moved
underneath it — and it was rendered under the same label as a live quote, so nothing on screen said it
was six hours old. Two separate things are needed: a TTL short enough that the number means something
(10 minutes), gated on the market that produces it actually being open (US equity options trade in the
REGULAR session only, so refetching in pre-market can only return the same nothing) — AND a
**provenance** value the renderer must consult, so a last-known bid can never be presented as a current
executable one. When neither is available, print no number: a missing premium is honest, a precise
wrong one is not.

### `hasRegularSessionPrices` was gating away three quarters of the trading day
Pre-market and after-hours have real, current prices — the app was already fetching them
(`includePrePost`) and then refusing to describe them, while asserting the opposite in Hebrew
("המחירים המוצגים הם מנעילת המסחר הקודמת"). Split the question in two: **is there a current-session
price at all** (`hasCurrentSessionPrices`: yes for PRE_MARKET / REGULAR / AFTER_HOURS /
CLOSED_FOR_THE_DAY) versus **are prices still moving** (`pricesAreStillMoving`: the first three). Only
OVERNIGHT and NON_TRADING_DAY have nothing true to say. Use an exhaustive `when` over the enum, never
an `else`, so a new session constant cannot silently inherit the wrong branch.

### A time-keyed claim gate hands the win to whichever caller fires FIRST, not the best one
Four call sites refresh the dashboard's prices within ~100 ms of every launch (`init`,
`refreshOnResume`, `LaunchedEffect(Unit)`, the `ON_RESUME` observer) — 28 keyless Yahoo requests for a
7-ticker portfolio. The obvious `compareAndSet` burst gate is WRONG here: `init` fires first and is a
strict SUBSET of `triggerPriceRefresh` — it reads only the snapshot's own keys (missing open-position
tickers) and never writes `currentStockPrice` back — so gating hands the round to the weakest caller
and silently stops pricing pure-CSP/CC underlyings. When callers are not interchangeable, de-duplicate
at the FETCH layer (a short-TTL memo keyed on the request), not at the call sites.

### A `?:` fallback can silently restore the exact bug the function was written to remove
`dayBaseline` was added because after the bell `regularMarketPrice` is TODAY's close, so dividing by
it reports the post-market tick as the day's move. The first version ended
`if (afterTodaysClose) (previousClose ?: regularPrice) else …` — and that `?: regularPrice` hands
back today's close whenever `previousClose` is missing. A test had pinned the wrong value as
intended behaviour. The same shape appeared one layer up as `q["dayPrevious"] ?: q["previous"]`.
When a function exists to REJECT a particular value, no fallback may reach that value: return null
and let the caller drop the row. "No number" is a supportable claim; a plausible wrong one is not.

### Scoping a destructive migration to a MONTH is not the same as scoping it to the PAYLOAD
`BrokerCashFlowStore` had to replace old-key rows when the id shape changed. Wiping the file was
obviously wrong (a windowed daily sync would erase two years). The second attempt — delete old-shape
rows in the months the payload COVERS — is still wrong, and worse because it looks careful: a
seven-day window run on the 25th "covers" September, so it also deletes the withdrawal on the 3rd
that the payload cannot restore, in the month the card is currently printing, cumulatively, from a
background sync. Two independent reviewers found it. Delete only what the payload actually
RE-SUPPLIES — match on a value both key shapes compute identically, as a multiset.

### Two preference chains over the same fields WILL disagree
The withdrawal month resolved `dateTime → date → reportDate → settleDate` while the identity day
resolved `dateTime → date → settleDate → reportDate`. A row carrying only `reportDate` (September)
and `settleDate` (October) therefore got monthKey `2026-09` and dayKey `2026-10-02`: an id naming a
day outside its own month, and a second key for a movement the other Flex section files under its
transaction date. Reordering one chain to "fix" a precedence question created the fork. Resolve the
FIELD once, derive every key from that one value.

### A short option is SOLD when it is OPENED
`closeDate` is the day the owner bought it back. Ranking or captioning a premium by it puts a date
the owner did not sell on under a label that says "the premium you sold", and lets a premium sold in
August but closed yesterday outrank one sold last week. Caught by cross-checking a screenshot
against the device's own database — the AMOUNTS were all correct, which is exactly why the dates
were not questioned. When a card prints a number and a date together, verify both against source
data; a right number lends unearned credibility to the date beside it.

### Provenance computed at build time goes stale on the screen
The CC card's "is this quote live" answer was frozen into an immutable summary that rebuilds only
when its DATA changes. A dashboard left open across 16:00 ET therefore kept claiming `ביד נוכחי`
hours after the option book shut — the one thing the contract forbade. The pure function was right
and the WIRING was wrong, which is why the unit tests all passed. Anything whose truth depends on
the current time must be re-derived at render against a clock that advances, not carried as a
precomputed field.

### Bound a review subagent's prompt to a file list and a call budget
Two review agents given a broad prompt (seven areas plus cross-cutting plus tests) ran for over an
hour and delivered nothing; the same review, scoped to seven named files with "finish within ~25
tool calls and list what you did NOT reach", completed in three minutes and found a blocker. An
explicit NOT REVIEWED section is worth more than an exhaustive report that never arrives.

### 2026-09-10 S2.3 physical-QA addendum (OPT 5d4eca6)

- **Yahoo's keyless options endpoint now REFUSES.** `v7/finance/options/<ticker>` answers
  `401 {"finance":{"result":null,"error":{"code":"Unauthorized","description":"Invalid Crumb"}}}` with no
  cookie+crumb. It also answers **200 with that same body**, so a status-code check alone is not enough —
  `YahooCrumb.looksLikeCrumbRefusal` inspects the body too. The handshake is
  `GET https://fc.yahoo.com/` (take `Set-Cookie`) → `GET https://query2.finance.yahoo.com/v1/test/getcrumb`
  with that cookie → append `?crumb=<token>` and send the `Cookie:` header. It is the SAME keyless
  endpoint — no account, no API key, nothing stored — so it is not a new provider.
  **Rate-limit the re-mint.** A dead endpoint returns 401 for EVERY ticker in a scan; without
  `MIN_REFRESH_INTERVAL_MS` one refusal per ticker becomes one handshake per ticker.
- **The v7 QUOTE endpoint 401s too** (`YAHOO_PRICE: Quote HTTP 401 for RKLX, falling back to chart`). The
  chart fallback already existed and carries the load; do not "fix" the quote path by adding a provider.
- **One endpoint failure looked like five different product bugs.** The same 401 emptied the put ranking
  AND made `IvService.fetchCcQuote` report `אין כרגע ציטוט אמין לחוזה`. Before concluding "the book is
  illiquid" or "there are no opportunities", check whether the app got a chain at all.
- **`finnhubIndustry` is EMPTY for leveraged single-stock ETFs.** Every one of this owner's holdings
  (ELIL, MULL, SOXL, CWVX, NEBX, SNXX, WDCX, SPCH) returns `""` from `stock/profile2` — a real provider
  answer, cached as answered, not a failure. Consequence: the market brief's SECTOR rung can essentially
  never fire for this portfolio, so the grouped row is fixture-tested rather than field-observed. Do not
  "solve" this by inferring a sector from the ticker symbol — that is the exact inference the owner banned.
- **A non-breaking-space guarantee can live in ONE code path and silently die with it.** The rule "a ticker
  must never break away from its own percentage" was implemented only in `MarketBriefBuilder.joinAll`,
  which the aggregate movers line used. `explanationLine` joined with an ORDINARY space. Removing the
  movers line moved every ticker+percentage onto the explanation rows and would have shipped the wrapping
  defect the rule exists to prevent. When a line is deleted, audit what its formatting guaranteed.
- **A three-letter uppercase token in a headline is not a ticker mention.** `CEO`, `ETF`, `FED`, `SEC`,
  `GDP`, `IPO`, `ALL` and `NEW` are all listed symbols. A bare match manufactures relevance out of
  grammar; `MarketNewsRelevance.AMBIGUOUS_BARE` refuses them and symbols under 3 characters need a
  `$CASHTAG`. Likewise a bare "Dow" is Dow Inc, not the index — only the full index phrase counts.
- **Count rejections with the SAME function that does the rejecting.** `PutOpportunity.rejectionOf` is the
  only rule set and `candidateOf` is written in terms of it. A second copy of the rules written for the
  diagnostics would drift, and the log would then describe a ranking that is not the one on screen.
- **A provider refusal outranks the CONTRACT counters but NOT `redTickers == 0`.** The contract counters
  are zero *because of* the refusal, so they must not speak first; "no tracked ticker is red today" is
  known from the price snapshot without ever asking the provider, and the scan returns before requesting.

### 2026-09-10 S2.3 exact-head review — four lessons worth more than the fixes

- **A pasted ` ` is invisible in a diff and in review.** `replace(' ', ' ')` with a glyph pasted from
  somewhere that normalised it is `replace(' ', ' ')` — a no-op that reads as a fix. Write the ESCAPE,
  `' '`, and assert the character in a test (`detail.count { it == ' ' }`), never
  `detail.contains("SOXL")`, which passes either way.
- **When you delete a line, audit what its formatting GUARANTEED.** The "a ticker never breaks away from
  its percentage" rule lived only in `joinAll`, which only the aggregate movers line used. Removing that
  line moved every ticker+percentage onto rows that joined with an ordinary space.
- **A guard whose fallback equals the thing it is guarding is a no-op.** `A?.takeIf { !changed } ?: B`
  where an earlier step already set `B = A`. It type-checks, it reads correctly, and it does nothing.
  When a flag is computed at save time, ask what the PREVIEW was computed from.
- **Rate-limit the failure path, not only the refusal path.** `invalidate()` was rate-limited and
  `crumb()` was not — so a handshake that never succeeds re-runs on every single call. The storm moved
  one door over. And `mintedAt == 0` must mean "never tried", or the first handshake is gated on a stamp
  nobody wrote.
- **Compare what you SEEDED, not what you stored.** A field seeded with `fmtPremium(x)` and compared
  against the raw `x` reports a change on a save that changed nothing — here, deleting the broker's
  realized P&L because three IBKR fills averaged to 0.242857… and rendered as "0.24".

### 2026-09-10 S2.3 review rounds 2-3 — the fix round is where the next defect comes from

- **Two of three fix rounds introduced a regression.** A round that answers a reviewer moves fast through
  code the round did not originally write. Re-verify every finding against source before changing
  anything (two of thirteen were wrong), and re-read the ADJACENT rule before tightening one: the
  partial-slice date floor was set to zero days while its sibling matcher had allowed ±5 for years, and
  the cashtag guard applied the ordinary-WORD stoplist to `$`-prefixed symbols, which is precisely the
  ambiguity a `$` removes.
- **A predicate that has been wrong three times does not need a fourth fix; it needs to leave the
  ViewModel.** `ownerInvalidatedBrokerPnl` was a no-op, then a false positive, then a false negative —
  all invisible because it was a private method on an Android class with no test infrastructure. As a
  pure object it took twelve tests to pin, one per defect. Same for
  `BrokerReconciliationStore.recordMatches`, which rejected every record for its whole life.
- **"Compare what you SEEDED" beats every numeric comparison.** Raw stored value → false positive on a
  broker average. Re-rendered value → swallows a real $0.004/share edit. Half-cent tolerance → $0.50 per
  contract. The field's own seed text → exact, tolerance-free, null-safe.
- **Ask of every new test: "if I revert the line this covers, does this fail?"** Four in these rounds did
  not — including two written specifically to close that gap. A fixture has to put the code under test
  on the failing side: an attribution 70 characters past the cut point never reaches the ellipsis branch.
- **Half a timezone migration is worse than none.** Moving one month key to New York while its sibling
  stayed on the device zone would have shown two different months on one card.

### 2026-09-12 (S2.4) — lessons that cost real time this round

**A reported defect is a HYPOTHESIS until the device agrees.** S2.4 was commissioned on "SPCH
reconciles to −$2,412.39 but the app shows −$6,815.39, therefore a duplicate report grain is being
double-counted", and the arithmetic even supported it (`−2,412.39 + −4,403.00 = −6,815.39` exactly).
One real sync destroyed the theory: IBKR sends the 1,000 shares as FOUR EXECUTION fills
(−2,043.77 / −681.97 / −3,407.71 / −681.94) that sum to −6,815.39, the audit found **0 duplicate
grains in the whole payload**, and −2,412.39 is nowhere in the data. A coincidental subtraction is not
evidence. Build the generic correctness first, then let the device say whether it was the bug.

**A bounded diagnostic must be bounded by RELEVANCE, not by arrival order.** The audit's first real run
capped itself at 40 rows in payload order and spent every one of them on tickers beginning with A and
B — it never reached SPCH, the single ticker the whole round existed to explain, so the run had to be
repeated. Order a capped diagnostic by the magnitude of the thing being questioned, and emit a compact
per-bucket SUMMARY line for everything so nothing is invisible.

**The device timezone reached a TRADE DATE, and then the wrong date became the brief.**
`getStockSalesForTicker` formatted the drill-down day with `ZoneId.systemDefault()`. On the owner's
UTC+7 phone a 2026-09-08 15:10 ET fill printed `09/09/2026` — while the month CHIP beside it already
keyed on New York. One sale, two dates, one screen. The task itself was then written against "the SPCH
2026-09-09 sale". Fixed as `StockRealizedGrain.saleDayLabel` and unit-tested: **the date is part of
the claim, so it gets the same standard as the number.**

**Read the app's OWN database when a sync would tell you nothing new.** Flex is a daily snapshot, so
re-syncing on the same day cannot produce different rows. `run-as com.dima.optionstracker cat
databases/options_tracker.db` on a debug build (there is no `sqlite3` on the device — copy it off and
query with python) answered the SPCH question and produced the entire 114-ticker-month historical audit
without a second import. It also proved the same-second fingerprint collapse exactly: BCAR has two
fills at 12:33:36 both realizing 1.48, and only one feed event.

**`AnnotatedString.Builder.append(Char)` does not chain.** `append(LRI).append(text).append(PDI)`
fails to compile ("receiver type mismatch") because the Char overload returns Unit. Three separate
`append` calls.

**An LTR ISOLATE (U+2066…U+2069) is the right tool when an LTR run must share a PARAGRAPH with
Hebrew.** `LtrText` is a separate composable, so a wrapped detail resumed at its own inner edge while a
wrapped label resumed at the card's edge — four different offsets on one card. One `Text` with the
detail isolated wraps to one common edge and keeps the "2026-09 must never render as 50-2026"
guarantee. Verified on the device: no tofu, dates correct, both lines flush to the same right edge.
Write the isolate as an ESCAPE, never a pasted glyph — the pasted-NBSP defect in this same feature is
why.

**UI-driving by guessed pixel coordinates wastes minutes; `uiautomator dump` does not.** Dump the tree,
grep for the node's `text=` and read its `bounds`, tap the centre. Scroll-and-dump in a loop until the
node appears. Several taps in this round landed on the wrong control before switching to this.

**Two surfaces showing "the same list" drift silently.** The watchlist appeared twice and had become
two different lists with one name: one seeded prices from the shared snapshot and showed the day
change, the other showed **neither**, and only one carried the price into `פוזיציה חדשה`. Nothing
failed, nothing logged, and no test could see it because both were private composables. If a list is
shown twice, the loader, the row, the sort and the tap target belong in one shared file.

### 2026-09-12 (S2.4, review rounds) — what a SECOND MODEL caught that a second pass did not

Codex was quota-blocked when this round started and came back partway through. That accident produced
the most valuable evidence of the round: **two independent Claude reviewers passed a head, and Codex
then found three MAJOR defects in it** — one of which the second Claude review had explicitly examined
and cleared.

1. **Equal money is not the same movement.** The grain rule suppressed a losing tier when its summed
   `fifoPnlRealized` matched the winning tier's. On the LIVE grouping key — `(ticker, day)`, because
   neither `ibOrderID` nor `orderID` is in this app's Flex field list — an EXECUTION SELL realizing
   `+$100` and a SEPARATE buy-to-cover realizing `+$100` have equal sums and are different movements.
   The buy was deleted and the total read 100 for 200. The fix is to require the signed QUANTITY to
   match too (IBKR signs sells negative, buys positive), which also stops two break-even rows whose
   sums are both `0.00` from collapsing into one. **A money comparison is not an identity.**

2. **A suppression rule that only runs at import time does not govern data that PERSISTS.** Letting the
   grain rule alone decide the feed meant an ORDER-only sale became a `STOCK_SOLD` event; a later
   payload reporting that same order at EXECUTION grain then inserted its fills ALONGSIDE the surviving
   aggregate, because the feed is append-only and dedupes on `(timestamp, amount)` with no migration
   path. `+100` today, `+60` and `+40` tomorrow, and the drill-down reads 200 for a sale of 100 —
   for ever. The TOTAL is rebuilt from scratch each import and was immune, which is exactly why the
   asymmetry was invisible. **Before unifying two surfaces on one rule, ask which of them REMEMBERS.**

3. **A magnitude heuristic borrowed from another call site becomes a 100× error.** `rawIv < 5.0 -> ×100
   else rawIv` is right in `IvService`, where a mirror may already send percent. In `OptionChainQuotes`,
   which talks to Yahoo v7 and nothing else, IV is always decimal — so a decimal `5.0` (500 %) rendered
   as **5 %**, while `4.9999` rendered as 499.99 %: a 100× discontinuity across one hundredth of a unit,
   on the exact-contract IV the approved ranking says may never be substituted. **Copy the rule, inherit
   the assumption.**

Also from these rounds:
- **A "unification" can leave the tap target un-unified and make things worse.** Sharing the watchlist
  ROW while leaving the two navigation callbacks different meant the alerts surface passed
  `targetStrategy` into `prefillFromBestTrade`, whose `else -> return` bails for five of the picker's
  seven labels — skipping `updateTicker` while the caller's `prefillCurrentPrice` still ran. Tapping
  NVDA (`"מניות"`) opened a form with an EMPTY ticker and a price belonging to nothing. Before the
  round the same tap left the form uniformly blank; adding the price is what turned a gap into a lie.
- **Weighting one child moves the 0dp hazard, it does not remove it.** Wrapping the row's text group in
  `weight(1f)` protected the delete button and handed the hazard to the strategy chip — the last
  unweighted child is always the one that reaches zero. Weight the child that can afford to shrink (the
  ticker, which ellipsises legibly), not the ones that must not vanish (the numbers).
- **A KDoc that claims a guard is worse than no KDoc.** `keptRows` said the payload "is guarded rather
  than trusted" and did no checking at all. On a money path a false safety claim invites exactly the
  misuse it pretends to prevent.
- **An audit that explains a discrepancy away stops being an audit.** "drill-down exceeds the total —
  this month is only partly covered" cannot be concluded from comparing two signed totals; a genuinely
  double-counted feed looks identical. It now says UNEXPLAINED and names the possibilities.

### 2026-09-14 — S2.5 addendum gotchas (risk-adjusted puts + leveraged discovery)

**"Highest premium / collateral" ranks the most dangerous contract first.** The ratio is monotone in
premium, and the richest premium in a chain is the strike nearest the money — i.e. the one most likely
to be assigned. Ranking by it alone is not a neutral ordering, it is an ordering by risk taken. The
composite (70 % strategic quality + 30 % return percentile) keeps the ratio visible without letting it
decide. Generalises: any single-quantity ranking of a risk/reward pair silently optimises the half it
can see.

**A percentile of one is not 100.** With N = 1 there is no distribution to be at the top of. Awarding
the maximum lets the only candidate of a quiet day inherit a score it did nothing to earn, and it then
outranks a genuinely better candidate tomorrow when the pool is large. `LONE_CANDIDATE_PERCENTILE = 50`
— neutral, and explicitly tested.

**A ticker's SPELLING is not evidence, and neither is a fund's marketing name, on its own.** ProShares
cut UVXY from 2x to **1.5x** and SVXY from −1x to **−0.5x** in February 2018 and never renamed either.
Both are listed and optionable today. So "Ultra" means 2x for QLD and 1.5x for UVXY; "Short" means −1x
for SH and −0.5x for SVXY. Any name-derived leverage ratio is wrong on live products, which is why the
ratio is stored only when the registered name states an explicit multiple and is otherwise "not
stated" — never 1x, never inferred.

**`contains("BULL")` puts "Invesco DB US Dollar Index Bullish Fund" in the leveraged list.** Word
boundaries, always, when matching a word inside a free-text name. Same class as the `Submarine` /
`Marine` industry-substring defect already in this file. And a bare "Short" is not an inverse signal at
all — in fund names it is overwhelmingly a maturity ("Short Term Treasury").

**Direction comes from the words, not from the magnitude.** Reading "3X" first files every
"Daily Semiconductor **Bear** 3X" as a long fund. The sign is part of the fact.

**Two signals, and a category that says something ELSE is counter-evidence, not silence.** "YieldMax
Ultra Option Income" (*Derivative Income*) and "Simplify Short Term Treasury" (*Long Government*) are
real, live, optionable funds that trip a name-only classifier and that the category drops — verified
live. But the provider's catch-all *Trading--Miscellaneous* bucket is NOT a positive classifier: it
holds genuine 2x crypto products beside unleveraged currency funds. Three states, not two.

**A failed request must never be cached as an answer.** The fund-category store has no expiry by design
(a fund's strategy does not change), so recording a dropped connection as "asked, and it said nothing"
strikes that symbol off permanently and nothing ever asks again. Separate "the request failed" from
"the provider answered nothing" at the point where you can still tell them apart — inside the fetch.

**A process-level cache built from a DAILY file needs the daily clock.** Without a day stamp a process
that survives midnight keeps yesterday's universe for as long as it lives. Same lesson as `PutScanCache`,
re-learned on a different cache.

**A cap set below the real population is a coverage bias with no symptom.** The universe arrives sorted
by symbol, so a 300-symbol price cap over a 409-symbol universe would have silently excluded the end of
the alphabet from discovery for ever. Set such caps above the measured population, and log the moment
one actually bites.

**A pasted invisible character in a TEST is the same defect as one in production.** Ten assertions on
this branch asserted bidi isolates written as pasted U+2068/U+2069, plus a pasted NBSP. The codepoints
happened to be right so everything passed — but a reviewer cannot see them, and a paste that degrades
to a plain space leaves every one of those assertions passing while protecting nothing. Escapes only,
and check with a byte-level scan rather than by eye.

## S2.7 (2026-09-22)

### Work that was never RUN is not work that was verified

The round opened on 2,768 lines of uncommitted S2.6 follow-up that **did not compile**:
`ImportViewModel` was the app's only `BuildConfig.DEBUG` reference and AGP 8.x does not generate
`BuildConfig` without `buildFeatures { buildConfig = true }`. It also shipped **two test assertions
that contradicted documented behaviour** and **three pasted U+2066/U+2069 glyphs** — in a feature
whose own CLAUDE.md rule says bidi characters must be escapes.

A finished-looking diff proves nothing. Compile it and run the suite before believing any of it.

### `?:` on a nullable Double is not "is this value meaningful?"

`ReportGenerator`'s `CAL_MISS` diagnostic asks `(it.ibkrRealizedPnl ?: 0.0) == 0.0` — *is the BROKER
field absent or zero?* Routing it through the canonical `selectedRealized` would make the predicate
`calc == 0.0 && calc != 0.0`, permanently false, and the diagnostic would go silent rather than being
"converged". **A sweep that replaces every syntactic match will break the sites that were asking a
different question.** One of ~35 was left alone, with a comment saying why.

### An objective that divides by expected time must handle "it already happened"

`BtcExitOptimizer`: a target the contract ALREADY meets exits at t = 0. Expected holding time is then
zero, and the objective is either infinite or — handled naively as 0.0 — ranks **the best available
outcome LAST**. Floored at one lattice step, which is the finest interval the model can observe.

A related fixture trap: a flat test premium (0.55) regardless of strike, IV and DTE is many times what
a low-IV contract is actually worth, so EVERY target is already met and the whole grid degenerates.
Price the fixture at model value.

### The naive intuition about deep exit targets is wrong, and the model says so

"A 90 % target is rarely reached" is false for an OTM put: theta drags the contract toward zero, so it
is usually reached — but only near the very end. **The penalty is in the CARRY, not the probability**,
which is exactly why the objective is per collateral-DAY rather than per trade.

### Recon can be right about the facts and wrong about the verdict

The storage recon concluded a broker-provenance ledger was impossible without a Room migration, and
every fact it cited was correct: `syncSource` is ingestion provenance, no broker id is persisted,
`positions` is options-only. The verdict was still wrong, because **the owner had supplied the missing
fact as a RULE** — a date boundary — which makes provenance derivable. Ask what the owner already
decided before concluding that the schema must change.

### Debug the test, don't deduce it

A failing market-brief assertion cost three wrong hypotheses in a row. A ~30-line throwaway probe test
that printed the actual `BriefLine`s and diagnostics settled it in one run: the headline was correctly
SPENT as the mover's explanation, so the assertion — not the behaviour — was wrong. Write the probe,
read the data, delete the probe.

### A subagent will quietly widen the scope you gave it

A Task C agent added "drop a TICKER news item when any of its tickers already has a CONTEXT row",
which is strictly broader than the existing `spentEvidence` rule and silently removed real news rows.
It was not asked for. **The pin that caught it was a test asserting the card is unchanged.** Keep those
tests, and read a delegated diff for behaviour nobody requested.

### A feature can ship inert

The put-liquidity work defaulted its ticker-aggregate verdict to `UNPROVEN`, which REJECTS. It
compiled, its unit tests passed, and the live put list would have been permanently empty until the
ViewModel wiring landed. **A default that is safe in a unit test can be a silent off-switch in production.**

### 2026-09-22 — S2.7: three lessons that cost a round each
- **A "described" set that drives DELETION must distinguish ABSENT from ZERO.**
  `StockRealizedGrain.describedDays` fed `StockRealizedLedger.merge`, which removes every stored entry
  for a day the payload describes. Counting rows with NO `fifoPnlRealized` attribute meant an ordinary
  BUY row — or a report layout without that column — could silently erase a real stored sale. An
  explicit `"0"` IS a restatement and must retire the obsolete row; absent says nothing. Same rule the
  ledger already applies to an absent quantity by writing `-` and never `0`.
- **Do not "correct" an exchange calendar from first principles.** The NYSE publishes NO July early
  close when July 4 falls at a weekend (2020, 2021, 2026). A backward walk from the observed holiday
  looks obviously right and invented a 13:00 close on 2026-07-02, which would have had
  `OptionTimeRemaining` declare a contract expiring that Thursday dead three hours before the real
  close. The plain rule — the half-day is July 3, when July 3 is a trading day — is correct in every
  year because the years it skips are exactly the years with no July early close.
- **A diagnostic that explains an empty list must have counters that ADD UP.** `PUT_SCAN` took three
  review rounds because each fix named some causes and not others. The durable answer is a
  self-healing tail: an `other=[NAME:n]` list plus `unaccounted=`, so a future enum value shows up
  under a generic name instead of making the line lie. Related: when a collapse threshold sits near a
  CLASSIFICATION boundary, collapse on the boundary first and on distance second — `isRed` is
  `pct < 0.0`, so −0.01% and +0.01% are 0.02 apart and classify oppositely.
- **A request GATE, its WORK and its RESULT must share one lifetime.** `MainActivity` pops the
  dashboard with `popUpTo(…) { inclusive = true }` after a save, a close and an import, so
  `DashboardViewModel` dies during ordinary use. Moving TTL claims to process scope while leaving the
  fetches on `viewModelScope` swapped one defect for another: the pop cancels the request while its
  claim stands, and the replacement ViewModel reads a CLAIMED, EMPTY pool and suppresses the retry for
  the whole TTL. Both must move.

### 2026-09-22 — S2.7 finalization: two operational cautions

- **Do NOT perform a manual price/market-data refresh for QA on this project.** The owner reports
  that one refresh action appears to execute approximately **three** provider refresh passes in
  succession, which can rapidly consume the monthly quota of the configured market-data/API keys
  (MarketData.app, Alpha Vantage, Massive, RapidAPI, Tradier, Yahoo option, Finnhub, and the
  BLS/Investing/issuer feeds).
  **This is an OWNER OBSERVATION with an UNDIAGNOSED cause — it is not a known bug and no root cause
  has been established.** Do not guess one, do not mark it fixed, and above all do not reproduce it
  to "confirm" it. It is recorded as a future audit task in `roadmap.md` (item 14): the exact user
  action, every trigger it generates, ViewModel recreation, WorkManager/background overlap,
  per-provider fan-out, shared refresh functions, repeated IV refresh, repeated stock-quote refresh,
  option-chain refresh, cache/TTL ownership, in-flight request deduplication. Acceptance: one owner
  refresh action must not create duplicate equivalent provider requests.

- **A sync path and an import path are not the same acceptance surface — check which one a
  diagnostic lives on before promising it.** The device QA used the settings `סנכרן מ-IBKR` path,
  which refreshes prices and the STOCK half but does **not** call `reconcileWithBroker`. Everything
  that prints from `reconcileWithBroker` — `CloseRowAudit`, the fixed-window
  OPTIONS/STOCK/COMBINED triple, `OPTIONS_SYNC`, `REALIZED_LEDGER` — therefore produced nothing,
  and none of it could be claimed. The lesson is to map each acceptance row to the code path that
  emits it *before* the session, so the QA plan asks for the right action. The related trap: the
  ledger's `stored=272 -> 272` repeat on the sync path is **not** the same-snapshot IMPORT
  idempotency check, and must not be written up as if it were.

### 2026-10-01 — S2.8 accounting, manual controls, reconciliation identity and quota guardrails

Final HEAD: ab168766ec636d072832057cc1237e511d58e7aa, pushed to the same PR19 branch. Review20 is CLEAN and all exact-head checks passed. Latest clean reviewed app-code HEAD before the audit/export-test/docs-only commits: a423e0d7964090f10d1ae4fcf1e3f563a604d1ef (Review18).

- Money comes from exact/resulting price, quantity, multiplier and signed fees, NEVER rounded percent. WDCX32% could show94.13; actual.65 produces92.93. Decimal HALF_UP negative half cents and partial-fee cent conservation matter.
- Broker truth is authoritative only for a unique economic lifecycle. Proven inverse/manual pairs deduplicate globally before date filters; genuine reopened or ambiguous class/multiplier/execution identities remain separate. Residual102.34 is missing evidence, not permission for a plug or sync. Separate owner evidence reports OPTIONS-only 2026-09-03..2026-10-02 app5832 versus broker5518 at whole-dollar precision, observed314, with no October gains. It does NOT replace Sep1–28 broker4741.75/app5089.43 or its347.68 gap. Owner supplied the exact IBKR September monthly-statement total realized for equity and index options:5634.27. Canonical full-September5832.48 differs by198.21. Per-trade broker evidence is unavailable, so row-level parity remains unproven. Fresh read-only input has334 position rows and274 broker_reconciliation records; all3 source-copy hashes unchanged before/after and integrity passed; persisted option closes endSep30 with zero Oct closes observed. Production audit passed1test/0fail/0errors/0skip/1class, BUILD SUCCESSFUL17s (`/tmp/opt-s28-oct2-audit.log`, XML `/tmp/opt-s28-oct2-window-xml`, CSV `/tmp/opt-s28-oct2.j7bb6j/audit-sep3-oct2.csv`):57raw(15broker/42local)5969.62;54canonical5724.27 after same3pairs−245.35;39canonical local-only. Delta to reported whole-dollar5518 is206.27, NOT cent-proven. Sep1 SPCH3529 local52.74 +Sep2 MULL3540 broker55.47=108.21 outside;5724.27+108.21=5832.48 is compatible with reported app5832 but does not prove its internal date selection. Sep1–Oct2 production audit passed1test/0fail/0errors/0skip/1class, BUILD SUCCESSFUL3m41s with all31tasks executed under `--rerun-tasks` (`/tmp/opt-s28-oct2-month-audit.log`, XML `/tmp/opt-s28-oct2-month-xml`, CSV `/tmp/opt-s28-oct2.j7bb6j/audit-sep1-oct2.csv`):59raw(16broker/43local)6077.83;56canonical5832.48,40canonical local-only,same3pairs−245.35. Thus5832.48−108.21=5724.27. Calendar-window evidence supports a period mismatch but does not prove the unsupplied screenshot filter/cents. The5634.27 reference is the confirmed separate September IBKR equity+index-options monthly statement;5832.48−5634.27=198.21 exactly at supplied statement precision. Do not invent Oct2 closes/infer broker decimals or trigger sync/provider.
- Unknown tick metadata must not erase/disable manual BTC or explicit B-S calculator controls. Warn and preserve owner input; never route automatic PUT/model/B-S recommendations through that fallback. Historical average fills are never quantized. Fresh readonly DB evidence: MULL3585 OPEN target50.0 and RKLX3611 OPEN target42.8571428571429. Earlier `/tmp/opt-s28-btc.D3iFlu` RKLXNULL is historical, not current. Do not infer which owner action produced it; no device DB write/repair and no physical UI PASS.
- Legal automatic limits need current positive exact-class proof; BUY down/SELL up. Ticker/strike/right/expiry does not prove standard-vs-adjusted identity.
- PUT first scan belongs only to the page/current NY day; Dashboard/IV never trigger it. Singleflight keys include operation+semantic universe; explicit force bypasses completed caches but joins in-flight. Blank credentials consume no TTL.
- Never clear cash/stock history because a narrower Flex payload omits it. Durable stock publication is serialized/non-cancellable with one immediate recovery retry.
- Review14: an empty recovered-id subset does NOT mean an AlreadyRepresented partial has no monetary repair; fee/remainder repair remains atomic. `sameImportBrokerEvidenceFacts` ignores reconciliation timestamp/canonical-link projection fields but compares complete lifecycle fields only to decide whether remainder evidence may refresh. Separately, `BrokerReconciliationStore.mergeForWrite` retains a prior canonical link only for the same complete opening-and-closing execution pair with prior contract/class identity. What-if Hebrew labels may wrap; whole contract/date/price/count/money values must be explicit one-line LTR children.
- Preserve local.properties outside commits. Memory only through the approved ff-only canonical helper; never stash/rebase/reset/force-push around unrelated memory work. Every project commit invalidates exact-head review; canonical Claude fallback remains absent until separate PR20.

Review14 `5383172022` found three valid issues4158547817/4158547823/4158547831; fixes resolved by replies4158702367/4158702528/4158702703. The Review15 request was [5937344644](https://github.com/funzi7/OptionsProfitTracker/pull/19#issuecomment-5937344644) at2026-10-01T17:59:34Z.
Review15 `5383450464` reviewed exact `96d65d41d8a65db7d7e2a13ec9c4b082c01a7b42` at2026-10-01T18:06:55Z and found two valid issues4158773255/4158773262: ensure a non-null empty chain page cannot hide a provider failure from discovery status, and keep the covered-call quote contract suffix atomic LTR. Failure classification is independent of page nullability; CHAIN_INCOMPLETE is sticky after later clean/usable pages, clean missing-underlying is a normal skip, and all covered-call quote tokens remain atomic LTR. Total valid findings are36 across15 reviews. Both source corrections are fixed in pushed source; focused316/28classes, scripts76 and full1744/112classes/1existing skip pass locally, and the actual audit is unchanged. Compile8s/zero real compiler errors and diff-check pass. Review15 APK passed42s/41tasks(3executed,38up-to-date), zero real compiler errors (`/tmp/opt-s28-review15-apk.log`): version1.0.0/code1,65,951,267bytes,SHA256 `9006b09d5a095f5a602f239618ad1f3ef69164119dad860011d5f6e168e03999`; signer unchanged, install-r Success, canonical Download hash matches, NOlaunch. The correction is pushed at `dcc00e2fc128b14e1cdf32ad2833c58b74e4340c`; Review15 discussions are resolved by replies4158871216/4158871390. Full-PR Review16 `5383656245` reviewed that exact HEAD at2026-10-01T18:23:46Z and found two valid issues4158937105/4158937113: long PUT exit-metric LTR text can clip, and tied minimum values inflate percentile rank. Total valid findings are38 across16 reviews; all38 are fixed in final pushed source. Corrections are limited to PUT opportunity display/tests and score/tests. PUT exit,contract/expiry/DTE,IV/premium/collateral,liquidity and risk metrics are atomic flowing runs; two static display tests and four score tests were added. Approved scoring remains owner-best100/owner-worst0/equal ties using `(count <= value - minCount)/(N-minCount)*100`; in-pool all-equal neutral50, outside-pool0/100, unique-min outputs, interior multiplicity,70/30 weighting,risk and eligibility remain unchanged. This is not a page-move redesign. Review16 focused validation over the same10 glob selectors passed322/0fail/0errors/0skip/29classes, BUILD SUCCESSFUL1m17s (`/tmp/opt-s28-review16-focused.log`, XML `/tmp/opt-s28-review16-focused-xml`). Full REAL clean-test/test passed1750/0fail/0errors/1existing stock-fixture skip/113classes(1749executed), BUILD SUCCESSFUL19s (`/tmp/opt-s28-review16-full.log`, XML `/tmp/opt-s28-review16-full-xml`). Actual audit `/tmp/opt-s28-audit.cu74l9/audit-s28-review16-full.csv` remains49rows/4844.09/residual102.34/same3pairs. Scripts passed76/76/all other counters zero in661.153594ms (`/tmp/opt-s28-review16-scripts.log`). Compile passed BUILD SUCCESSFUL7s/16tasks up-to-date/zero real^e:lines (`/tmp/opt-s28-review16-compile.log`). `assembleDebug` passed BUILD SUCCESSFUL33s/41tasks(3executed,38up-to-date)/zero real^e:lines (`/tmp/opt-s28-review16-apk.log`). APK1.0.0/code1 is65,957,101bytes,SHA256 `d15255a9edfa201be39d0fd06a871e111e0b97075710b204b2eefad6327951f0`; signer unchanged `9e5307e1344917f0cdc495c5cc04a80d23a92c5965c779b6efb0faa1135b8221`. Existing host ADB PID26045/TracerPid0/device were reverified; install-r Success, exact required Download filename/hash matches, and the app was NOT launched. Review15 validation/APK are historical. Review16 fixes are pushed at `121c31ec124d20ab7f1fa848d1c5f88b2ae6d219`; both discussions are resolved by replies4159080144/4159080395. Full-PR Review17 `5383925734` reviewed that exact HEAD at2026-10-01T18:43:44Z and found two valid P2s4159147837/4159147857: all-source tick metadata failure could claim the day, and a stale contract-only canonical-association write lacked expected-row CAS protection. Total valid findings are40 across17 reviews; all40 are fixed in final pushed source. Corrections are limited to the tick and canonical-CAS lanes. Tick daily cache now requires at least one valid source; all-source failure gets only a5-minute monotonic completion cooldown, with no daily cap/autonomous loop and existing mutex/singleflight preserved. Three tests were added and the day-cache test strengthened. Canonical `completeRecord` CAS now runs under `PROCESS_WRITE_LOCK` with one durable-key commit; caller CAS failure returns raw rows rather than hiding them behind stale association. Review14 `mergeForWrite` remains unchanged. Two tests were added and source wiring strengthened. Owner forms are unchanged. Review17 focused validation over12 selectors passed168/0fail/0errors/0skip/22classes, BUILD SUCCESSFUL1m25s (`/tmp/opt-s28-review17-focused.log`, XML `/tmp/opt-s28-review17-focused-xml`); selectors cover OptionTick,BrokerReconciliationStore,PersistedLifecycleDedup,ExpectedImportReconciliation,CanonicalRealizedReads,ExactCloseMoney,PutScanLifecycle,PutPageOwnership,Provider,Owner,BtcProfitIntentPersistence and CloseOwnerBtcCalculator. Scripts passed76/76/all other counters zero in775.489062ms (`/tmp/opt-s28-review17-scripts.log`). Prior-head Build job110523828404 and scripts job110523826075 passed, but Review17 is not clean. Full REAL passed1755/0fail/0errors/1existing stock-fixture skip/113classes(1754executed), BUILD SUCCESSFUL20s (`/tmp/opt-s28-review17-full.log`, XML `/tmp/opt-s28-review17-full-xml`). Actual audit `/tmp/opt-s28-audit.cu74l9/audit-s28-review17-full.csv` ran and remained49rows/4844.09/residual102.34/same3pairs. Compile passed BUILD SUCCESSFUL8s/16tasks up-to-date/zero real^e:lines (`/tmp/opt-s28-review17-compile.log`). `assembleDebug` passed BUILD SUCCESSFUL30s/41tasks(3executed,38up-to-date)/zero real^e:lines (`/tmp/opt-s28-review17-apk.log`). APK1.0.0/code1 is65,957,101bytes,SHA256 `8516baee7565b13062e4af9cb875f8a406cd02ebb4c33ba622b074aa0142c055`; signer unchanged. Host ADB PID26045/TracerPid0 reverified; install-r Success, required Download path/hash matches, NOlaunch. Review16 validation/APK are historical. Review17 fixes are pushed at `a423e0d7964090f10d1ae4fcf1e3f563a604d1ef`; both discussions are resolved by replies4159252509/4159252758. Full-PR Review18 returned CLEAN on that exact HEAD through trusted connector [comment5938443878](https://github.com/funzi7/OptionsProfitTracker/pull/19#issuecomment-5938443878) at2026-10-01T18:58:56Z. Exact-head Build110530770563,scripts110530772918 and Codex110533114324 all passed. The later owner Sep3–Oct2/September-statement/YTD evidence added only configurable offline audit-test/docs work at 9a24944301bbe851190e7e0f41b786c9125e30da, invalidating Review18 for that candidate. Review19 then found the documented exporter identity omission; the no-app-code fix is pushed at ab168766ec636d072832057cc1237e511d58e7aa. Replacement validation/artifact pass. Review20 is clean and Build/Codex/scripts exact-head checks all passed.

Current operator-audit candidate evidence: final Sep3–Oct2 decoder-guard audit passed1test/0fail/0errors/0skip/1class in45s (`/tmp/opt-s28-oct2-audit-final.log`, XML `/tmp/opt-s28-oct2-window-final-xml`, CSV `/tmp/opt-s28-oct2.j7bb6j/audit-sep3-oct2-final.csv`) with unchanged54canonical/5724.27. Exact Sep1–30 statement audit passed1test/1class in16s (`/tmp/opt-s28-september-statement-exact-audit.log`, XML `/tmp/opt-s28-september-statement-exact-xml`, CSV `/tmp/opt-s28-oct2.j7bb6j/audit-september-statement-exact.csv`):59raw/16broker/43local,56canonical5832.48 against5634.27,delta198.21.

The owner confirmed the exact SOXL128 CALL exp2026-09-25 statement row has IBKR realized0. Matching persisted row3586 is a short covered-call SELL,qty1,premium2.00,opening fee.77,locally EXPIRED/unassigned with no broker P&L/reconciliation; local199.23. It has an AutoExpire event signature. Existing assigned-CC math already returns0, and IBKR's official reporting reference says assigned-option premium belongs in underlying P&L rather than separate option realized P&L (https://ibkrguides.com/reportingreference/reportguide/trades.htm). Import skips already EXPIRED/EXPIRED rows and auto-assignment acts only on OPEN rows; missing raw broker assignment evidence prevents proving why assignment was not persisted. The SOXL mismatch accounts for nearly all198.21; counterfactual broker0 gives5633.25,still−1.02. No correction was applied: no offset,device DB write,hardcoded0 or protected assignment-formula change.

Owner also reports options-only YTD app38287.55 versus IBKR37688.74,gap598.81,without an exact cutoff. Bounded Jan1–Oct2 production audit over the saved snapshot(max closeSep30) passed1test/1class in17s (`/tmp/opt-s28-ytd-audit.log`, XML `/tmp/opt-s28-ytd-xml`, CSV `/tmp/opt-s28-oct2.j7bb6j/audit-ytd.csv`):280raw/232broker/48local=38532.90;277canonical/232broker/45local=38287.55 after same3pairs−245.35;delta598.81. Jan–Aug221canonical=32455.07;Sep56=5832.48. Five older local rows are genuine documented partial-close slices,not duplicates: BTCI ids12/208=128.43,IRE ids3534/3538=108.43,SPCH id3537=65.68,total302.54; external broker identity/amounts are missing,so no row attribution is supportable. SOXL0 would hypothetically reduce the gap to399.58; do not treat that or subset arithmetic as attribution.

Prior operator-audit candidate validation (historical after exporter fix): full REAL JVM1755tests/0fail/0errors/1existing skip/113classes(1754executed),BUILD SUCCESSFUL36s (`/tmp/opt-s28-owner-window-full.log`,XML `/tmp/opt-s28-owner-window-full-xml`); fixed Sep28 audit `/tmp/opt-s28-audit.cu74l9/audit-s28-owner-window-full.csv` actually ran and remains49canonical/4844.09/residual102.34/same3pairs. Scripts76/76/all other counters zero in2499.321093ms (`/tmp/opt-s28-owner-window-scripts.log`). Compile BUILD SUCCESSFUL11s/16tasks up-to-date/zero real compiler errors (`/tmp/opt-s28-owner-window-compile.log`);diff-check clean. APK build passed33s/41tasks(4executed,37up-to-date),zero real errors (`/tmp/opt-s28-owner-window-apk.log`):1.0.0/code1,65,956,886bytes,SHA256 7496e04146048a2bec495eb0c8719333544839825152f979a715d1aca353f3ca,signer unchanged. Existing host ADB/phone/TracerPid0 reverified;install-r Success;required Download hash matches;NOlaunch. Only6 audit-test/docs files were committed; local.properties remains preserved/excluded. Review19 `5384440605` reviewed exact9a24944301bbe851190e7e0f41b786c9125e30da and found one valid P2,discussion4159580179: the documented exporter omitted brokerContractId/canonicalPositionId consumed by the production audit. The whitelist now keeps both identity fields, preserves legacy nulls and excludes secrets/arbitrary preferences. The finding was resolved by reply4159626501; total valid findings are41 across19 reviews.

Final exporter-fix HEAD validation: `python3 -B -m unittest -v scripts/test_export_option_audit.py` passed3tests/0failures/0errors in0.626s (`/tmp/opt-s28-review19-python-tests.log`). Normalizing absent-vs-explicit-null legacy fields proves the documented export semantically matches all334positions/274records without financial changes. Its Jan1–Oct2 production audit passed1test/1class in18s (`/tmp/opt-s28-review19-exporter-audit.log`,XML `/tmp/opt-s28-review19-exporter-xml`,CSV `/tmp/opt-s28-oct2.j7bb6j/audit-ytd-exporter.csv`), unchanged277canonical/38287.55/232broker/45local/delta598.81. Final combined clean-test/test/compile/assemble passed1755tests/0failures/0errors/1existing skip/113classes(1754executed),BUILD SUCCESSFUL24s/51tasks(2executed,49up-to-date),zero real compiler errors (`/tmp/opt-s28-review19-full-compile-apk.log`,XML `/tmp/opt-s28-review19-full-xml`); fixed Sep28 audit `/tmp/opt-s28-audit.cu74l9/audit-s28-review19-full.csv` remains49canonical/4844.09/residual102.34. Scripts76/76/all other counters zero in1077.549062ms (`/tmp/opt-s28-review19-scripts.log`);diff-check clean. App/package unchanged; APK SHA256 7496e04146048a2bec495eb0c8719333544839825152f979a715d1aca353f3ca remains installed/delivered with unchanged signer;no redundant launch.

Remaining financial backlog is explicit: fixed Sep28 residual102.34/33local cycles; Sep3–Oct2 residual206.27/39local cycles; exact September statement residual198.21 with confirmed SOXL3586 local199.23/broker0 classification mismatch but no raw assignment evidence and still−1.02 counterfactually; YTD gap598.81/45local cycles with no exact owner cutoff. Five older genuine partial-close slices total302.54 but lack external broker identity/amounts; subset arithmetic is not attribution.

Full-PR Review20 request5939035896 was posted at2026-10-01T19:32:27Z. Trusted connector comment5939081513 at2026-10-01T19:35:25Z reviewed exact ab168766ec636d072832057cc1237e511d58e7aa CLEAN: “Didn’t find any major issues.” Codex Gate110548127638 (`Reviewed — clear`) and scripts110546710243 passed. GraphQL retrieved all79 threads with no active unresolved non-outdated trusted Codex P1/P2; PR19 remains OPEN/unmerged. Build110546709904/run36915008018 completed PASS at2026-10-01T19:39:37Z in7m21s. No new finding; total stays41 valid findings across20 reviews.

Normal Codex Review20 trusted-connector comment5939081513 reviewed exact ab168766ec636d072832057cc1237e511d58e7aa CLEAN at2026-10-01T19:35:25Z: “Didn’t find any major issues.” Build110546709904/run36915008018 passed at2026-10-01T19:39:37Z in7m21s; scripts110546710243 and Codex Gate110548127638 passed. GraphQL retrieved all79 threads(hasNextPage=false) with zero active unresolved non-outdated trusted Codex P1/P2. PR19 remains OPEN/unmerged on exact final HEAD.
Do not claim a clean exact-head review/gate until that placeholder is replaced with trusted evidence.

### 2026-10-19 — `OPEN` is a ticker, and WorkManager retry chains stack
- `OPEN` is Opendoor Technologies (NASDAQ); `O`, `F`, `T`, `C` are real underlyings. Never filter broker symbols by spelling or length; the March-2026 "phantom ticker" filter silently dropped real option rows until S2.8 made refusals fatal (sync failed `requiredField=8`). The same exclusion in the STOCK paths, market-brief universe and report validator was removed after exact-head Codex P1/P2 on 90771cf — Opendoor's IBKR realized now enters the stock ledger at the next sync.
- Validate the whole option payload BEFORE persisting anything from it (NAV, basis anchors, stock ledger, cash).
- `FlexSyncWorker.syncNow` is NON-unique and every failure used to `Result.retry()` (one-shot default backoff, capped 5 h): an expired token stacked 42 full-sync chains (19–55 attempts each) on the device, all due together. Launch on a weekday 09–18 ET with last sync not today also enqueues one, and the overdue hourly job can fire in the same 5 ms → IBKR 1018 (1 request/second, 10/minute per token). Terminal codes 1010–1012/1014–1016 now end the run; single-flight/cleanup is an owner decision.
- Import screen shows the Flex token/query id as plain field text: never screenshot it; read UI via stdin-only dump filtered to exact labels.
- The documented `adb-device-release` helper / `adb-device.lock` did not exist on this host (2026-10-19); per-command flock on that path was used.

### 2026-10-19 — WorkManager single-flight gotchas (OPT fbe2556)
- WorkManager has NO conditional replace: never decide REPLACE from a getWorkInfos snapshot — a retry can turn RUNNING in between and REPLACE cancels it. External callers use KEEP (join).
- When KEEP/REPLACE inserts, WorkManager cancels AND DELETES the name's existing records: a finished joined request's record can vanish at the next insert. Read joinable requests BEFORE enqueueing and record completion in app state (by request id), not in WorkManager output.
- A BroadcastReceiver must keep goAsync() alive until Operation.result completes; enqueue persistence is asynchronous on WorkManager's executor.
- The shared last-sync time also moves for periodic, pre-market and other-kind runs: never use it to decide that a specific request completed.
- Codex reviews can hit the account's usage limit ("You have reached your Codex usage limits for code reviews"); the Codex Gate then fails for lack of a signal — report it, never bypass it.

### 2026-10-20 — ADB device lease: shell-text policy lessons
- A shell-text command policy MUST model bash EXPANSION, not just quoting. Two independent reviews found bypasses: the IFS variable word-splits a glued client+subcommand, and ANSI-C dollar-quote decoding spells a forbidden word from hex. Resolve both before tokenizing (verify against real bash with a NEUTRAL stub, never the real client).
- Fail closed when the device-shell program is unknowable (pipe / redirect / unresolved substitution / xargs / a variable), the same way xargs was already handled.
- The prefilter (triggered) must be a SUPERSET of the analyzer, or the hook skips a command the analyzer would have caught.
- NEVER test lease tooling against the real client: an unstubbed fixture test ran a real server kill and stopped the Termux host ADB server (2026-10-20 10:05Z). Every test env stubs the client first on PATH and aborts otherwise.
- The hardened policy is a text policy by design and says so: the client invoked from inside a script FILE, or built from runtime data, is invisible to it — run such scripts explicitly under the run helper. Known accepted limit.
- Over-trigger seen in practice (acceptable, fail-safe): a Python heredoc that WRITES documentation containing a markdown code-span is treated as interpreter code with an execution construct, so if that text also names the lease engine the hook denies it. Write such files with the editor tool, not an interpreter heredoc.

### 2026-11-06 — close-money, evidence-flow and quote-attempt ownership lessons

- Strategy owns leg shape. Sanitize all four legacy spread-leg fields together before any single-leg
  opening-money, BTC target, derived-percent or preview calculation; preserve them for genuine spreads.
  Exact executable price drives money and percentage is derived—never multiply opening credit by a
  rounded display percentage.
- SharedPreferences evidence can change canonical identity without a Room row changing. Every store
  instance must share one process revision, and only a successful changed durable commit may advance
  it. Failed/no-op/CAS-rejected edits must not wake flows with false evidence.
- Quote snapshot acceptance is not enough if Room `currentStockPrice` projection is deferred. Fresh
  OPEN rows, durable attempt recheck and full-row CAS must run under the same lifecycle owner; success
  commit plus bounded projection must resist coroutine cancellation. A different-universe request is
  not coalesced, so attempt ordering—not a global mutex alone—prevents an older response from winning.
- Dashboard **Prices** must never call Flex. Provider quote state, broker sync state and their timestamps
  are separate facts. A zero/partial provider result retains prior successful prices and reports factual
  failure or `X/Y`; it must not fabricate freshness or revive a pruned stock root.
- `IBKR 1003 statement not available` was observed from the old miswired Prices action. Do not reproduce
  it by retrying broker sync for quote QA; validate ownership with fakes and perform live checks only with
  explicit owner approval.

### 2026-11-06 — package network blocks can hide queued broker work

- A package-only network deny can make the quote provider look empty (`0/8`) while WorkManager broker
  jobs accumulate behind the same connectivity constraint. Inspect both before unblocking; never infer
  provider failure from the UI message alone.
- Auto-sync OFF is a broker-access admission rule, not merely cancellation of one periodic name.
  Automatic jobs need durable origin metadata, legacy jobs fail closed, and all known periodic,
  pre-market/full/regular one-shot slots must be cancelled and awaited. Explicit owner sync is the
  only false-origin request.
- A locked Android device may keep foreground-launched work under Doze/background restrictions.
  Temporary app-only exceptions must be bounded, removed afterward and never used until unfinished
  broker work is zero. Provider log+persistence evidence is not visual UI acceptance.

### 2026-11-11 — a JVM test cannot see a regex cost that exists only on Android

- Kotlin `Regex.findAll` reaches each further match through `MatchResult.next()`, which constructs a
  NEW `java.util.regex.Matcher` over the whole input. On Android that construction is proportional
  to the input, so a scan is matches × length: one pass over a 5.15 MB Flex payload with 1,600 rows
  took 54.8 s, and 0.13 s with a single matcher. OpenJDK shows no difference (173 ms vs 121 ms), so
  2,300 green JVM tests said nothing. Scan large inputs with `data/remote/RegexScan`.
- To measure on the phone without the app or real data: `javac --release 11`, `d8 --min-api 26`,
  `adb push` the dex to `/data/local/tmp/`, run with `CLASSPATH=<dex> app_process /system/bin <Class>`,
  remove the file. The equivalence of the two iteration styles holds only for patterns that cannot
  match the empty string (an empty pattern over a supplementary character gave 5 vs 4 matches).
- A sync that runs for minutes is not just slow: Samsung stops background jobs on every app switch
  (JobScheduler stop reason `olaf`) and Android stops them when hot (`thermal`), so it mostly never
  finishes, and every stopped retry advances `FlexSyncCoordinator`'s payload revision.

### 2026-11-11 — a refusal the screen does not draw is a button that does nothing

- `ImportScreen` drew `errorMessage` only inside the sync card, which is not composed while the
  parsed preview is. Every Import refusal or failure in the preview was therefore invisible, and the
  stale-preview refusal also logged nothing. When the owner says "I press it and nothing happens",
  look for a state change with no composable reading it before looking for a hang.
- `reset()` built a bare state object and wiped form fields that are loaded once in `init`.

### 2026-11-11 — "not listed" is zero only with proof, and a log line is not a broker fact

- The stock snapshot merge only visits tickers the payload lists and the prune keeps any root with an
  open/draft option, so a sold-out ticker under an open option kept its last share count for ever
  (NEBX: a covered-call reminder for sold shares, and their value in holdings). Omission is read as
  zero only when `FlexHoldingsCompleteness` proves the payload's `OpenPositions` section complete.
- `partial close refused <contract> … broker_contract_namespace_alias_unproved` is logged by the
  worker on EVERY sync for an open row whose broker contract identity is unproved, before any
  quantity is compared, and the broker quantity is never logged. It does not show a discrepancy.
  Read the emitting code before telling the owner what a log line means for their account.

### 2026-11-11 — IBKR serves a statement generated earlier; the scheduled hour is an assumption

- A Flex file requested at 15:10 New York carried `whenGenerated=20261111;093051` and
  `toDate=20261110`. One sample cannot say in which zone that stamp is or what triggered the
  generation. Automatic sync is now one daily run at 04:00 New York (owner ruling) that repeats
  hourly within the day only while the statement's `toDate` has not reached the last trading day
  before today. Before changing that hour, read the per-sync `SYNC_SCHED Flex file …` log lines.
- The daily one-shot re-arms itself by REPLACING its own unique slot. A re-arm in the same breath as
  `Result.retry()` cancels the retry, so a transient failure is left to WorkManager and NOT re-armed,
  while every terminal exit must re-arm or the chain dies (one success exit used to skip it).
- A device round that changes an owner preference (2026-11-06 left auto-sync OFF) must restore it or
  tell the owner in plain words; the next "it doesn't work" report was exactly that.

### 2026-11-12 — a build on the phone can end the phone's own background work; read the job list after the last install

- Gradle on the phone heats it (thermal status 2, AP 56.8 °C) and takes most of its memory (1.2 GB of
  11.4 GB available). Android then marks every job of the app `Restricted due to: thermal`, and an
  idle app process is ended within seconds.
- OPT re-registers its price-alert work on EVERY process start (`AlertWorker.schedule`,
  `ExistingPeriodicWorkPolicy.UPDATE`). When the process was started by the alert job itself, that
  cancels the system job that woke it (`JobScheduler: Job didn't exist in JobStore`) and the check
  runs with nothing binding the process. Normally it finishes anyway (9 s). On the hot phone it lost
  its process 7 s in: WorkManager's row stayed `RUNNING`, the system held no alert job, and no alert
  check ran until the next app start (WorkManager resets a `RUNNING` row at start-up). Pre-existing;
  not changed in the 2026-11-11 round; follow-up 7 in OPT `TODO.md`.
- After the LAST install of a device round: `adb shell dumpsys jobscheduler` (the blocks whose header
  names the package) and the WorkManager copy. A `RUNNING` row with `pidof` empty is a stranded
  worker — tell the owner in plain words. `install -r` itself does not remove the app's system jobs.
- The SDK's `aapt2` cannot run on this host (`Illegal instruction`); read the version from
  `dumpsys package` after the install.

### 2026-11-12 — "the next 04:00" and "the next sync at …" are both wrong at the edges

- `FlexSyncQueue.nextDailySyncAt` (the next 04:00 New York) is right for filling an empty slot and
  wrong for a worker that has just finished before 04:00: that is the same morning, an hour later,
  and a second download of the same file. A finished daily run re-arms by DATE
  (`nextDailySyncTomorrow`). The case was real on the first day: the request an older build left was
  due at 15:00 Asia/Bangkok = 03:00 New York.
- A dated "next sync: …" on a screen is a prediction. It was wrong whenever an hourly repeat or that
  leftover request was pending. State the rule (the daily time, the repeat in words) or read
  WorkManager's own next-run time; do not compute a date from the rule and call it the next run.
- GitHub can be the reason nothing is reviewed: on 2026-11-11 20:26–21:07 UTC Actions was in a major
  outage, runs stayed `queued` with no jobs and Codex answered "We couldn't complete this review".
  Check `https://www.githubstatus.com/api/v2/components.json` before reading a stuck check as a
  defect of the PR.

### 2026-11-12 — an early return ahead of shared logic is where a review finds the gap; and a fix elsewhere does not outdate the thread

- Both stock-snapshot merge sites had an exit for "the payload lists no open position" that returned
  before the snapshot was read. The new sold-out zeroing was written inside the merge, so the case it
  proves most strongly — `<OpenPositions />`, everything sold — never reached it (Codex P2). When
  adding a rule to a long function, read every `return` above it.
- The catch-up at app start/boot and the daily request live in different WorkManager slots, and only
  `Kind.PERIODIC` coalesces: an overdue daily request plus a catch-up are two downloads (Codex P2).
  `FlexSyncQueue.automaticCatchUpDue` withholds the catch-up while the daily slot serves today. A
  WorkManager snapshot may decide to ADD or WITHHOLD a `KEEP` request; it may never decide a REPLACE.
- The Codex Gate blocks on an unresolved, NON-outdated P1/P2 thread whatever the current-head review
  says. A fix made away from the lines the thread is anchored to does not outdate it. The recorded
  practice is: reply on the thread with the commit and the test, then resolve it — only after a fix
  and a clean exact-head review, never with the `codex-p1-acknowledged` override. Thread state:
  `gh api graphql … reviewThreads { isResolved isOutdated }`; resolve with `resolveReviewThread`.

### 2026-11-12 — re-registering periodic work on every process start cancels the job that woke the process

- `enqueueUniquePeriodicWork(…, UPDATE, …)` of work that has not begun cancels its system job and
  schedules a new one. On a phone the app is usually started BY that job, so a registration made in
  `Application.onCreate` leaves the work running in a process nothing binds; if the system ends it,
  the row stays `RUNNING` and no job is left until the next process start. Fix shape (OPT alert
  work): a pure rule for "is a registration needed" (`AlertRegistration.needed`: no unfinished
  request at the wanted interval) and `ensureScheduled` for start/boot; `UPDATE` only for an
  explicit Settings change. `WorkInfo.periodicityInfo?.repeatIntervalMillis` tells the scheduled
  interval — no tag or migration needed. `DraftUpdateWorker.schedule` still has the old shape.
- WorkManager re-registers every job by itself ONCE at the first process start after a package
  update (seen: same job ids, enqueue times reset). That is not the app's doing.
- The alert worker leaves at once outside 04:00–19:59 New York on weekdays, so an alert-initiated
  start at night proves the registration path and nothing about a long check.

### 2026-11-12 — "legacy" in the stock projection is just the published total; and lease etiquette

- `StockRealizedLedger.decideProjection`'s `legacy` argument is the currently published
  ticker-month map. A total published before the authority rule existed (2026-11-05), for a month
  that gained rows before the next completed sync, is held for ever (MULL / RKLX 2026-11): rows ≠
  published, no authority. Read the store read-only: `shared_prefs/stock_realized_ledger.xml`, keys
  `sr_` rows (`month|day|S/B|amount|C/O/-`), `sa_` authority pairs, `sl_` row-backed legacy. P&L
  domain: explain and ask, never change on your own.
- `adb-device-release` while a wrapped background command is still using the device leaves the lease
  as "(released; a command is still running)": every further adb command, this session's included,
  waits 100 s and exits 75 until that command ends. Release after the LAST device command.
- A shell command whose TEXT merely contains an adb install phrase (a doc edit, a commit message) is
  wrapped by the adb hook and takes the lease. Release afterwards, or keep such text out of shell
  commands by using the file tools.

### 2026-11-12 — the phone is twelve hours ahead of New York: "today" must never be the phone's

- The owner is in Thailand (UTC+7). Every trade after noon New York time happens on the NEXT
  calendar day there, and from midnight to noon Thailand time the phone's date is one day ahead of
  New York's. A zone-less `LocalDate.now()` therefore shows one day too few to an expiry for half of
  every day, and around the 1st it names the wrong month. The owner's rule: every trade belongs to
  its New York date. Use `NewYorkMarketPeriod.currentDate()`; `NewYorkDateRuleTest` fails the run
  for a zone-less `LocalDate.now()` / `YearMonth.now()` outside its allowlist of housekeeping
  stamps. Combining the phone's date with New York's midnight (`LocalDate.now().atStartOfDay(NY)`)
  is the same mistake in disguise.
- An owner's "I think IBKR does X" is a hypothesis to test with stored data, not a fact to build on.
  Feed events carry execution instants (`activity_events.timestamp` for `POSITION_CLOSED` and
  `STOCK_SOLD`), so a period-edge theory can be checked: list the closes dated on the days next to
  the window's edges, with their New York and local clock times and their sign.
- In a sqlite script, running a second query on the SAME cursor inside a loop over that cursor ends
  the loop after one row. Use `con.execute` for the inner query.
- A doc edit sent through the shell whose text contains build or device words is wrapped by the
  heavy-build or ADB hook and waits in that queue. Edit documents with the file tools.

### 2026-12-29 11:45 UTC — coordinated OPT repair round, CI budget blocked
- OPT final pushed HEAD: `d69d80b66c657c5e6344f16af5454937d13d5de7`; source commit `ffc25c8d01110a0c644b66d0bf92813e00e45ca9`; same PR19 OPEN/unmerged.
- Local full2719/225classes/0fail/0error/8skip; corrected focus104/0; Node84/Python4; compile/APK pass.
- APK1.0.0 67224196bytes SHA256 `937a7f8a6d1e91b84d2b6e5792b1548b85d73188d3c5d66935f5c27bf81243d8`, original signer verified,
  delivered version-named Download, NOT installed. No live provider/broker/device QA or settings changes.
- Flex durable same-reference recovery, buyer math/lifecycle/targets, CC scenarios, responsive/bidi UI,
  issuer news, Buy-Write page/cache/fees/daily ownership, market evidence/sessions implemented and tested.
- Actions budget prevents all required jobs from starting; native7 and Samsung layout remain unverified.
- Review: github_codex / clean exact-head receipt; required Gates still budget-blocked; reviewed head d69d80b66c657c5e6344f16af5454937d13d5de7.
- Sep1–28 remains4844.09 vs4741.75,residual102.34; WDCX92.93; September/YTD/November parity and
  projection-authority decision remain open. No historical accounting changes or offsets.
- Full current/future backlog and exact review/gate/artifact evidence: replacement cc-latest.md.

- Robolectric4.16.1 LEGACY graphics has non-measuring text shadows; never claim layout proof from it.
  Native runtime lacks LinuxARM64. The narrow pre-sandbox guard skips7 locally, while supported CI
  must execute all7 without skips. Plain Application/offline fixture Conscrypt settings never change app TLS.
- Hide only the exact rejected successful B-S helper; filtering by a Hebrew opening word hides real
  below-tick refusal and makes Fill appear inert. BsFillStatusPresentation centralizes this distinction.
- Quote price/day baseline/actual timestamp/provider proof move together; new unproven quotes must
  remove stale proof. Macro scheduled-release clock is not publication time; social URL needs real permalink.
- Room33 plan field requires every builder plus backup and CAS-version compatibility; planned price is
  not execution evidence and a plan-only edit must not invalidate broker P&L.
- Buy-Write completed metadata survives restart, transient rows do not; expose missing report and let
  owner refresh. Disk loss can invalidate once-only guarantees; do not promise stricter behavior.
- GitHub Actions budget startup failure gives zero-step jobs and no logs; inspect check annotations.
  It does not prove Codex review quota failure and cannot authorize fallback or budget changes.

### 2026-12-30 physical acceptance repair — eaa2d1fe8c6ce5ea099319fa0298c792633b574f

- OPT task code/tests/docs pushed on existing PR19 branch; only owner local.properties and prior
  scripts/__pycache__ excluded. No merge/main push/version bump or accounting-policy changes.
- Native paragraph market-brief fix physically checked on Samsung with synthetic production
  composables at font1.0/1.6; complete error prose, ticker/expiry rows, closing50/100chips and centered
  Add label readable. Debug fixture intentionally has inert navigation; closed after owner confusion.
  Normal launcher resolves MainActivity. This does NOT prove ordinary page navigation or live scans.
- Full JVM2800/229classes/0fail/0err/16skip; focused655/50/0/0/15; compile/assembly BUILD SUCCESSFUL
  with zero compilererrors; Python27OK/Node84pass.15native cases await supportedCI,1brokerfixturemissing.
- Original-signer APK1.0.0 SHA256c795cede111c636f0bd0e4478f1458c07ceab324c119ac0ec8f4a524bb122d27
  delivered automatically through native Termux/MediaScanner and verified via Android public-storage
  SHA; installed -rSuccess without data wipe. Destination Download/OptionsProfitTracker/OptionsProfitTracker-1.0.0.apk.
- Typed Flex/Massive diagnostics, request coverage/manual retry/stale retention and rollback-safe
  delivery validated offline. Exactly one authorized Massive diagnostic returned403 NOT_AUTHORIZED
  for the prior key. Owner then entered NEW key; it remains UNVERIFIED, no new calls authorized/performed.
  Preserve owner settings and legacycooldown; no paid activation/quota bypass/free-source claim.
- Official IBKR anonymous DNS/TLS succeeded, zeroHTTP/Flex/authenticatedsync; historicalWiFicausepending.
  Live operational scanner/Long previews/navigation/Flex acceptance still pending.
- Independent exact-head local review found noP1/P2 in repairedpaths; cosmeticP3 punctuation in
  synthetic HTTP503 probe remains (semicolon visual placement), not financialvalue/error truncation.
  Trusted GitHub completePRreview requested; state is recorded in cc-latest. All3exactheadGates refused
  beforestartup by Actionsbudget. No bypass/rerunstorm/Claude fallback.
- Sep28offlineaudit49canonical4844.09vs4741.75,residual102.34unchanged; September/YTD/November
  broker/policy gaps and completefuturebacklog retained in cc-latest. No standaloneagent implementation.

### 2026-12-30T09:27:37.140205+00:00 — coordinated repair final source checkpoint

- OPT pushed HEAD d10a81bf098bf81f8b8539e2eb285bf42d2b6f58; PR19 remains open/unmerged on the authorized branch. Owner local.properties/cache excluded. No version bump.
- Manual Alpaca indicative research panel/settings added by explicit owner approval. Modified quotes excluded from executable rankings/prefills; no auto calls, portfolio transmission, new account or paid activation. Existing providers not duplicated.
- Trusted SUMMARY/LOT P2 corrected with14regressions; six additional local-review P2s corrected. Historical financial policy unchanged. Independent inspected-path review found no remaining P1/P2.
- Final focused664/51classes/0fail/0err/19skip; full2855/236/0/0/20skip, compile/assembly successful; Python27/Node84pass; diff checks clean. Native19 cases need supported CI; one broker fixture unavailable.
- APK1.0.0 hash5fb271228a5953a2229db24332fa3b4062aed2b05a48612d83a3ba5c763c523f, original signer, automatic native public-Downloads delivery independently verified; installed in place. Samsung synthetic brief/error/chips and Alpaca font1.6 screenshots inspected, fixture closed, settings hash unchanged. No full live-app/provider acceptance claim.
- Only one consumed old-Massive-key diagnostic returned403 entitlement; replacement owner key and Alpaca untested. Historical Wi-Fi cause unproven. No agent-triggered authenticated IBKR sync/import or broker mutation.
- Final exact-head trusted review requested8216405399, pending. All3finalheadGates budget-refused before startup; no rerun/bypass. Overall acceptance blocked.
- Sep28 canonical4844.09 vs4741.75 residual102.34 unchanged; September/YTD/November evidence and projection policy remain open. Preserve all financial fixtures/backlog and separate future OpenAI market-agent plan.
- No root heavy job or device lease. Next: trusted review response, resolve valid findings if any, canonical project-scoped memory finalizer and verify both pushes.

### 2027-01-01T09:09:43.564770+00:00 — OPT repair final exact-head verification
- OPT final pushed HEAD: d377125b6dd0aea283fdad1cdcfdd58a89314cda; PR19 OPEN/unmerged, no auto-merge.
- Trusted Codex CLEAN8277587073; authoritative Codex164483480234, Build164482253359, scripts164482253259 SUCCESS.
- Local134focused/2898full, zero failures/errors, full22documentedskips; supportedCI2898/239classes/0fail/0err/2missingbrokerfixture skips; all21native cases pass. Compile/APK pass; Python27/Node84pass.
- Installed and real Android Downloads verified APK1.0.0 SHA256920332ddbfb7345eb6c5fcc613dec8f27cc73fb4b5ef33bf2ef428a234a4ef68, original signer, settings unchanged; lease released.
- Raw stock presence/exactflat proof protects unsupported quantities; allsevenabsence paths and pruning enforce completeness; malformed rows fail closed. Default quantities/historicalP&L unchanged. Quote proof race, SUMMARY/LOT/unlabelled evidence and native clock fixes are regression-tested.
- DONE: reviewed engineering changes, automatic host storage delivery, stated synthetic Samsung UI checks. Not DONE: newMassive/Alpaca live acceptance, fullordinaryapp/broker runtime, historical Wi-Fi cause, Sep/YTD/Nov parity/policy. Overall acceptance remains incomplete, not release PASS.
- Sep28 residual102.34 and all historical broker-evidence gaps retained. No new broker/provider calls or financial data mutation.
- Future backlog retained in complete cc-latest: TradingTrackerSPEC_ONLY, conditionaldailyreport, Phase3learning, SOFI/ibOrderID/stockcoverage, PR20infrastructure, migration/exacttick/quote/session proof, standalone privatefunzi7/opt-market-agent/OpenAI direction with separate pilot/budget/schedule approval.
- Owner local.properties/priorcache excluded. No rootbuild/ADBlease/waiter. Canonical memory finalizer only; unrelated project edits preserved.
