# flashloan-arbitrage — cc-latest handoff

Last updated: 2026-12-07 (UTC). Agent: OpenCode, model `opencode/tinsel-alpha-free#max`
(strongest free model available; four non-overlapping subagents used for this pass).

## Verified Git state
- Project: `funzi7/flashloan-arbitrage`, branch `main`, local and remote HEAD both
  `b68287398927f6760445a3fb0172ea6eb24d385b` (verified with `git rev-parse HEAD` and
  `git rev-parse origin/main` after push).
- CI run `47739450872` for that exact SHA: **success** (`typescript` and `solidity` jobs; only the
  Node-20-on-runner deprecation annotation).
- Baseline for this pass: project `cfb7cf0bfa33aeb0ea6bc0380eb9465d82b8af5c` (CI `47723665280`),
  agent-memory `cd995869ec1ef0d1190e7c1cf9c89135ea76b9e9` — superseded; never quote as current.
- This file is finalized only through `/root/work/bin/agent-memory-finalize`; no direct
  state-changing Git command is run in the agent-memory repository.

## Approved requirements preserved
Read-only flash-loan arbitrage research/paper-trading platform: no funded wallets or private keys,
no real broadcasting, no mainnet deployment, no live Flashbots submission, no paid infrastructure,
no VPS deployment; transactions only inside isolated local Anvil forks (chainId 31337, loopback).
Ethereum first with extensible EVM adapters; verified addresses/ABIs at pinned blocks; allowlisted
WETH/USDC/USDT/DAI/WBTC; integer-only settlement; absolute net profit including flash fee, gas,
priority fee and builder payment without double counting; no look-ahead bias; full read-only
simulation plus fork-only atomic executor; persistent deduplicated paper analytics; three-line
final response with real post-push SHAs. No reset/clean/restore/stash/force-push/worktree bypass.

## Completed in this pass
- **Part 2 canonical state/events:** V3 Mint/Burn now update ACTIVE liquidity when the current tick
  is inside the position range; fixed Mint data-word decoding (`[sender, amount, ...]`), Burn
  indexed topic indices, signed int24, tick initialization/deinitialization, zero-liquidity ticks,
  bitmap/window completeness, Swap state replacement, unknown tick-net invalidation (never
  fabricated); corrected PairCreated/PoolCreated ABI. Atomic state/cursor reconciliation: per-pool
  verified snapshot boundaries, events at/before a boundary skipped, dedupe by block hash + tx +
  log index, removed logs, canonical ancestry/ambiguity rejection with no cursor advancement,
  `safeBackfillStart` wired into the watcher.
- **Part 3/4 incremental scanning and reuse:** persistent route dependency index with content-based
  fingerprints (pool state, lender liquidity/fees, gas, valuation, topology, config); reuse only on
  proven equivalence; FAST/DEEP/RECONCILIATION lanes; every enumerated route classified
  evaluated/reused/safely-rejected/deferred/unsupported/incomplete; deferred work visible and never
  counted complete; periodic full-universe reconciliation. DEX leg outputs shared across lender
  evaluations at one pinned block (provider bounds/fees/repayment/net profit stay per lender);
  in-flight V3 tick dedupe; bounded prefilter concurrency; logical vs network RPC accounting with
  per-method/caller stats; `eth_getCode` per-block cache-key canonicalization (no cross-block code
  caching).
- **Part 5 local math / RPC infrastructure:** Curve, Balancer and Sushi V3 investigated and NOT
  promoted to local-exact (Sushi V3 measured divergence; Curve/Balancer per-pool invariants
  unverified) — ADR-009. Free-RPC capability matrix remeasured; key-required free tiers documented
  without registration and without claiming they were tested.
- **Part 6 coverage/freshness/runtime:** migration v4 per-dimension evaluation tallies (asset, DEX,
  length, provider, lane, provenance, rejection/failure reason); RPC errors never stored as proven
  unprofitable; material missing data cannot finalize as success; invalidated data excluded from
  financials but preserved; layered health readiness (liveness, state, fast lane, deep lane, full
  universe, performance gate) verified over real loopback HTTP; next-block evaluation ledger with
  durable misses; five-way simulation economics with exact-candidate isolation and a bounded
  simulation queue.
- **Part 7/8 benchmark/validation/docs:** 120-head acceptance at production freshness; full sweep;
  docs reconciled (README, TODO, PROJECT_STATE, HANDOFF, acceptance C-series, architecture,
  security, deployment, RPC capabilities, release notes); historical records preserved.

## Validation (actual, not invented)
- `npm run typecheck`, `npm run build`, `git diff --check`: PASS.
- `npm test`: **38 files (37 passed + 1 skipped), 384 passed / 4 skipped** (skips are RPC-gated).
- Local-vs-on-chain quote parity: **32/32 exact, delta 0** at a pinned block.
- Event-derived vs on-chain state over **16 consecutive canonical blocks**: 288 rows, **every
  delta 0** (`evidence/event-state-parity.json`).
- Foundry with `ETH_RPC_URL` via heavy-run: **53 passed** (38 unit + 15 mainnet-fork), 0 failed.
- Profile (production path, one pinned block): 89,680 ms baseline → cold 84,525 ms / warm 3,743 ms.
- `npm run smoke:real`: PASS block 26,574,747 (9/9 checks; 3 lenders, 5 tokens, 15 provider-token,
  30 provider-amount; 12 large full-route attempts all unprofitable and recorded; no artificial cap).
- `npm run fork:smoke`: PASS fork block 26,574,751 (zero-swap successes, expected reverts, genuine
  probe honestly reverts `insufficient repayment`, not high-confidence).
- `npm run smoke:replay`: exit 0, 3/3 blocks successful, `complete: true`.
- Live health endpoint: `/health`, `/readyz`, `/metrics` returned HTTP 200 on 127.0.0.1
  (`evidence/health-endpoint-smoke.json`).

## Performance targets vs measured (honest)
| Target | Result |
|---|---|
| Head/event detection ≤ 1 s | FAIL (HTTP polling; WS unconfigured in acceptance env) |
| Local candidate evaluation 1–3 s | FAIL |
| Focused RPC verification ≤ 2 s | NOT MEASURED (no selected candidates in acceptance run) |
| Discovery + verification p95 < 8 s | **FAIL** (all-started p95 149,859 ms) |
| Canonical-head coverage ≥ 95% | **FAIL** (0% at production freshness) |
| Zero unbounded accumulation | PASS |
| Zero stale candidates published as current | PASS (freshness gates; no candidates survived) |
| Zero material local/on-chain inconsistencies | PASS (event parity 288/288 delta 0) |

120-head acceptance: 120 heads observed, 15 scans started, **0 completed**, 1 failed,
105 overload-dropped (all heads accounted), all-started p50 106,535 ms / p95 149,859 ms.
Stability PASS; **fast-lane and full-universe performance FAILED**; research deployment
**NOT READY**. No workload was reduced and no freshness target was relaxed to manufacture a pass.

## Known limitations / risks
- Real-time performance gate unmet on free public RPC; measured bottleneck is RPC-bound route
  evaluation (~100–150 s per 120-route scan vs ~12 s blocks).
- No genuinely profitable full-route fork execution observed (ADR-004 pending).
- 30-day archive replay unvalidated; public RPC archive/log limits vary by provider.
- Curve/Balancer/Sushi V3 remain RPC-fallback by design (ADR-009).
- No deployment, no funded keys, no live trading, no profit; realized profit always zero.
- Codex QA did not run; no independent review is claimed.

## Future backlog
1. Reach the real-time performance gate (more local-exact legs, WS heads configured, further RPC
   reduction) without weakening correctness or freshness.
2. Record a genuine profitable full-route fork execution when a real opportunity occurs.
3. Validate long-horizon archive replay against a reliable archive endpoint.
4. Independent QA when available.
5. Re-evaluate paused Balancer V3 DEX pools; add verified chains with explicit value tokens.

## Final response required (exactly three lines)
`flashloan-arbitrage HEAD: <full 40-char SHA>`
`agent-memory HEAD: <full 40-char SHA from finalize output>`
`validation: <passed/failed — concise factual summary>`
