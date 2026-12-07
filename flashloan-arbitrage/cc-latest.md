# flashloan-arbitrage — current handoff

Last updated: 2026-12-07 UTC. Agent: GitHub Copilot CLI (Auto mode selected the model and
reasoning effort; Gemini 4 Hydrogen was not selectable in this session).

## Verified Git state

- Project: `funzi7/flashloan-arbitrage`, branch `main`.
- Final project HEAD: `9a740f79c23df2309262d1d39fb2e799b3acd947`.
- Remote `origin/main` was verified at the same SHA after push; project worktree was clean.
- CI run `47762984915` for that exact SHA: **success**, both TypeScript and Solidity jobs.
- Implementation commit `a4481df78525bd68088e1028e67bbd9f0c812703` also passed CI run
  `47762692834`. Final docs-only commit: `9a740f79c23df2309262d1d39fb2e799b3acd947`.
- Agent-memory base HEAD before finalization: `088cf7d51a4f1482f4547820b0377cebb6ba0d76`.
- This file may be finalized only with `/root/work/bin/agent-memory-finalize`; do not run direct
  state-changing Git operations in agent-memory.
- Copilot CLI was used in Auto mode; the requested Gemini model could not be selected. Prior
  Google/Gemini-specific instructions were replaced with Copilot equivalents. Independent Codex QA
  remains mandatory and was **not** performed.

## Approved safety boundaries

Research and paper trading only. No funded wallets or private keys, real transaction broadcasting,
live Flashbots submissions, mainnet contract deployment, paid infrastructure, actual VPS deployment,
or live trading. Transactions are permitted only on isolated local Anvil forks. Realized profit
remains exactly zero. Do not manufacture profitability with synthetic fixtures or modified real
pool state.

## Audit findings and changes

- The original hot path coupled FAST route discovery with DEEP RPC-dependent evaluation,
  reconciliation, and post-scan work. Route screening could trigger lazy state/tick loads or RPC
  fallback. Scans used to be slow, stale, and inadequately attributed by stage.
- FAST watch now hydrates initial pinned state, records startup gaps and stage wall/CPU/memory/RPC
  metrics (including stale/failed work), disables inline DEEP route evaluation and full route-
  universe reconciliation, and records deferred/incomplete routes. Atomic simulation and
  publication remain on a bounded post-scan queue.
- **Important incomplete architecture:** there is still no independent bounded DEEP worker or
  separate reconciliation worker. Periodic pool-state reconciliation can still execute inside
  `scanBlock`; FAST/DEEP/reconciliation are therefore not fully operationally isolated. Full-
  universe readiness is NOT READY.
- FAST local screening does not lazily fall back to per-probe DEX RPC. Missing/incomplete local
  state is reported as incomplete/DEEP work. Sushi V3, Curve, and Balancer remain RPC fallback;
  no approximate local math was promoted to exact.
- Sampled unprofitable amounts are not global proofs. Route/cache outcomes distinguish tested-
  amount rejection, search incompleteness, RPC failure, missing state, unsupported, and deferred
  routes; negative cache evidence is not marked safely rejected.
- Clean contiguous event coverage can confirm exact-block event-derived state canonical. The
  reproducible `npm run parity:events` command exposed and fixed a carry-forward bug. Log filters
  are bounded to 20 addresses and no more than three concurrent requests.
- Benchmark summaries retain stage-level RPC/resource evidence for failures, stale scans, and
  cancelled work. The replay smoke uses an isolated temporary database and requires both replay
  execution and complete ledger coverage; an exit code of zero alone is not a pass.
- Fork smoke logs and replay artifacts redact endpoint paths/credentials. A read-only security
  review of current changes reported no vulnerabilities. This scoped review is not Codex QA or a
  claim of universal security.

## Reproducible validation and runtime evidence

- TypeScript: `npm run typecheck` passed; `npm test -- --run`: **387 passed, 4 RPC-gated skipped**;
  `npm run build` passed; `git diff --check` passed.
- Foundry: through `/root/work/bin/heavy-run`, full unit + genuine mainnet-fork suite **53/53**
  (38 unit + 15 fork). Fork tests only transact on the local fork.
- Real quote parity: 32/32 exact at block `26576441`, for tested Uniswap V2, Sushi V2, and Uniswap
  V3 fee tiers 500/3000, both directions and four trade sizes. This sample is not universal proof.
- Event/state parity: 16 consecutive blocks `26576235`–`26576250`, two pools, 32/32 comparisons
  equal. This limited run does not establish universal protocol correctness.
- Public-RPC smoke: block `26576444`; 5 tokens, 57 discovered pools, 15 lender/token liquidity
  pairs. Twelve large full-route attempts reverted; one executable leg chain was quoted. No
  profitable full route was demonstrated.
- Anvil fork smoke: fork block `26576426`; Morpho and Balancer V3 repayment paths passed, expected
  minimum-profit revert occurred, and a genuine UniV2 round trip reverted for insufficient
  repayment. No profitable execution was demonstrated.
- Isolated replay on free dRPC: 3/3 replay commands completed in 316.527 s, but the fresh ledger
  reported **3 partial blocks and 0 successfully scanned**. The corrected smoke wrapper failed the
  coverage gate despite the replay CLI exit code 0.
- Revised PublicNode WebSocket watcher: no artifact or completion after more than 22 minutes;
  interrupted with SIGINT (exit 130). Head delivery and scan performance were not established.
- Live health endpoint was not rerun in this continuation. Earlier loopback endpoint evidence is
  historical only.

## Performance and readiness — FAILED / NOT READY

- Existing 120-head production-freshness evidence: 120 observed heads, 15 scans started, 0
  completed, one failed, 105 overload-dropped, all-started p95 **149,859 ms**, canonical-head
  coverage **0%**. The FAST-only revision has **not** passed a new 120-head acceptance run.
- Earlier short HTTP watch diagnostic: startup hydration 116.642 s, both started scans stale,
  0/2 completed, all-started p95 100.891 s. Event backfill returned HTTP 403; route screening
  accounted for 73.299 s (717 logical / 440 network requests).
- Cross-block three-route profile: 24.7–30.1 s per scan across two distinct blocks; all three
  routes incomplete. This is diagnostic only.
- Required targets remain unchanged: discovery/verification p95 <8 s, canonical-head coverage
  >=95%, detection <=1 s where independently measurable, local evaluation 1–3 s, focused
  verification <=2 s, no stale publication, no unbounded queues, and no material local/on-chain
  mismatch.
- **FAST performance: FAILED/unproven. Full-universe performance: FAILED/not ready. Research
  deployment: NOT READY.** No profitability or deployment readiness is claimed.

## Complete future backlog

1. Implement independently scheduled, bounded DEEP research and periodic reconciliation workers
   with explicit RPC budgets/priorities that cannot consume FAST-path capacity. Move periodic
   pool-state reconciliation out of the time-critical scan while preserving conservative
   invalidation and verified canonical snapshots.
2. Measure the actual watcher path across distinct consecutive blocks; diagnose startup
   hydration, event acquisition, canonicality, state reconciliation, valuation, local math,
   optimization, candidate verification, persistence, logging, event-loop delay, CPU/memory, and
   post-scan simulation. Count logical calls, network requests, HTTP batches, Multicall subcalls,
   cache hits/misses, retries and provider errors for failed/stale/deferred scans too.
3. Only after measured architectural corrections, run the mandatory >=120 consecutive canonical
   head benchmark with normal freshness/drift and the approved route universe. Report FAST,
   DEEP, full-universe, ingestion, verification, reconciliation, startup, and simulation gates
   independently. Do not alter freshness, coverage denominators, loan optimization, or route
   coverage to manufacture a pass.
4. Re-run live loopback health readiness smoke and validate that liveness is not confused with
   FAST/DEEP/full-universe readiness. Validate long-horizon no-look-ahead historical replay with
   archive data and explicit gap accounting.
5. Extend reproducible state/quote parity to additional pools, tiers, directions, sizes, Mint/Burn
   transitions and canonical windows where feasible. Preserve RPC fallback until exact deployed
   protocol behavior is independently validated.
6. Preserve independent lender optimization, actual liquidity/fees, exact integer arithmetic,
   uncapped default research, and 10M/100M+ research capability. Validate gas, priority-fee,
   builder-payment and net-profit accounting; retain realized profit = 0.
7. Demonstrate a genuine profitable full-route execution on an isolated fork only if a real
   opportunity occurs; do not use synthetic fixtures as market evidence.
8. Complete independent Codex QA of the entire project when available. Do not claim it occurred.
9. Keep VPS deployment and 30-day observation future-only. Expand networks/protocols only after
   verified state/math and performance gates. Flashbots execution remains future and requires
   separate approval and successful research/security gates.

Final response format requested by the task:
`flashloan-arbitrage HEAD: <full 40-character SHA>`
`agent-memory HEAD: <full 40-character SHA from finalize output>`
`validation: <passed/failed — concise factual summary including performance failure>`
