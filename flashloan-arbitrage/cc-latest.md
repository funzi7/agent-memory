# flashloan-arbitrage — cc-latest handoff

Last updated: 2026-12-06 (UTC). Agent: OpenCode, model `opencode/tinsel-alpha-free#max`
(strongest free model available; four non-overlapping subagents all succeeded in this pass).

## Verified Git state
- Project: `funzi7/flashloan-arbitrage`, branch `main`, local and remote HEAD both
  `404b3f2971ba7e360d4284be5f94e421a0b6c914` (verified with `git rev-parse HEAD` and
  `git rev-parse origin/main` after push).
- CI run `47704247228` for that SHA: **success** (`typescript` and `solidity` jobs both passed;
  only the usual Node-20-on-runner deprecation annotation).
- Baseline for this corrective pass was `2036c26ed0f9ada101e2bb7acb9ee84e5060a79f`
  (CI `47654661060`) — superseded; never quote it as current.
- This handoff file is finalized through `/root/work/bin/agent-memory-finalize` only; no direct
  state-changing Git command is run in the agent-memory repository (it has unrelated dirty files —
  stage only `flashloan-arbitrage/`).

## Approved requirements preserved
Read-only flash-loan arbitrage research/paper-trading platform; no broadcast/keys/paid infra/mainnet
deployment; Ethereum first with extensible EVM adapters; verified addresses/ABIs at pinned blocks;
allowlisted WETH/USDC/USDT/DAI/WBTC; integer-only settlement; absolute net profit including flash
fee, gas, priority fee and builder payment; no double counting; no look-ahead bias; full read-only
simulation plus fork-only atomic executor; persistent deduplicated paper analytics; CLI/logs/health/
systemd/.env.example/optional redacted Telegram; mandatory real and fork validation; three-line
final response with real post-push SHAs. No reset/clean/restore/stash/force-push/worktree bypass.

## Completed — eight-part corrective pass (2026-12-06)
- **Part 2 paper accounting:** SQLite migration v2 `scan_blocks` coverage ledger +
  `episode_observations`; `buildPaperReport` denominator = all successfully scanned blocks including
  zero-opportunity; episode-level dedup and lifecycle (quoted/re-quoted/atomically simulated/
  hypothetical executable/expired/unknown/realized=0); infrastructure vs failed-attempt vs
  successful-execution costs kept separate; USDC value never labeled verified USD; daily/weekly/30-day
  elapsed-time projections at measured coverage (216,000 slots/30d is a time-slot count only);
  regression locking 100 USD / 10,000 blocks = 0.01 USD/block.
- **Part 3 provider optimization:** `optimizeAcrossProviders` in `src/quoting/quote.ts` optimizes
  each lender independently (no largest-liquidity preselection, no same-amount comparison);
  default research cap removed → explicit `RESEARCH_LOAN_VALUE_CAP`; adaptive dyadic/geometric/
  multi-region sampling labeled `globalOptimumProven:false`; all documented env vars load;
  `smoke:real` probes ≥10M liquidity (4 providers verified).
- **Part 4 runtime:** `LatestHeadScanScheduler` (cancellation, bounded concurrency/queue, graceful
  drain, overload metrics), WS reconnect + HTTP fallback, reorg/same-height replacement handling with
  cache + candidate invalidation, canonical rechecks, fair stratified route enumeration with
  `pool:tokenIn→tokenOut` IDs, static/dynamic pool-state cache.
- **Part 5 simulation:** `src/simulation/{calldata,pipeline}.ts` automatic bounded full-route fork
  pipeline with real router calldata (UniV2/SushiV2, UniV3 SwapRouter02 7-field + classic, Curve
  int128, Balancer V2 limits overload), measured balance/gas/invariant evidence;
  `AtomicExecutor.sol` per-selector allowlist + ABI-word validation; 38 unit + 15 genuine mainnet-fork
  Foundry tests; only `atomically-validated-profitable` is high-confidence; zero-swap/quote-path never
  labeled profitable; no fork pool state modified to manufacture profit.
- **Part 6 MEV:** `src/mev/engine.ts` single shared engine; canonical scenarios private-base
  50/10/25, private-conservative 20/30/50, public 100/0 (replacing scanner's 60/25 and paper's
  50/20 duplication); adaptive bid/EV/break-even/sensitivity; included-revert vs non-included costs
  without double counting; `classifyNextBlockOutcome`; public-data-only competition analysis;
  design-only private execution.
- **Part 7 ops:** systemd `flock` single-instance + CLI PID lock; storage layer contains no `DELETE`
  (migration-safe retention, enforced by test); `HTTP_HEALTH_PORT` wired to a 127.0.0.1-only
  health/metrics endpoint (coverage/overload/backlog; 503 only when unhealthy); deduplicated
  redacted Telegram reports; full secret-redaction pass (`src/core/logger.ts` scrubbing URL
  userinfo/query, bot tokens, bearer, `sk-` keys, 64-hex keys); current free-RPC verification
  (`npm run rpc:capabilities` → `docs/RPC_CAPABILITIES.md`); multi-block replay smoke with separate
  accounting; sanitized evidence; VPS checklist — nothing deployed, no 30-day observation started.
- **Part 8 validation/docs:** targeted regression tests for every defect class; CI unchanged and
  adequate; docs reconciled (README/TODO/PROJECT_STATE/HANDOFF/ADR-002..005/architecture/security/
  deployment/acceptance/release notes) with historical checkpoints marked historical/superseded.

### Main-agent integration fixes
Shared MEV scenarios wired into `src/scan/engine.ts`; `recordScanBlock` on every successful scan
(incl. zero-opportunity) with replay `source:'replay'`; replay next-block results classified by
`classifyNextBlockOutcome` instead of blanket "expired"; automatic simulation wired into
scan/watch/replay with bounded workers/candidate caps; Balancer V2 registry poolId corrected to the
on-chain `getPoolId()` value; Balancer V2 `queryBatchSwap` assets-index direction bug fixed +
`test/unit/balancer-direction.test.ts`; BigInt-safe `runs.config_json` serialization (scan crashed
with "Do not know how to serialize a BigInt" before) + regression test; `scripts/watch-bench.ts`
configurable drain timeout and `watch-summary` capture; `scripts/replay-smoke.ts` parses the
pretty-printed `replay --json` report.

## Validation (actual, not invented)
- `npm run typecheck`, `npm run build`, `git diff --check`: PASS.
- `npm test`: **16 files, 124 passed, 3 skipped** (RPC-gated genuine-fork tests self-skip offline).
  With `ETH_RPC_URL`, `test/integration/simulation.test.ts` **5/5 passed** (genuine UniV2
  round-trip; triangular Curve→UniV2→UniV2 incl. slippage failure; Balancer V2 leg with on-chain
  poolId), ~321 s total on public RPC.
- Foundry via `/root/work/bin/heavy-run`: `forge build` PASS; **38 unit + 15 real mainnet-fork
  tests PASS** (50 total, 0 failed).
- `npm run smoke:real`: PASS at block `26,573,677`
  (`0x4aa260d87595d7d8109ca3734fe423c2a75c575b3a2c287fbcfdc7fd26faa3f5`) — 5 tokens, 50 pools,
  15 liquid/enabled lender-token pairs, 8 cycles, 1 complete executable leg chain, 4 providers with
  verified ≥10M value-token liquidity. No profitability asserted.
- `npm run fork:smoke`: PASS at fork block `26,573,746` (`0x89222ab8…97eb`) — Morpho zero-swap
  success, expected revert, Balancer V3 zero-swap success, plus a genuine automatic pipeline probe
  that honestly reverted `insufficient repayment` (not high-confidence).
- `npm run bench:watch` (30 heads, real free RPC): exit 0, graceful drain, 4 completed scans;
  p50 107,715 ms / p95 111,382 ms / p99 111,382 ms; 25 heads dropped as overload (queue depth capped
  at 1). Artifact `artifacts/watch-benchmark.json` (gitignored).
- `npm run smoke:replay`: exit 0, report produced, denominator known (`scan_blocks-ledger`),
  9/9 scanned blocks, 0 data gaps. Artifact `artifacts/replay-smoke.json` (gitignored).
- CLI live checks: `doctor`, `scan`, `paper`, `health`, `metrics` all ran successfully against free
  RPC. `paper` reports realized profit = 0 with the coverage ledger and shared scenarios.
- CI run `47704247228` for `404b3f2…`: **success**.

## Known limitations / risks (do not overclaim)
- No genuinely profitable full-route fork execution observed; validation recorded as pending
  (`docs/ADR-004.md`). Deterministic profitable fixtures are labeled synthetic donor fixtures.
- 30-day archive replay unvalidated; public `eth_getLogs` limits vary; gaps recorded, not hidden.
- Free public RPC scans are slow (~1.8 min/block); bounded scheduler drops excess heads under
  overload rather than queueing unboundedly.
- MEV inclusion/builder/expiry probabilities are labeled assumptions; no Flashbots submission exists.
- Independent protocol-verification subagent failed earlier (provider limit); verification report is
  main-agent evidence, not independent review. Codex QA was not available; do not claim it passed.
- No deployment, funded wallet, keys, paid infrastructure, live trading, or profit.

## Future backlog
1. Validate historical replay against a reliable archive endpoint over many blocks; record true gaps.
2. Continuous 30-day observation; improve competition measurement beyond next-block output decay.
3. Independent protocol/Codex QA when available; address findings without scope creep.
4. Re-evaluate Balancer V3 DEX pools if unpaused; add other verified chains with explicit value tokens.
5. Record a genuine profitable full-route fork execution when a real opportunity occurs.

## Final response required (exactly three lines)
`flashloan-arbitrage HEAD: <full 40-char SHA>`
`agent-memory HEAD: <full 40-char SHA from finalize output>`
`validation: <passed/failed — concise factual summary>`
