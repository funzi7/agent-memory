# paywall-bot handoff — 2026-12-26 UTC (TheMarker real-time reliability deployed)

## Final repository, review and deployment state

- Project identity is exclusively `funzi7/paywall-bot`. Fetched `origin/main`, local `main`, and the final documented production head are **`7b5dbc2c35e21ebd1986d7f32311a975032683b1`**.
- PR **#126** (production-health remediation) merged as `c91d90e04115a44be4c8dc1958e709793f6e35a3` on 2026-12-26. PR **#127** (TheMarker real-time discovery and independent extraction lanes) had reviewed head `ace978503750d7fff0b96eaca5b1d448be81bfcd` and merged through the protected Merge Bot as `9ea24fb61a05d520694f9b17c685fed8b6d70897`. The review P2 on an RSS-selected URL losing Telegram body text under a verified same-UUID alias was fixed before merge.
- PR **#128** reconciled TODO/project-state/runbook/handoff with actual production acceptance. Its reviewed head `d73add235298c92ff8f0c70c48c5beccefbf1255` passed exact-head CI run **51954004632**, clean trusted Codex review, authoritative head check **160632583996** (Gate run **51954119820**), and Merge Bot run **51954337913**. It merged as final main `7b5dbc2c35e21ebd1986d7f32311a975032683b1`; post-merge CI run **51954406216** passed the full canonical suite.
- PR #127 exact-head CI **51948092043**, trusted review/check **160616251648**, Gate **51948932887**, Merge Bot **51948973294**, and post-merge CI **51949003038** all passed. Its merge tree was byte-identical to the reviewed head. No unresolved P1/P2 remained.
- This session made no Telegram post/owner DM, Telegraph create/edit, Backfill, paid API call, production workflow dispatch, or manual production-state edit. The production observations below were normal scheduled workflows; their state-only commits were made by the existing single writer.

## Current production truth

### First natural TheMarker cycle after PR #127

Scheduled Poll **51951832454** ran successfully on merge commit `9ea24fb61a05d520694f9b17c685fed8b6d70897`. It read 12 official-RSS and 14 Telegram identities, merged them to two candidates, and primed 42 bounded Telethon extraction-index entries. Trusted first-party timestamps proved both regular-news candidates were older than the 24-hour deadline:

- highlight UUID `000001a2-a8f5-dcd0-adbf-bcf5582e0000`, published `2026-12-25T03:59:07Z`, suppressed at admission;
- premium UUID `000001a2-a83a-df37-aff6-bbba8ce70000`, published `2026-12-25T04:15:24Z`, suppressed pre-network.

The run made zero provider article requests, burned zero retries, recorded zero errors/new permanent failures, performed no outage probe/parking, and published nothing. State-only commit `7cf04dbbadec9d83be0558786351de324e023593` left `last_poll_at=2026-12-26T13:05:59.752650Z`, zero deferred rows, 93 historical terminal rows, and no active extraction outage. The latest proven TheMarker publication remains Telegram message **1733**, through Jina at `2026-12-25T23:06:11.161117Z`. Because there was no eligible article, the <=120s/<=600s publication-latency targets and the first newly created Telegraph page remain physically unverified. A transient empty publication-reconciliation API response failed soft; Telethon discovery succeeded.

### First natural Tech Feed IL cycle after PR #127

Scheduled Poll **51953345162** (#1309), job **160629942227**, ran successfully on `7cf04dbbadec9d83be0558786351de324e023593`. It saw 192 source rows, admitted three new Gadgety rows at retry zero, and read both official Telegram previews (Geektime 20, The Verifier 19; two channels readable, 29 linked articles). The pre-existing TGspot item tried direct (403), then Jina (200 but no trusted start/body), and advanced retry 2→3 under Tech's unchanged item-specific policy. There was no Tech source block, outage park, terminal failure, or publication-accounting change. Run totals were posted=0; day totals posted=17, deferred=25, terminal=0, errors=0. The old Geektime RSS 403 and TGspot extraction failure remain external and Tech-local. State-only commit `e85a84306efa6460c1e9d663e7026a9a947ea65b` changed only `state/techfeedil.json`; publication events, fingerprints, posted GUIDs and terminal rows did not change. This is physical tenant-isolation evidence.

## Deployed architecture and invariants

- Official TheMarker all-articles RSS and official Telegram discovery merge on strict canonical UUID identity. New publicly accessible discoveries no longer have a mandatory 30-minute first-seen delay. RSS polling is bounded at roughly 60 seconds in the persistent-loop design; scheduled Actions remains the actual owner today.
- Public and restricted work have independent queues. Public content prefers direct first-party extraction. Restricted content races only configured/authorized providers with bounded concurrency/deadlines and accepts the first result that passes identity, Hebrew, completeness, contamination and Telegraph validation. Publication is still one coordinated writer with send checkpointing and duplicate suppression.
- Provider routing persists bounded availability, latency, quota, `Retry-After`, cooldown and circuit-breaker evidence. Old retries cannot consume the fresh admission budget. Existing TheMarker systemic-outage parking remains retry-neutral and red in Health; Tech retains its separate publisher/item cooldown behavior.
- Trusted original publication times are immutable across rediscovery/retry. Deadlines are 6h market-close, 12h urgent market, 24h regular economic news, and 72h interviews/features/magazine. Freshness is checked before extraction and before send; expired rows are suppressed as neither published nor failed.
- Exact publication events, successful-send checkpoints, `last_post_at`/`last_poll_at`, rolling 24-hour Health and the PR #92 recovery/accounting semantics remain intact. Historical PR #92 recovery really succeeded: the prior e074 proof remains message 757 and the three false suppressions republished as messages 760/761/762.
- TheMarker's native Telegraph author header points to `https://t.me/demarkerpremium`; the original TheMarker URL remains exactly once in the footer attribution. Existing pages were not mass edited.
- `THEMARKER_RUNTIME_OWNER=actions` remains the only active owner. A systemd template, durable-loop design, ownership checks and rollback notes exist, but no suitable authorized VPS/credentials/connectivity or shared revocable Actions/VPS authority bridge was available. The checked-in service refuses activation; no VPS cutover is claimed.

## Provider/quality findings and discovery status

- The audited seven-day window ended `2026-12-26T07:07:33.137347Z`: 77 publications, 101 pipeline-failure events, and 12 terminal failures. Publications were one3ft 60, direct 12, Jina four, smry one. Failure events were 65 retry bumps, 12 terminals, five outage probes and 19 outage parks. No send/Telegraph/process-crash failure occurred.
- First-party inspection still found no complete authorized premium body in server HTML, JSON-LD, serialized page state, or a same-page referenced endpoint. Public/live shapes can be complete under their scoped gates. No teaser was accepted, no content floor was lowered, and no body is persisted in outage/discovery metadata.
- Live read-only acceptance returned 100 official-RSS rows, 98 strict identities/trusted dates, and no newly qualified provider. A three-fixture/18-result chain probe found the highlight incomplete. one3ft returned two premium bodies but lacked strong embedded identity for both; Jina/smry/archive results were incomplete, contaminated or unavailable. Identity and quality gates remain decisive.
- Deterministic zero-paid discovery uses bounded public metadata/directories, cache, provenance, maintenance and rate-limit checks, deterministic ranking, strict declarative manifests, `safe_http`, SSRF/DNS defenses and pre-probes. It downloads/executes no repository, installs no untrusted package and sends no article body to AI. The smoke found 28 maintained leads and approved zero. Empty/unavailable/rate-limited discovery is not success.
- OpenAI fallback is double-owner-gated and disabled. No API eligibility/credit assumption or paid call was made. PR #118's Claude scout design is architecturally superseded as the default but its historical draft remains open. ABurakk/adaptyteam paywall-expert was not integrated because it is a subscription-pricing skill, not extraction.
- Existing manifest guard, canary/promotion/demotion, independent multi-shape acceptance, 3 evaluations + 8 hours outage trigger, single-flight and 24-hour cooldown remain. No unqualified provider was activated. Issue #50 remains open as the runtime quality ledger even though reproduced malformed Jina media/talkback classes have structural fixes.

## Validation actually executed

- Final code head `ace978503750d7fff0b96eaca5b1d448be81bfcd`: `.venv/bin/python -m tests.test_message_format` passed; `.venv/bin/python -m unittest discover -v` passed **3,126 tests** in 237.668s; both compileall invocations passed; Node gate syntax and 21/21 tests passed; all 21 tracked workflow YAML files parsed; all four tracked CI shell scripts passed `bash -n`; secret guards and `git diff --check` passed.
- Independent focused regression passed 144/144 provider-lane, outage, starvation, real-time replay and tenant isolation tests. SHA-256 snapshots proved all tracked production state byte-identical across local diagnostics. Telegram/Telegraph write boundaries were mocked.
- Hosted PR #127 exact-head and post-merge results, the first natural TheMarker/Tech polls, PR #128 exact-head CI, trusted current-head review/Gate, Merge Bot, and final-main CI **51954406216** all passed. The only workflow annotation was GitHub's Node 20 action deprecation/forced Node 24 notice; it did not fail validation.

## Shared automation and preserved open work

- Shared exact-head/gate/CI Doctor fixes remain centralized in `funzi7/automation-core` PR **#60**, open and clean at `6b9a11c61450d168f68f2ab891a5d313b7f60841`. Do not reproduce them as consumer-local workarounds; synchronize consumers only through the canonical mechanism after that protected PR is merged and re-run PR #103 regressions.
- paywall-bot PR **#107** remains open/unstable at `fe8dfad82c77917936386e6d4b25f5fac54605f8`; draft PRs #116 and #118 remain open. Do not close unresolved CI Doctor evidence or bypass exact-head trusted review.

## DONE / pending physical validation / superseded

- **DONE:** PR #126 health/quality/provider remediation; PR #127 discovery, freshness, queue and provider-runtime architecture; strict same-UUID Telegram alias fix; full local and hosted validation; protected merges; natural TheMarker deadline-suppression acceptance; natural Tech isolation acceptance; current docs/handoff.
- **PENDING physical validation:** first naturally eligible TheMarker article after merge (discovery, extraction, duplicate prevention, publisher→discovery→validation→send p50/p95/max latency); first new Telegraph page's channel header/footer attribution; recovery from a real provider outage/quota exhaustion; any future VPS cutover. Do not dispatch a production Poll merely to manufacture these samples.
- **SUPERSEDED — owner-approved architecture:** mandatory 30-minute delay for public TheMarker discoveries; paid Claude/credential-dependent discovery as the default; any interpretation of “no candidate” as extraction success.

## Exact continuation instructions and risks

1. Let scheduled production traffic produce the first eligible sample. Verify the publisher timestamp, RSS vs Telegram discovery timestamp, chosen lane/provider, validation/send timestamps, canonical UUID deduplication, new Telegraph header link (`https://t.me/demarkerpremium`) and single footer source link. Record real latency; do not promise the target before measurement.
2. Continue to fail closed. one3ft 503, Jina access/quality/talkback, smry `no_body`, Wayback misses, Geektime RSS 403 and TGspot extraction can recur. Correct behavior is bounded provider evidence, retry-neutral parking when systemic, tenant-local policy when item/publisher-specific, red Health and no teaser publication.
3. Keep Actions as exclusive publisher until a reviewed shared authority bridge and an authorized VPS are physically available. Smoke single-writer ownership, durable restart recovery and rollback before any cutover.
4. Advance automation-core PR #60 and consumer sync only through their protected workflows. Reconcile PRs #107, #116, #118 and open CI Doctor/quality issues from current evidence; never mark an unresolved finding PASS.

Canonical repository records: `TODO.md`, `PROJECT_STATE.md`, `handoffs/CONTEXT.md`, `docs/themarker-realtime-lanes-20261226.md`, `docs/production-health-remediation-20261226.md`, README and the relevant TheMarker/Tech reliability and ADR documents.
