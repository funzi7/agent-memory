# paywall-bot handoff — 2026-12-26 UTC (production health remediation, PR #126)

## Final repository and review state

- Project: `funzi7/paywall-bot` only. Branch `fix/production-health-remediation-20261226` is pushed at
  **`58f83ebca11c104668fc482403c63c3f68a25a8e`**.
- PR **#126** targets `main`, is open and not a draft, carries `no-automerge`, is cleanly mergeable, and is **not
  merged**. Fetched `origin/main` remained `771709c779b688c6287c816a6a147d3e6400e9b7` at final verification.
- Exact-head hosted CI passed: `test-message-format`, run **51924699139**. The trusted current-head review passed:
  `check-codex-status` run/check **160541635111** and rerun Codex gate evaluator **51924697257** / job
  **160541503067**, all on `58f83ebca11c104668fc482403c63c3f68a25a8e`.
- A prior gate attempt exposed a real P2 about treating the logical `one3ft` family as a DNS suffix. The final head
  separates logical failure families from exact transport authority, includes the regression, and the stale review
  thread was resolved only after that fix was pushed. The final trusted gate rerun is green.
- No production workflow was dispatched, no Telegram message/owner DM was sent, no Telegraph page was
  created/edited, no Backfill ran, and no production state was manually edited. Nothing in this handoff claims
  deployment: all PR #126 behavior remains unmerged.

## Production audit evidence (read only)

The exact observed TheMarker window ended `2026-12-26T07:07:33.137347Z`:

- **77 publications**, **101 pipeline-failure events**, **12 terminal failures**.
- Publications: one3ft 60, direct 12, Jina four, smry one; 42 were premium.
- Failure events: 65 retry bumps, 12 terminal, five outage probes, 19 outage parks. There was no send,
  Telegraph, or process-crash failure in this slice.
- one3ft: 154 attempts, 73 HTTP 503 and 81 HTTP 200; 60 complete publications and 21 partial results.
- Jina: 143 attempts, one 401, seven 403, 135 HTTP 200; 60 premium talkback-contaminated, 62 short, nine too few
  paragraphs, and four complete publications.
- smry: 140 HTTP 200 responses; 136 had no body, three had two paragraphs, one produced a publication.
- Wayback: 71 no-snapshot outcomes, seven partial, two 404, two 429.
- Direct: 126 normal premium skips, five 403, 35 partial, 12 publications.

Current TheMarker state at the audit point had `last_poll_at=2026-12-26T07:07:33.137347Z`, last successful
publication `2026-12-25T23:06:11Z` through Jina, zero active deferred rows, 93 historical terminal rows, and no
active extraction outage. The circuit breaker introduced earlier, the exact recovery identities, publication
events, successful-send checkpointing, and PR #92 exact rolling-24-hour Health/accounting semantics were preserved.

Latest inspected production runs were TheMarker Poll **51913241546**, Provider Canary **51913360616**, Quality
Monitor **51913360555**, Tech Poll **51920919305**, Guardian **51911491067**, and Tech Source Health
**51891782403**. GitHub Actions success was not treated as application health; state and decoded logs were the
evidence.

First-party inspection still found no complete authorized premium body in server HTML, JSON-LD, serialized page
state, or a page-referenced endpoint. Public/live shapes can contain complete material and remain under their scoped
validation. No teaser was accepted and no completeness threshold was weakened. No newly discovered authorized,
complete, reliable free extraction provider passed admission.

## What PR #126 changes

### TheMarker quality and provider handling

- Issue #50's malformed Jina image/video Markdown is filtered structurally, including titled and nested-alt
  wrappers, without dropping a valid same-block lede. An ordinary editorial mention of “Cloudflare Ray ID” is no
  longer mistaken for an interstitial; only interstitial-shaped headings trigger publisher parking.
- Provider discovery is deterministic and zero-paid-AI: public repository/directory metadata can yield bounded,
  deduplicated, cached, provenance-bearing leads, but unapproved leads remain metadata only. The live read-only
  smoke made three searches plus one directory request, produced 28 maintained deduplicated leads, and approved
  zero. “No candidate” is not reported as extraction success.
- No repository is downloaded/executed, no untrusted package is installed, and no article body goes to an AI
  service. Anthropic/OpenAI credentials are unnecessary for the free path. The conditional paid OpenAI path was not
  needed, was not enabled, and no paid request, credit, or subscription assumption was made. ABurakk/adaptyteam
  paywall-expert was correctly rejected as a subscription-pricing skill, not an extractor.
- Candidate manifests retain strict sanitization, `safe_http`, SSRF/DNS checks, identity validation, pre-probe,
  latency limits, canary/promotion/demotion, single-flight, three-evaluations-plus-eight-hours outage trigger, and
  24-hour cooldown. Redirects are constrained to exact reviewed endpoint hosts; only the configured
  `www.removepaywall.com`/apex pair is allowed. A declared logical failure domain must match the expected family
  before any request. Manual probing stops that candidate after its first 429/451 while later candidate names can
  continue.
- Telegraph final-tree and serialization validation failures are content rejects and block promotion, including
  legacy structured `telegraph_dry_run` reason forms. No source body is persisted in discovery/outage metadata.
- PR #118's paid Claude scout architecture is **SUPERSEDED architecturally** by the free deterministic path but the
  historical draft PR remains untouched and open.

### Tech Feed IL and runtime operations

- Every configured publisher was rechecked for discovery separately from extraction. Walla's current official feed
  and page shape are supported. The parser iterates summary candidates in priority order, requires a structurally
  proven descendant body, and confines fallback hero/caption data to that verified body; current and legacy
  decoy-first fixtures prevent a summary card from hiding or contaminating the real article. Explicit `og:image`
  remains authoritative.
- N12 category discovery accepts the exact known inert Radware bootstrap while a same-script challenge marker still
  blocks. Direct 401/403 plus a true Jina Cloudflare interstitial uses the existing per-publisher cooldown with zero
  retry burn. Generic incomplete articles remain item-specific. Gadgety and The Verifier feed bodies were not
  promoted as unproven shortcuts. HWzone, TGspot and other tenant policies, freshness tiers, relevance filtering,
  attribution, deduplication, native-Telegram rules, publication accounting, and Telegraph channel-author behavior
  remain unchanged.
- Current official read-only evidence: Walla's direct feed returned 30 current rows; N12 category discovery returned
  18 trusted rows. Telegram/Telegraph authentication checks passed in the inspected Source Health run. Guardian was
  healthy and quiet. No test message was published.

### Shared automation-core

- Shared gate/CI Doctor defects were fixed centrally in `funzi7/automation-core`, not worked around in this
  consumer. PR **#60**, branch `fix/exact-head-and-ci-doctor-20261226`, is open, unmerged, cleanly mergeable,
  `no-automerge`, and pushed at **`6b9a11c61450d168f68f2ab891a5d313b7f60841`**. Exact hosted validation and
  trusted `check-codex-status` are green.
- The central changes cover edited-summary trusted evidence, completed-unresolved precedence, strict-sync review
  bypasses, and CI Doctor filtering for jobs that never started application work. Canonical consumer synchronization
  remains pending until the central PR is authorized and merged.
- paywall-bot PR #107 remains open and unstable at `fe8dfad82c77917936386e6d4b25f5fac54605f8`; it was not
  falsely declared fixed or closed. Draft PR #116 remains open at `1d7881d3b3d4c28c506d39d95c34959fc2249425`.
  Draft PR #118 remains open at `6a75604c7e2f2b30bcdc38ba35210f67d4895d4b`. Open CI Doctor evidence was
  preserved rather than closed when application steps had not run.

## Validation actually executed

Final `58f83ebca11c104668fc482403c63c3f68a25a8e` tree:

- `.venv/bin/python -m tests.test_message_format` — passed.
- `.venv/bin/python -m unittest discover -v` — **2,995 tests passed** in 222.721 seconds.
- `.venv/bin/python -m compileall -q .` — passed.
- `.venv/bin/python -m compileall core sites tests` — passed.
- `node --check tools/codex_gate_logic.js` — passed.
- `node --test tests/test_codex_gate_logic.js` — 21/21 passed.
- All 21 tracked workflow YAML files parsed; all four tracked CI shell scripts passed `bash -n`.
- `scripts/secret_guard.py --tree` and `scripts/secret_guard.py --range origin/main..HEAD` — clean.
- `git diff --check` — passed.
- Tracked `state/` stayed byte-identical across tests and `git diff --exit-code origin/main -- state` passed.
- Focused affected-area suites and independent reviews exercised Walla decoy ordering/media, N12 challenge edges,
  Jina interstitial/editorial text, provider host/family isolation, rate limits, canary validation, malformed
  manifests, and outage behavior. No unresolved P1/P2 remained on the final reviewed head.
- Hosted exact-head results: CI run **51924699139** passed; trusted status **160541635111** passed; gate rerun
  **51924697257** passed.

## DONE / PENDING / SUPERSEDED

- **DONE in the unmerged branch:** current evidence audit; genuine Walla/N12/Jina parser and classification fixes;
  bounded deterministic discovery; provider security/rate-limit/canary fixes; regression coverage; production,
  project-state, TODO, README, ADR/reliability and handoff documentation; exact-head CI and trusted review.
- **PENDING:** owner-authorized merge of PR #126 and automation-core PR #60; canonical consumer sync after #60;
  ordinary post-merge observation. No merge or deployment occurred in this task.
- **SUPERSEDED:** the paid-Claude/credential-dependent scout design as the discovery default and any claim that a
  missing candidate is a provider success. Paid OpenAI remains conditional, disabled, and unnecessary unless a
  later owner-authorized decision changes the architecture.

## Exact continuation instructions and remaining risks

1. Do not merge automatically. Re-read exact PR heads, checks and unresolved threads before an owner-authorized
   merge. PR #126 must remain at `58f83ebca11c104668fc482403c63c3f68a25a8e`; automation-core PR #60 at
   `6b9a11c61450d168f68f2ab891a5d313b7f60841` unless a reviewed follow-up deliberately advances them.
2. Merge central automation through its normal protected workflow first when authorized, then synchronize consumers
   only through the canonical mechanism and rerun PR #103 regressions. Do not close PR #107 or CI Doctor findings
   without current evidence.
3. After PR #126 is authorized and merged, let normal scheduled polls be the first production application. Verify
   Walla and N12 discovery/extraction independently, the first challenged Tech publisher cooldown/recovery, the next
   Jina quality-monitor result, the first deterministic scout run and its honest no-candidate semantics, and normal
   Guardian/Health quietness. Never dispatch a duplicate production poll as a smoke test.
4. Provider availability remains external and volatile: one3ft 503s, Jina access/quality, smry `no_body`, and
   Wayback misses can recur. The correct result is outage parking/retry neutrality and red health, not lower quality
   gates or fabricated completeness. A future candidate still must pass the existing independent multi-shape canary
   thresholds before promotion.
5. Issue #50 remains open as the runtime-quality ledger even though its reproduced malformed Jina media class has
   a structural fix. Continue observing real post-merge output before declaring the broad quality issue closed.

Canonical repository records: `TODO.md`, `PROJECT_STATE.md`, `handoffs/CONTEXT.md`,
`docs/production-health-remediation-20261226.md`, and the relevant TheMarker/Tech reliability documents.
