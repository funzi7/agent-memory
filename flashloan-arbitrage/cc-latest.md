# flashloan-arbitrage — cc-latest handoff

Last updated: 2026-12-07 (UTC). Agent: OpenCode, model `opencode/tinsel-alpha-free#max`
(strongest free model available for this pass).

## Verified Git state
- Project: `funzi7/flashloan-arbitrage`, branch `main`, local and remote HEAD both
  `cfb7cf0bfa33aeb0ea6bc0380eb9465d82b8af5c` (verified with `git rev-parse HEAD` and
  `git rev-parse origin/main` after push).
- CI run `47723665280` for that exact SHA: **success** (only the usual Node-20-on-runner
  deprecation annotation).
- Baseline for this pass was `404b3f2971ba7e360d4284be5f94e421a0b6c914` (CI `47704247228`) and
  agent-memory `c477edcdcc3dc7b683d9bb1416f167e259cc253f` — superseded; never quote as current.
- This file is finalized only through `/root/work/bin/agent-memory-finalize`; no direct
  state-changing Git command is run in the agent-memory repository (it has unrelated dirty files;
  only `flashloan-arbitrage/` is staged).

## Approved requirements preserved
Read-only flash-loan arbitrage research/paper-trading platform: no funded wallet, no private keys,
no real broadcasting, no mainnet deployment, no live Flashbots submission, no paid infrastructure,
no VPS deployment, transactions only inside isolated local Anvil forks (chainId 31337, loopback).
Ethereum first with extensible EVM adapters; verified addresses/ABIs at pinned blocks; allowlisted
WETH/USDC/USDT/DAI/WBTC; integer-only settlement; absolute net profit including flash fee, gas,
priority fee and builder payment without double counting; no look-ahead bias; full read-only
simulation plus fork-only atomic executor; persistent deduplicated paper analytics; three-line
final response with real post-push SHAs. No reset/clean/restore/stash/force-push/worktree bypass.

## Completed in this pass
- **Part 1/3 measurement + RPC:** profiled the real production path before changes
  (`npm run profile:scan`: 89.7 s, 91% in sequential prefilter eth_calls). RPC layer now propagates
  AbortSignal, coalesces in-flight reads, dedupes batch calls, routes by capability, bounds batch
  chunks, respects Retry-After, and epoch-guards reorg cache resurrection. Separated real-time,
  reconciliation, replay and simulation workloads; bounded post-scan queue drained before SQLite
  closes; multi-amount prefilter with bounded concurrency; configurable head poll interval.
- **Part 2 event-driven local state:** block-consistent `PoolStateStore` keyed by exact
  `(blockNumber, blockHash)` with version/completeness/canonicality/last-reconcile, per-hash
  snapshots, reorg rollback, proven-coverage carry-forward and optional JSON persistence. Exact
  local math only for verified Uniswap/Sushi V2 and Uniswap V3; explicit
  `local-exact | rpc-fallback | unsupported` provenance (Sushi V3/Curve/Balancer RPC-fallback).
  Event ingestion with `eth_getLogs` backfill, gap invalidation, canonical-reload fallback;
  reverse pool→route index; look-ahead-proof discovery cache.
- **Part 4 canonicality/freshness/coverage:** freshness distinct from canonicality with gates at
  scan start, publish and notification; durable observed-head + terminal-outcome ledger (migration
  v3), scheduler events, evaluation tallies, first-final-wins finalization, reorg invalidation of
  candidates AND coverage without resurrection, live/replay provenance separation, replay exits
  non-zero on material failures.
- **Part 5 accounting:** complete-ledger denominators; live/replay/combined sources with separate
  projections; invalidated/stale/unsupported excluded; retrospective upper bound, causal executable
  selection, quote scenario, atomic gross, atomic economic net, realized=0 reported separately; one
  shared scenario evaluation for scanner and report; live next-block profitability; large-loan
  dimensions separated and genuine large full-route quotes attempted.
- **Part 6 simulation economics:** five-way classification (atomic success / repayment / measured
  gross / economic net after modeled target-chain gas, priority fee, builder payment and buffer /
  high confidence) with exact-candidate evidence isolation; bounded simulation queue with priority,
  deadlines, dedupe, cancellation, explicit outcomes, failure isolation and cleanup hooks.
- **Part 7 operations/health/Telegram:** systemd/deployment reconciled (state dir, shutdown drain,
  crash-loop guard, limits); health separates liveness from research readiness (coverage windows,
  drift, queue pressure, simulation backlog, failed/incomplete observations); shutdown never closes
  SQLite under active work nor releases the lock early; notifications carry the exact candidate's
  actual simulation outcome with current-vs-historical labeling, measured-vs-modeled costs and MEV
  assumptions, preserving dedupe/redaction/disabled-by-default.
- **Part 8 validation/docs:** targeted regression tests per defect class; ADR-006..008; README,
  TODO, PROJECT_STATE, HANDOFF, acceptance B-series, release notes, architecture, security,
  deployment and RPC capabilities reconciled with history preserved; sanitized evidence committed.

## Validation (actual, not invented)
- `npm run typecheck`, `npm run build`, `git diff --check`: PASS.
- `npm test`: **31 files (30 passed + 1 skipped), 259 passed / 4 skipped** (skips are RPC-gated).
  With `ETH_RPC_URL`: quote parity **32/32 exact (delta 0)** at a pinned block, and the genuine
  fork integration tests pass (53/53 Foundry separately).
- Foundry via heavy-run with `ETH_RPC_URL`: `forge build` PASS; **38 unit + 15 mainnet-fork =
  53 tests passed, 0 failed**.
- Profile at one pinned block: baseline 89,680 ms → cold 92,025 ms / warm 5,292 ms.
- `npm run smoke:real`: PASS block 26,574,747 (9/9 checks): 3 lenders, 5 tokens, 15 provider-token,
  30 provider-amount combinations (15 liquidity-verified), 12 large full-route attempts at
  10M/100M equivalent → 0 profitable, 12 reverted/unprofitable recorded with actual outputs; no
  artificial research cap.
- `npm run fork:smoke`: PASS fork block 26,574,751 (zero-swap successes, expected reverts, genuine
  pipeline probe honestly reverting `insufficient repayment`, not high-confidence).
- `npm run smoke:replay`: exit 0, 3/3 replay blocks successful, replay report `complete: true`.
- `npm run rpc:capabilities`: current free-RPC probe recorded in `docs/RPC_CAPABILITIES.md`.
- 120-head real-RPC benchmark (evidence committed): default freshness → 120 heads, 15 scans
  started, **0 finalized as current** (all correctly stale-rejected at 45 s), 105 overload drops;
  measurement-only 900 s limit → 1 completed scan, p50 90,799 ms, coverage 0.83%, 105 overload
  drops. Stability PASS, **performance FAIL**.

## Performance targets vs measured (honest)
| Target | Result |
|---|---|
| Head/event detection ≤ 1 s | FAIL (HTTP poll p95 ~7.3 s; WS unconfigured in bench env) |
| Local candidate evaluation 1–3 s | FAIL (whole scan ~90 s p50) |
| Focused RPC verification ≤ 2 s | NOT MEASURED (no selected candidates in benchmark) |
| Discovery + verification p95 < 8 s | FAIL (~90–256 s observed) |
| Canonical-head coverage ≥ 95% | FAIL (0–0.83%) |
| Zero unbounded accumulation | PASS (bounded queue, overload eviction counted) |
| Zero stale candidates published as current | PASS by gate + tests (freshness gates enforced) |
| Zero silent inconsistencies | PASS (120 heads all accounted for in the ledger) |

The performance gate remains an explicit readiness blocker: free public RPC cannot process
~120-route scans faster than blocks arrive, so heads are honestly dropped and results correctly
discarded as stale. No workload was reduced and no target reclassified.

## Known limitations / risks (do not overclaim)
- Genuinely profitable full-route fork execution not observed; remains PENDING (ADR-004).
  Deterministic profitable fixtures are labeled synthetic.
- 30-day archive replay unvalidated; public `eth_getLogs` limits vary; gaps are recorded.
- Subagent C did not return result files in the shared worktree; per the specification its core
  deliverables (five-way economics, bounded queue) were completed sequentially by the main agent.
- Independent protocol-verification subagent failed earlier (provider limit); the verification
  report is main-agent evidence, not independent review. Codex QA did not run.
- No deployment, no funded keys, no live trading, no profit; realized profit is always zero.

## Future backlog
1. Reach the real-time performance gate (local-exact coverage for more legs, WS heads enabled,
   further RPC reduction) without weakening correctness or freshness.
2. Record a genuine profitable full-route fork execution when a real opportunity occurs.
3. Validate long-horizon archive replay against a reliable archive endpoint.
4. Independent QA when available.
5. Re-evaluate paused Balancer V3 DEX pools; add verified chains with explicit value tokens.

## Final response required (exactly three lines)
`flashloan-arbitrage HEAD: <full 40-char SHA>`
`agent-memory HEAD: <full 40-char SHA from finalize output>`
`validation: <passed/failed — concise factual summary>`
