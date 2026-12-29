# OptionsProfitTracker — coordinated December repair round

Updated 2026-12-29 11:45 UTC. This replaces the previous cc-latest handoff while retaining historical records
in state/roadmap/gotchas/pending-tests and project documents. Overall acceptance is FAILED/BLOCKED:
local validation passed, but GitHub Actions budget blocks required gates and native layout execution.

## Verified Git state and ownership

- Starting HEAD: `5870eba1219f1623b0453890fc1a2da79b965946`.
- Final project HEAD: `d69d80b66c657c5e6344f16af5454937d13d5de7`; pushed and verified on the existing branch/PR19.
- Validated application/test source commit: `ffc25c8d01110a0c644b66d0bf92813e00e45ca9`. Final documentation changes do not alter APK sources.
- Branch: `s2/ibkr-reconciliation-lifecycle-dashboard`, tracking the same origin branch.
- PR19 remains OPEN/unmerged, no-automerge and needs-owner; no main push/history rewrite/worktree bypass.
- Owner local.properties SDK edit remains unstaged/excluded. Generated scripts/__pycache__ files are
  untracked/excluded, not product changes. No other pre-existing work was overwritten.
- Independent financial, UI/evidence and instrument/scanner lanes completed; no active source writer.
  Local heavy tasks are complete. The queue was honored; no other session's build was interrupted.
- Agent-memory finalization must use only the canonical project-scoped helper and its global lock.
  Unrelated dirty memory .lock/reset-wiring directories are preserved. Its resulting SHA is read after push.

## What this round implemented

1. FlexReportLifecycle/FlexPendingReportStore/FlexWorkerRetryPolicy: actual status/code/message parsing,
   same successful reference during generation, typed1019/1018/1003/1025/auth/invalid/network/malformed
   outcomes, bounded retries/pacing and cancellation/process-restart recovery. Private no-backup atomic
   storage scopes identity to credential/query fingerprints. Preserve single-flight, atomic Import,
   RegexScan parser performance and DAILY04:00 America/New_York schedule, retry only until current report.
   Other applications' token use is unknowable; response loss before durable capture is not exactly-once.
2. Long CALL/PUT buyer math and risk, BTO/STC labels and closure, signed fees/rebates, quantity/multiplier,
   partial STC, premium-based return and truthful max loss/profit. NVDA143.38/strike180/premium2.50,
   one100-share contract/fee1.05 => debit/maxloss251.05, BE182.5105, CALL gain unbounded. PUT maximum
   is finite at stock0. No seller income/IV-crush/assignment scoring for buyers and no fabricated score.
   Current option liquidation differs from expiration scenarios; unknown stored quote freshness stays unknown.
   No assumed exercise or share acquisition; unchanged broker-proven BUY exercise acknowledges without writes.
3. New untouched positions initialize50% GROSS targets when inputs/proven ticks suffice; short BTC lower,
   BUY STC higher (2.50=>3.75). Saved/manual prices and percentages survive. Room32=>33 nullable
   plannedClosePricePerContract is separate from execution price; all15 builders register migration.
   Backup/restore preserves new plans; legacy null falls back to old percent without inventing lost precision.
   Broker CAS snapshotV2 includes plan; frozenV1 journal compatibility retained. Plan edits do not revoke P&L.
4. CoveredCallScenarioCalculator separates option BTC/expiry, hypothetical stock assignment and actual
   broker stock money; strike below factual basis shows stock loss at50/100% option targets. No stock sale
   is realized from a BTC/expiry preview. Existing historical accounting/projection policy is untouched.
5. Closing percentage chips wrap with readable LTR numbers; the two rejected helpers are removed without
   removing B-S. Review found and fixed a genuine hidden B-S below-tick refusal: only the exact successful
   theoretical-fill helper is hidden; all real errors remain visible. Four regressions protect this.
6. Issuer-proven leveraged/inverse company/index/sector relationships; fund and underlying news/events stay
   distinct with source URLs/timestamps, dedup and bounded shared caches. Ambiguous/futures mappings stay unknown.
7. Dedicated Buy-Write page and Dashboard card beside PUT, independent of PUT ranking/ownership. Owner choices:
   tracked/watchlist plus verified leveraged universe;21–35DTE,strike>=spot*1.02,OI>=100,volume>=10,spread<=25%;
   evidence/liquidity first, then momentum/assigned return. First page entry once per NY trading day, then
   manual force scan; Dashboard cache-only. One in-flight, cancellation retry, day rollover, visible cached
   rows and bounded provider budget. Completed-attempt metadata persists across restart; lost transient
   details are explicitly unavailable and require manual refresh. Failed storage cannot guarantee once-only.
   Gross research by default; net estimates only after all3 owner-entered signed fee estimates. These local
   preferences are not included in manual financial backup. No synthetic executable quotes/deliverables.
8. Bottom Add label centered under the unchanged third-of-five plus destination. Market card preserves its
   compact three sections/order, fixes measured inline geometry with EM reservations and neutral anchors,
   wraps long contract groups without splitting numeric atoms, retains headings/tickers and accessibility text.
9. Deterministic brief uses cached evidence, explicit refresh owns enrichment; no report/news fetch on
   Dashboard composition. Source/quote/publication/generation clocks remain distinct; scheduled BLS times
   are not publication times; social links must be actual per-message permalinks. Unknown cause stays UNKNOWN,
   stale/unproven quotes cannot become current statements, failures retain labelled last-good data.
10. InstrumentTradingSession separates exact exchange windows, broker/platform eligibility, entitlement and
    quote freshness. Unknown eligibility is neither open nor closed. Conventional NYSE context does not prove
    universal stock/option availability. DST/local next-day, selected extended options/index GTH/weekends and
    verified cutoffs are tested; Flex04:00 and NY accounting dates are unchanged. No permanent eligibility roster.
11. Standalone market-agent plan ONLY: Claude Managed Agents hosting — SUPERSEDED — owner approved.
    Codex CLI development and proposed OpenAI hosted Agents sessions/automations are distinct capabilities.
    Future private funzi7/opt-market-agent belongs to a separate session/repository. Preserve collectors=>
    evidence=>metrics=>Hebrew synthesis=>claim checks=>immutable reports=>secure read-only OPT, and four
    integration locations: market/ticker, watchlist, position, archive. No service/repository/deployment/keys/
    paid recurring schedule/portfolio upload here. Three reports/day remains a proposal requiring approval.

## Validation actually performed

- Corrected focused:104 tests/13 classes/0 failures/errors/skips; BUILD SUCCESSFUL in2m20s.
- Full JVM:2719 tests/225 classes/0 failures/0 errors/
  8 skips (2711 executed/passed). Seven native layout tests lack LinuxARM64 runtime; one existing
  OrdersTrades fixture lacks actual broker rows. Those are not layout/financial-parity PASS.
- Full suite + compile + assemble: BUILD SUCCESSFUL in1m27s;52 tasks,4 executed/48 up-to-date;zero real `^e:`.
- Node workflow scripts84/84; Python exporter/audit scripts4/4 (1.911s); git diff --check clean.
- Sources were frozen and fingerprint-matched before/after. Final XML/tmp/opt-dec29-final-xml;
  logs/tmp/opt-dec29-corrected-full-focus.log and/tmp/opt-dec29-full-validation-final.log.
- Earlier recorded failures were resolved: compile source/experimental opt-in errors, dependency DNS,
  focused1128/37fail (superseded expectations/native environment/fixture clock), full2714/12fail
  (obsolete source assertions). Exact commands and failure attribution remain in S2_8_VALIDATION.
- Existing sanitized historical audit executed without live calls:52 Sep1–28 rows,16 broker-backed,
  36 local-only;raw5089.44;49 canonical rows4844.09;broker4741.75;residual102.34. WDCX remains92.93.
- PR Build Gate now runs the full JVM suite and requires native7 layout tests with zero skips on supported
  Ubuntu. It could not start because of the account Actions budget; native results are unproven.

## APK and physical/network acceptance

- Version1.0.0, 67224196 bytes; SHA256 `937a7f8a6d1e91b84d2b6e5792b1548b85d73188d3c5d66935f5c27bf81243d8`.
- Original signer SHA256 `9e5307e1344917f0cdc495c5cc04a80d23a92c5965c779b6efb0faa1135b8221` verified against pinned original identity.
- Delivered/hash-compared: `/sdcard/Download/OptionsProfitTracker/OptionsProfitTracker-1.0.0.apk`. NOT INSTALLED; no version bump.
- Host127.0.0.1:5037 refused. No ADB server/client, device lease, current device DB read, screenshot,
  installation, app launch or settings mutation occurred. Last verified installed round remains Nov12;
  it does not prove this source. Last verified auto-sync was ON on Nov12; current setting was not read.
- NO new IBKR Flex/sync/Import/full resync, price/IV/news/options/PUT/Buy-Write/watchlist refresh, paid AI,
  broker permission, order or trading action. No manual DB mutation, uninstall, wipe or data clear.
- Permitted offline fixtures/counters/read-only historical audit and public official docs/build dependency
  checks were used; Git/PR/CI/review also used GitHub. No market/broker API key was exercised.
  Real-provider acceptance and Samsung visual proof remain BLOCKED, not simulated PASS.

## Exact-head review and Gates

- Final review requested head: `d69d80b66c657c5e6344f16af5454937d13d5de7`.
- Provider/status: github_codex / clean exact-head receipt; required Gates still budget-blocked.
- Exact reviewed HEAD: d69d80b66c657c5e6344f16af5454937d13d5de7.
- Review evidence: https://github.com/funzi7/OptionsProfitTracker/pull/19#issuecomment-8184211242.
- Local independent Codex reviewer lanes found/fixed valid financial/UI/persistence issues; this does not
  substitute for genuine trusted GitHub exact-head review. No Claude fallback or override used.
- build-gate: failure, 0 executed steps; https://github.com/funzi7/OptionsProfitTracker/actions/runs/52511413909/job/162457853913
- scripts-test: failure, 0 executed steps; https://github.com/funzi7/OptionsProfitTracker/actions/runs/52511413935/job/162457852873
- codex-gate-evaluator: failure, 0 executed steps; https://github.com/funzi7/OptionsProfitTracker/actions/runs/52511407866/job/162457833975
- All required jobs report: "The job was not started because an Actions budget is preventing further use."
  Zero steps executed. Codex Gate evaluator could not publish a genuine current-head clearance.
  No spending limits were changed, no repeated rerun storm, no merge/deployment/release claim.

## Financial blockers retained — no policy changes

- Sep1–28 options broker4741.75 vs owner app5089.43 (+347.68); historical saved raw5089.44 differs by
  one cent and must not be plugged. Proven lifecycle dedup leaves canonical4844.09, residual102.34/
  33 canonical local-only cycles. No additional broker export is available. Do not claim parity.
- Sep3–Oct2 residual206.27. September statement5634.27 vs5832.48,delta198.21; SOXL128CALL Sep25 assigned1,
  broker option0 vs local199.23; counterfactual residual-1.02. Assignment is not expiry; no policy switch.
- YTD38287.55 vs37688.74,delta598.81/45 local-only cycles; BTCI/IRE/SPCH partial slices302.54 are genuine.
- Nov1–4 options232.30 match. Stocks RKLX broker-990.92 vsOPT-926.74 (+64.18); MULL broker-4563.93
  vsOPT-5678.18 (-1114.25);OPT total-6604.92 vsbroker headline-5554.86. Displayed broker rows sum
  -5554.85; preserve full precision, never invent a cent adjustment.
- Historical Nov12 device snapshot: published Nov2 MULL-5678.18/RKLX-926.74; withheld Nov4 MULL-868.07,
  Nov6 MULL-1796.59,Nov4 RKLX-864.43,total-3529.10. Displayed month-7382.88/all stored-10911.98.
  Projection-authority replacement remains owner-gated. Do not mix Nov1–4,1–12 and full-month windows.
- Current device/Flex execution evidence unavailable; no new November parity conclusion. Historical
  stock coverage/SOFI attribution/missing ibOrderID, commission/basis/corporate-action proof gaps remain.

## Complete remaining backlog and next steps

1. Owner resolves GitHub Actions budget separately; then run exact final-head Build/scripts/Codex Gates
   and execute native7. Genuine complete-PR Codex review is already clean for the head above; preserve
   that receipt and obtain new exact-head review after every new commit. Fix any new valid findings
   with revalidation. Never treat the current budget failure as a green Gate.
2. Safely verify Samsung overlap/session/nav/chip layouts and app behavior through existing Termux-host
   ADB with TracerPid0/exact serial/global sticky lease, releasing after final device command. No new
   provider traffic without authorization. Fresh APK delivery is done; installation/acceptance is not.
3. Live Flex slow-generation/restart/scheduling/Import performance, quote freshness/request coalescing,
   issuer mapping and scanner coverage remain owner-gated. No forced sync to reproduce historical P&L.
4. Broker evidence and explicit owner decision for November projection authority and September/YTD parity.
   Keep historical audits, no offsets/FIFO-to-average-cost substitution/unlocking withheld history.
5. Buyer pure math supports proven positive nonstandard multipliers; protected FlexOptionRowParser still
   refuses non100. Expanded nonstandard import needs deliverable/identity proof; do not claim it works.
6. Preserve existing roadmap: OPT=>Trading Tracker SPEC_ONLY; conditional ChatGPT daily report; Phase3
   personal historical exit learning; historical stock-ledger coverage/SOFI/missing ibOrderID; migration
   registration guard (now all15 builders include32=>33); PR20 automation-core/fallback rollout and
   permission acceptance; expired/null-close/bidi debt; exact-series/non-penny/larger-tick proof gaps;
   cross-store/process-death/projection limitations; old seller-only probability-CDF defect outside this scope.
7. Preserve older unresolved behavior decisions: import newly accepted OPEN/one-letter cycles, nonstandard
   contracts, manual tap/backoff and overdue semantics where not already decided; explicit-sync OS-stop
   protection; OFF/cancelAll effect on explicit slots; already-enqueued catch-up runtime recheck.
   December bounded GetStatement pacing/recovery and DAILY04:00 retries are now approved/implemented,
   superseding the old blanket 'pacing undecided' backlog, with live acceptance still pending.
8. Future standalone OpenAI service in separate private funzi7/opt-market-agent: verify actual API/account
   access and data licensing/costs, manual one-report pilot, source/quality/app display and measured spend,
   then separate hosting/schedule/budget approval. No Claude dependency or shared PMTV credentials.
9. Dedicated IV/PUT separation, prior stale-leg and reconciliation-reactivity P2 fixes, quote ownership,
   phantom-CC exclusions, Settings version and NY accounting remain preserved baseline behavior.
10. Scanner detailed report durability/financial-backup coverage of fee preferences and stronger proven
    executable metadata are remaining limitations, not silently completed features.

No accepted requirement is left only in chat: TODO/PROJECT_STATE/HANDOFF, S2_8 acceptance/architecture/
validation/request audit, README/PHONE_BUILD/CLAUDE and the standalone plan contain this round's decisions.
