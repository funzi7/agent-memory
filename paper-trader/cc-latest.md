# paper-trader consumer handoff — 2026-12-27

## Candidate and scope

Codex, GPT-6 session, four independent read-only investigations including final QA.
[PR #27](https://github.com/funzi7/paper-trader/pull/27) on
`fix/screener-consumer-v2`, tracking `origin/fix/screener-consumer-v2`.
Base `459ca1a0079cb99632b44f1e25fa38db358cd2e6`. Candidate
`e12c714c1be414f012221a96ba19e0cfb5f559d0`. No merge, production dispatch,
dashboard release, real trade, historical delivery or publisher change.
The candidate protects the consumer. Live V2 authorization remains disabled.

The local checkout was on an earlier November state. Fetched main and
based a new branch on the current production commit. Preserved the six
pre-existing Telegram changes in README, handoff, main, report, telegram
and selftest outside both commits. Verified the original patch identity
and an empty index. Do not discard these edits. The 26 changed files cover
the reader, execution and portfolio guards, report, dashboard projection
and preview, fixtures, tests, PR-only CI, ADR, README, acceptance, state,
ledger and context. No production YAML, state, config or Daily changes.

## Review and verification

PR #25 was merged and the live held/pending CORE fix is present. Both
KORU migration IDs are recorded. The prior August incident instructions
below are historical. Daily was active, 24 portfolios were current through
24 December. Do not replay or dispatch.

* Reproduced a ten-holding liquidation target from missing or malformed
  input, legacy trading without proper tracks, stale execution, disappearance
  of an unpriced member and unverified queued fills before fixing them.
* Exact proposed tree verified byte-for-byte. 759 selftest checks and 27
  unit/integration tests passed. Synthetic dry run rendered the chart.
  Diff checks and state/YAML hashes passed. Verified all four real data
  copies with real bars and the 27 December legacy YAML. See the PR's
  docs/acceptance.md. Both sizes retained all 14 pending screener orders
  from Dec 1, with no screener fills, duplicate trades or sends. Checked
  local reports, decisions and Chromium overview and detail pages, including
  both derived portfolios. Public UI integration remains pending.
* yfinance returned 540 of 553 symbols including all current held/pending
  symbols. Thirteen soft misses. Stooq probe failed. TECH stopped on
  Dec 1. Combined shows the last valuation as historical if unpriceable.
  No change to independent trading strategies.
* Independent Codex QA passed the final commit. The first connector review
  reported a P2 on earnings-selected alternates when the cap is reduced.
  Reproduced it, fixed it and added tests including the simultaneous sell
  and alternate buy. The review thread was resolved after the fix.

* Final [PR CI](https://github.com/funzi7/paper-trader/actions/runs/52138074785)
  passed for the full candidate SHA. The [Codex connector review](https://github.com/funzi7/paper-trader/pull/27#issuecomment-8125018829)
  reported that exact SHA as completed, no findings and none unresolved.
  The repository exposes the consumer check and no separately named Codex
  Gate status. No override, fallback or merge. PR #27 remains open.
* Checkpoint 2026-12-27 16:34 UTC. HEAD and tracking matched GitHub.
  Next work is the separate publisher phase and joint acceptance.

## Contract for the quality-screener agent

Read docs/screener-v2.md, docs/adr/001-screener-consumer.md and the exact
tests/fixtures/screener_v2.yaml, screener_run.json and screener_receipt.json
in PR #27. The current publisher was inspected read-only at
`731facf48cd346eff35556763be0c185005779bc`. Run 52132712170.1 used source
`a2e422160160ca69434cdf6f10c21519fb98d8ed`. All ten exports matched the
annual-basis source rows and suspect rounded metrics. On 14 December
a green empty scan left the Dec 6 file in place.

1. Correct currency, P/S, PEG, precision and TTM provenance upstream.
   Separate annual reporting from TTM. Exclude every candidate lacking
   the valid required TTM inputs. Preserve the mixed Rule of 40 ranking,
   soft leverage/ROIC/margin behavior, warnings and Track B exceptions.
2. Emit a strict schema_version 2 mapping containing source
   funzi7/quality-screener, run_id formatted as Actions id.attempt,
   generated_at, expires_at, full source_commit equal to workflow head_sha,
   validation_status, positions, picks and validation_summary. Require
   unique ordered symbols with consecutive one-based rank, track A/B and
   basis TTM. Publish at most ten. Counts are evaluated, passed, published,
   track_a, track_b, ttm_complete and errors. No consumer financial math.
3. VALIDATED requires eligible rows. VALIDATED_EMPTY and INVALID publish
   no positions or picks. Neither liquidates. Freeze both sides and preserve
   all instructions on uncertainty. Revalidate before fills and regeneration.
   Membership, quote availability, status and actual monthly eligibility are
   separate. Preserve sizing, T+1, whole shares, fees and CORE.
4. Workflow 300108280 runs Sundays at 09:00 UTC. Expire at the next such
   instant. Serialize publication on protected main, read back exact target
   bytes and write paper-trader-receipt.json on publisher main. Bind target
   funzi7/paper-trader@main:screener_picks.yaml, run_id, source_commit,
   sha256 and result READBACK_OK. Failed writes or readbacks must fail
   the run. Fresh independent authenticated GitHub evidence must confirm the
   latest run and receipt even when old target bytes remain. A new failed
   publication invalidates immediately. Prevent historical reruns.
5. Test valid, empty, failed, skipped, stale, replay and interrupted transfer
   cases across both repositories. Provision the independent read-only reader
   only after joint approval. No joint V2 acceptance was claimed here.

**SUPERSEDED — owner approved.** Legacy all-cash fallback, trusting stale
files until a ten-day warning, positions-only metadata and skipping missing
quotes as if membership changed are replaced by the contract above.
Annual-as-TTM usage is disallowed. Producer implementation remains pending.

## Future work, still pending

- Deliver the status renderer to the maintained frontend under separate
  approval. Investigate stale TECH and other independent market data.
- Point-in-time reconstruction report without look-ahead for Nov 24, 25,
  27 and 30 across all 24 portfolios. Confirmed missing in both histories.
- Telegram HTML escaping, splitting, saved reports, receipts per part,
  partial delivery and idempotent retries without recomputing trades.
- Review draft PR #26 XFlux and free authorized X alternatives. No credits.
- Separate runner, simulation, data, dashboard, publication and delivery status.
- Explain QQQ SMA200 without bypassing it.
- Performance, costs, drawdown, benchmark and out-of-sample audit.
- Native read-only Android app with full history beyond 300 trades.

---

## Historical handoff retained for context

# paper-trader — cc-latest handoff

_Generated by a Claude Code session in the firewalled dev sandbox (offline `tests/selftest.py`
+ `python main.py --dry-run --synthetic`; yfinance/Stooq + the finance/social APIs are
firewalled here, so all verification is deterministic + offline)._

> Supersedes the previous handoff (KORU full-state repair V2, PR #24). This session is a
> separate **production bugfix**: the general **live-state data invariant** (branch
> `fix/live-state-data-invariant`, **PR #25 — do NOT merge without review**).

## ⚠️ PRODUCTION IS STILL STUCK AT `last_processed_date = 2026-08-07`
The committed `state/portfolios.json` / `state/trades.csv` were **NOT** hand-edited. The Daily
has been failing since the 08-07 bar; the fix only lands after **all** of:
1. **PR #25 is merged** to `paper-trader` main, AND
2. a post-merge **Daily** (scheduled or `workflow_dispatch`) runs **green** on the Actions
   runner and **commits** fresh state, AND
3. `state/portfolios.json` `last_processed_date` is **verified** to advance beyond `2026-08-07`.
Until then, treat production as stuck. This session did **not** merge, did **not** rerun the
production Daily, and did **not** hand-edit production state.

- **PR:** https://github.com/funzi7/paper-trader/pull/25  (branch `fix/live-state-data-invariant`)
- **paper-trader commit:** `d21c74a` (`d21c74a758065cb1d6f0e7c48780f3fb95731286`)
- **Base:** `main` @ `99ea206` (fresh branch off `origin/main`).

## The incident this fixes
Scheduled Daily run **31848205965** (run #71, 2026-08-14T22:51:11Z, head `a772d40`) went RED with
`main.py → engine.run_day → engine.py:540 close = _price_at(window[tk], …) → KeyError: 'CELH'`.
The crash fired **before** report/Telegram/commit, so there was no Telegram Daily and no state
commit — hence production stuck at 2026-08-07. (The 14 delisted-ticker download failures + the
twitterapi.io HTTP 402 in the log are pre-existing NON-fatal noise; Telegram secrets were present
— NOT a secret issue.)

## Root cause (architectural invariant violation, NOT a CELH-specific bug)
`screener_track` rebalances **MONTHLY**. On 2026-08-02 the shortlist held CELH; the 2026-08-09
weekly `screener_picks.yaml` dropped CELH. The portfolio legitimately KEPT holding CELH (monthly-
only rebalance). But `required_tickers(strategies)` is built from each strategy's CURRENT
`tickers()`, and `ScreenerTrack.tickers()` returns only the current shortlist — so CELH stopped
being requested from the data layer even though it was an OPEN position, and `run_day` KeyError'd
on `window["CELH"]` while aging it. `main.py` only special-cased held/pending for `swing`/
`pullback`; the invariant was not general.

## The fix (code + tests only — no strategy/accounting/workflow changes)
- **`main.py`** — `held_tickers_all()` / `pending_tickers_all()` compute `live_state` = held
  positions ∪ pending orders across ALL real portfolios. `live_state` is added to the fetch list
  (yfinance+Stooq) so those names are always requested. Strategy-AGNOSTIC — no `if ticker==…`,
  no new per-strategy case — so it also protects future dynamic strategies (`guru_track`/
  `twitter_track`/…). A clean **pre-engine data-integrity boundary** splits a core miss into
  `live_missing` (held/pending) vs `other_missing` (fixed instruments): a held/pending name
  missing from BOTH sources prints a precise diagnostic naming the ticker(s) and returns
  **non-zero BEFORE any migration/fill/date-advance/state-or-trade write** — no partial
  processing, no fabricated/borrowed price, no liquidation on a transient gap. Broad UNHELD
  candidate universes stay SOFT (non-fatal). On the executing paths (normal daily + no-new-bar
  first-scan) the full `live_state` is required; the `--recompute-pending` maintenance path (no
  `run_day`) keeps its historical narrower requirement so a dataless unrelated holding never
  blocks the rebuild. The early-alert Telegram send is now best-effort (try/except) and logs
  ONLY the exception type — a `requests` error embeds the `…/bot<TOKEN>/` URL, so the old
  `str(exc)` would leak the bot token into the CI log (same scrub applied to the end-of-cycle
  report handler).
- **`tests/selftest.py`** — `test_live_state_data_invariant` T1–T7 (exact CELH regression incl. a
  direct `KeyError('CELH')` repro; guru/twitter generality; pending-order invariant; genuine
  missing live-state → controlled non-zero, named, no state/trade mutation; Telegram-fails-during
  -alert with a bot-token-scrub assertion; SOFT-universe miss non-fatal; recompute not blocked by
  a dataless holding) + `test_gap_multisession_advance` (E2E gap: no replay, one equity point,
  stale pending fills once, honest 12-day note). Replaced a brittle source-string pullback check
  with behavioral helper checks.
- **`handoffs/CONTEXT.md`** — new §5p (incident, invariant, controlled-failure, recovery) + §11
  status, in the same commit.

## Verification (offline)
- `python tests/selftest.py` → **All 761 checks passed** (+35 vs the prior 726: the T1–T7 suite,
  the gap E2E, and the pullback rewrite).
- `python main.py --dry-run --synthetic` → exit 0; `state/` untouched.
- `git diff --check` → clean.
- Deterministic before/after (fixtures): `shortlist NVDA,HOOD (CELH absent)` + `CELH held` →
  `OLD: KeyError 'CELH'` → `NEW: CELH requested + position processed successfully`.
- Reviewed by 4 independent adversarial passes (correctness / regressions / failure-boundary /
  test-quality); two real findings surfaced and FIXED before commit: (1) the alert log leaked the
  Telegram bot token via `str(exc)` → now logs the exception type only; (2) `--recompute-pending`
  would have newly aborted on a dataless held name of a non-recomputed strategy → recompute now
  keeps its historical narrower core requirement (locked by test T7).

### Dashboard note (agent-memory side — nothing to change)
Reader/engine-only change; no dashboard edit. Once the post-merge Daily publishes fresh
`portfolios.json` + `closes.json`, `dashboard.html`/`app.js` render normally. `screener_track`'s
CELH position keeps its last-known rank/track (shortlist meta) as before.

## Post-merge recovery procedure
1. merge PR #25 after review; 2. manually run `daily` once on `main` (`workflow_dispatch`);
3. verify the run is GREEN; 4. verify `last_processed_date` advances beyond `2026-08-07`;
5. verify a new `state:` commit exists; 6. verify agent-memory receives the new snapshot;
7. verify Telegram delivery separately; 8. record the resulting state commit SHA + Actions run
URL for independent verification.

## Rules honored
Code scoped to `funzi7/paper-trader`; branched fresh off `origin/main`; **not merged**; production
Daily **not** rerun; **no production state hand-edited**; no `.github/workflows/` edits; no
strategy/accounting rules touched; no dependency-pinning. gap-resilience semantics preserved
(process ONE latest completed bar, no replay, stale pending fills once, honest gap note).
