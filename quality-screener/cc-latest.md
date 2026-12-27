# Quality Screener P0 and V2 publisher handoff

## Candidate

2026-12-27 17:23 UTC. Codex GPT-6 session with four independent agents
for statements, filing evidence, joint integration and QA. Only funzi7.
[PR #5](https://github.com/funzi7/quality-screener/pull/5) remains open.
Base 731facf48cd346eff35556763be0c185005779bc. Candidate 3d0970d32c155570455bb4b98ef0b905d2ca193d,
branch fix/validated-financials-v2 tracking origin/fix/validated-financials-v2.
The initial checkout was clean and the base matched remote main.
Verified the pushed branch, current PR head and GitHub CI identity.
The change covers financial adapters, metrics, screening, reporting, V2,
the PR and weekly workflows, tests, requirements and handoff documents.
Production research JSON and run state are unchanged. Preserve all unrelated
work, including six pre-existing Paper Trader edits and unrelated memory files.

## Scope and evidence

Use the PR's PROJECT_STATE.md, HANDOFF.md, handoffs/CONTEXT.md, TODO.md,
README, financial ADR 001, docs/acceptance.md, docs/statements.md,
docs/valuation.md, docs/filings.md and docs/joint.md. Keep the approved
Track A and B thresholds and modes, flags and single Rule of 40 ordering.
No annual result enters execution. No guessed zero SBC or forward growth.
Require validated TTM, actual reported profit or loss, comparable fiscal
quarters, reporting currency, issuer, share basis and dated market inputs.
Fail closed on unresolved inputs. The half-universe core TTM health rule
is an operating assumption pending review, separate from investment gates.

* Reproduced old TSM P/S of 0.512036 and 0.473992. FY25 USD sales
  produce 15.931297 and 14.747624. Dated spot FX yields 16.876710
  and 15.662134. All four comparisons are annual research only.
* Reconstructed the five December 4 quarter errors using official
  consolidated figures. NVDA +103.214%, PAYX +5.877%, FSLR −22.818%,
  LRCX +54.379%, INTU +12.072%. Original provider payloads are missing.
  A $1M NVDA reconciliation gap remains excluded. The MU 0.004645 PEG
  used historical growth. ALNY 199.34% mixed periods with a small capital
  base. AVGO, ADI and KEYS lacked vendor operating income. See the cited
  sources, dates, independent calculations and tolerances in the PR.
* Dec 14 job 151305345729 was green with 105 Rule of 40 observations
  unavailable. The regression is INVALID. Dec 27 originally evaluated
  105 of 107 and passed 13 A plus one B, all annual. No list was replayed.
* 17:06 UTC real read-only scan. The SEC registry and Companyfacts
  probes returned HTTP 403. No local Finnhub key. Yahoo returned quotes
  and annual Operating Revenue for 105 names. SQ and CFLT were explicitly
  unavailable. No universe expansion. Zero TTM, zero eligible, two errors,
  INVALID. Inspected research JSON, rejections, console, Telegram preview
  and YAML in isolation. No destination writes or sends.
* 17:12 UTC supplement using manually transcribed Intuit filings and a
  fresh dated quote. TTM $21.917B vs annual $21.448B, adjusted FCF
  $7.043B, Rule of 40 44.917253. One research pass, 104 annual rejects,
  INVALID and zero active picks. Both local wire examples used injected
  identity and expiry 2027-01-03 09:00 UTC. No live receipt.

## Independent verification

* Archived baseline and local first candidate both passed 169/169
  self-checks. Local full candidate run passed 63 tests and the dry preview.
  Initial [PR CI](https://github.com/funzi7/quality-screener/actions/runs/52143331327)
  passed at 65fe2355e718130da32f059231c1cb2ba505ed3c.
* [Codex finding](https://github.com/funzi7/quality-screener/pull/5#discussion_r5067514585)
  reproduced at that SHA. Missing total assets bypassed the 1% capital
  floor, yielding 15.8% ROIC and a hard pass. The new commit requires
  positive opening and closing assets and adds four filing-based asset
  pairs and a regression. Missing ROIC still flags in soft mode. Independent
  Codex QA confirmed the full change and ran 120 focused checks through
  screening and serialization on the final head. The thread is resolved.
* Final [PR CI](https://github.com/funzi7/quality-screener/actions/runs/52144096174/job/161239568948)
  passed at 3d0970d32c155570455bb4b98ef0b905d2ca193d. Verified logs for both heads, 169/169 checks, 64 tests
  including the new asset floor case and all 19 publication and joint
  cases, synthetic dry run and a clean diff. The redundant local rerun
  was withdrawn while still queued after the remote full rerun passed.
  Local git diff --check passed for the entire change.
* [GitHub Codex review](https://github.com/funzi7/quality-screener/pull/5#issuecomment-8125933711)
  completed on the exact final SHA at 17:21:58 UTC with no findings and
  none unresolved. GraphQL confirms zero unresolved threads. GitHub
  exposed the verify check and no separately named Codex Gate. No overrides.
  This clears the candidate QA item in TODO.md for this SHA only.
  Live source validation and production release remain blocked.

[Paper Trader PR #27](https://github.com/funzi7/paper-trader/pull/27)
e12c714c1be414f012221a96ba19e0cfb5f559d0 was inspected read-only. The
actual consumer ran in isolation. Nine simulated publication cases and
ten joint cases covered exact bytes and receipt, failed or interrupted writes,
stale bytes after a newer failure, invalid identity, replay, malformed input,
valid empty and invalid scans, annual and conflicting inputs, missing prices,
both tracks and ranks, holdings, queue safety and monthly rebalance.
The additional smoke used 540 archived frames. Dec 2 copies through Dec 3
kept all 14 pending instructions across both account sizes. Dec 24
same-date copies preserved settled holdings. Zero fills in these freeze
scenarios and unchanged source hashes. Live V2 authorization remains disabled.

## Pending release and backlog

1. Resolve SEC access and test both filing coverage and authorized Finnhub
   coverage before release. Repeat a fresh isolated full scan. Reconcile
   unsupported foreign filings, split or class ambiguity and as-of evidence.
   Missing data remains a rejection. Preserve soft optional warnings.
2. GitHub returned protected=false on main. Verify enforceable workflow
   and branch rules including prohibition of old reruns and approval for
   write access. Keep PUBLISH_SCREENER_V2 disabled. Workflow 300108280
   remains scheduled Sunday 09:00 UTC. First attempts only, no stale reuse.
3. Verify consumer status and separate authenticated read-only evidence
   before any separately approved canary. Test success, empty, invalid,
   interruption and replay with independent destination and receipt reads.
   No production integration is claimed. No merge, activation, dispatch,
   credentials, Telegram, dashboard release, trade or production mutation.
4. Preserve P2 Long-Term Compounders as separate pending research. Use
   3–5 years of revenue, EPS and FCF growth, normalized ROIC, margin
   stability, debt, dilution, historical valuation, cyclicality, P/E,
   P/FCF, FCF yield and EV/EBIT. No automatic Paper Trader integration.
5. Recheck checkout, process ownership, locks, upstream, diffs, reviews
   and documentation on resume. Use shared heavy-run and the scoped
   agent-memory-finalize helper. Never bypass changes or use overrides.

---

## Earlier handoff retained for historical provider observations

The prior raw Finnhub findings below remain useful for source research.
The approved P0 methodology requires period and scope reconciliation
before using any of these values in screening.

# quality-screener — cc-latest handoff

_Generated by a Claude Code session in the firewalled dev sandbox._

## What this change did
The owner ran `tools/finnhub_probe.py` on a networked machine (Termux) with a real
`FINNHUB_API_KEY`. **Finnhub's FREE tier provides BOTH fields the new gates need —
CONFIRMED.** This change records the findings and verifies the screener consumes
them correctly. Opened **PR #4** to `main` (Codex review) — not a direct push.

PR: https://github.com/funzi7/quality-screener/pull/4

## Confirmed Finnhub free-tier findings (exact field names)
- **G7 gross margin → `grossMarginTTM`** via `/stock/metric?metric=all`. Present &
  correct: AAPL 47.9%, MSFT 68.3%, NVDA 74.2% (also `grossMarginAnnual`,
  `grossMargin5Y`). Finnhub returns it as a **PERCENT** (`74.2`), so
  `finnhub_source.gross_margin()` divides by 100 → **fraction** (`0.742`);
  `metrics.gross_margin_pct` ×100 → `Gross_Margin%` (`74.2`); the gate compares vs
  `gates.gross_margin_min × 100` (default **40%**) → 74.2 ≥ 40 **passes**.
- **G8 quarterly revenue → `/stock/financials-reported?freq=quarterly`**. Returns
  ~8 quarters most-recent-first; revenue is read from each quarter's **`report.ic`**
  via a concept fallback chain: `us-gaap_RevenueFromContractWithCustomerExcludingAssessedTax`
  → `us-gaap_Revenues` → `us-gaap_SalesRevenueNet` → … → label. Namespace
  (`us-gaap_` / `us-gaap:`) is stripped. If no revenue concept matches → `None` →
  **"נתון רבעוני לא זמין"** (non-blocking, never guessed). The standardized
  `/stock/financials` endpoint stays premium and is NOT used.

## Verification (units chain confirmed end-to-end, offline)
- The mapping was already correct (`grossMarginTTM` first, ÷100). Hardened the
  revenue-concept matching for the `us-gaap:` namespace; documented the chain in
  `finnhub_source.py` + `handoffs/CONTEXT.md` (replaced the old "awaiting
  confirmation / NOT live-verified" note). No behavior change to the units.
- `tests/selftest.py` → **169/169 green** (+20 in `test_finnhub_confirmed_shapes`):
  `grossMarginTTM` 47.9/68.3/74.2 → fraction → `Gross_Margin%` → G7 pass (and a 35%
  margin → G7 fail); full `report.ic` quarterly parse (most-recent-first,
  `RevenueFromContract…`/`Revenues` concepts, namespace variants) → feeds G8;
  missing revenue → non-blocking G8 "נתון רבעוני לא זמין".
- No secrets printed; the API key is scrubbed from all logs; tests use canned shapes.

## Rules honored
Free data only; the confirmed fields are `grossMarginTTM` + quarterly
`financials-reported`; mapped correctly with graceful degradation when missing.
