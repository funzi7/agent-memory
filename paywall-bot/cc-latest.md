# paywall-bot handoff — 2026-12-27 UTC (TheMarker VPS acceptance blocked safely)

## Final repository and review state

- Project identity is exclusively `funzi7/paywall-bot`. Fetched `origin/main`, local `main`, and the final project HEAD are **`ebeb6f611a6f1333211e1c263135c4b5263e522d`**.
- PRs **#129–#138** delivered the reviewed distributed authority fence, isolated VPS runtime, generation-2 transfer, exact startup recovery, shared maintenance locking, durable checkpoint ordering, caught pre-publication failure latch, and its release-harness regression fix. Final implementation main before documentation was `c9a621321c04cd2f8423fcbe7767eeebe70e9be2`.
- PR **#139** reconciled README, TODO, PROJECT_STATE, runbooks, ADR/acceptance evidence and the repository handoff with the actual failed-closed physical result. Its exact reviewed head was `6f233dfbaf4fe226f4deaada48009e358270e50e`; exact-head CI run **52100910141**, trusted current-head Codex review, and Gate run **52100910269** passed. Merge Bot merged it as final main `ebeb6f611a6f1333211e1c263135c4b5263e522d`; final-main CI run **52101268117** passed the full canonical suite.
- The intervening `22cb44cb6f1b9598ade266b05a5e951f6dbf61bc` commit is a normal scheduled Tech Feed IL state commit and was preserved. Tech Feed IL runtime, publication accounting and publisher cooldown semantics were not changed by the VPS work.
- This task made no artificial/duplicate production post, Telegraph create/edit, owner DM, Backfill run, paid API call, manual production-state edit or unsafe failover. All write boundaries were mocked in diagnostics/tests.

## Current ownership and deployment truth

- The reviewed authority manifest is generation 2: TheMarker `poll`, `state_sync`, `health`, `quality` and `runtime_ops` belong to the VPS; VPS Backfill is disabled. `THEMARKER_RUNTIME_OWNER=drain` has remained the Actions scheduler fence since `2026-12-27T07:42:17Z`. The environment variable does not grant VPS authority.
- Final strict-host-key SSH verification found every TheMarker service/timer/path inactive and disabled, `paywall-bot-themarker.service` dead with zero restarts, and `systemctl --failed` empty. Existing VPS co-tenant services remained healthy. There is deliberately **no active TheMarker writer**.
- Exact release `c9a621321c04cd2f8423fcbe7767eeebe70e9be2` remains installed, but active acceptance failed closed twice on remote authority observation. It is not a successful deployment. Do not restore Actions while generation 2 names VPS, and do not start the VPS against ambiguous state.
- The final project HEAD is newer only because of the preserved Tech state commit and documentation merge. A future deployment must still use the current exact reviewed `origin/main`, not reuse the installed older release by assumption.

## VPS capacity and retained limits

- The established `telegram-remote-sources` host was independently re-audited through the pinned key and strict host verification: one vCPU, 1,967 MiB RAM, 2,047 MiB swap and more than 26 GiB free disk.
- Across 1,060 ten-minute samples from Dec 20–27, minimum available memory was 762,388 KiB (about 744.5 MiB), peak ten-minute CPU was 73.76%, and the exceptional one-minute load peak was 6.41. No seven-day OOM/killed-process evidence was found.
- Retain `CPUQuota=20%`, `MemoryHigh=192M`, `MemoryMax=256M`, `TasksMax=32`, at most two simultaneous HTTP requests globally, at most one per provider, 60-second non-overlapping cycles, and no heavyweight browser. Market-hours throttling, sustained queue impact and any justification for 25% CPU or greater concurrency remain unverified.

## Physical shadow and provider qualification

- Exact shadow release `d40011703c49dab7288ab11288e2703b561bed2f` passed 84 on-host release tests with five skips. Telethon connected and two natural cycles completed in 2.189s and 2.076s trigger-to-observer, with zero restarts and no production-state/publication write.
- The VPS provider diagnostic evaluated three public controls across 24 catalog rows. Twelve candidates were permission-restricted, three required authentication and nine required a browser; therefore zero candidate article requests were authorized. First-party controls returned HTTP 200 in 0.247–0.267s but were access-restricted.
- Lazy.bd, ReplyNodes, RedSEO, Markdown.new, Microlink, Firecrawl, ArticleXtractor and other documented candidates remain disabled or shadow-only. No provider was qualified or promoted, no downloaded repository was executed, and no article body was sent to an AI service. The optional OpenAI fallback remains disabled and no paid API call was authorized.
- A natural public-looking article discovered at `2026-12-27T09:47:57Z` failed closed: direct returned 88 characters, Jina 403, one3ft 503 and smry `no_body`. Discovery-to-extraction start was 11.63s and outage confirmation 33.20s. This is useful outage telemetry, not delivery acceptance.

## Active attempts and state evidence

- First exact `c9a621...` active start began `2026-12-27T11:01:28Z`. Discovery merged 32 RSS and 13 Telegram rows into 24 identities and recorded four discoveries. A representative premium probe correctly skipped direct; Jina HTTP 200 was rejected for talkback contamination; Wayback timed out then returned 404. Remote authority failed at `11:02:46Z`, before any Telegraph, Telegram or owner-DM request. PR #137's sticky latch proved the failure pre-publication and safely returned `rss`/`startup` to pending.
- After three read-only authority probes succeeded, the second exact start began at `11:05:16Z`; Telethon connected at `11:05:39Z`. The first guarded wake exhausted bounded remote checks and refused at `11:05:51Z` with `shared poll authority lost`, before Poll/provider traffic. A later read-only `git ls-remote` succeeded in 2.522s at the same SHA, supporting transient authority unavailability rather than revocation. Fail-closed behavior was nevertheless required.
- Cleanup completed with all TheMarker units disabled/inactive and no failed services. No Telegraph creation, Telegram send/acknowledgement, owner DM or maintenance writer ran during either attempt.
- Preserved private VPS `themarker.json` SHA-256 is `ec3b07af1fbe6e6a4243ec490a5b5d488d1cf64748c31912ad74c80099b7b1a7`: last poll `2026-12-27T09:50:43.972452Z`, last post `2026-12-27T05:06:52.559778Z`, 22 deferred rows, 97 terminal rows, 976 publication events and an active extraction outage. Publication-proof digest remains `c4d4fbcf4479006223a7b48e42ec8d5d0d201dc6baaf9295fc4618e493c38bfb`; latest proven send is Telegram message **1734** through Jina.
- The private trigger journal is checkpointed to that private state with pending `rss` and `startup`, empty `in_flight`, and no maintenance in flight. Do not delete or reset it.
- Tracked main TheMarker state remains the earlier `15500de...` snapshot: 13 deferred, 97 terminal and no active outage. Never conflate it with the newer private checkpoint. The private discovery-only checkpoint was produced by reviewed runtime code, not a manual edit, but it was not mirrored after the failed Poll and must be reconciled before any authority transfer.

## Architecture and preserved invariants

- Official TheMarker RSS and Telegram discovery merge by strict canonical UUID. Public and restricted queues are independent; public work is not starved by restricted backlog. Providers are bounded and ranked by verified availability/latency/quality/quota state. Publication remains one coordinated writer with durable successful-send checkpointing and duplicate suppression.
- Distributed authority is the reviewed remote-main manifest, not an environment variable, local owner record or `flock`. Every state/Telegram/Telegraph/GitHub write rechecks generation, exact code identity and capability. Remote unavailability, stale generation, owner change or ambiguous delivery fails closed. There is no unsafe automatic failover.
- Trusted publication clocks and 6h/12h/24h/72h freshness classes remain immutable across rediscovery. Expired work is suppressed as neither publication nor failure. Existing systemic outage parking is retry-neutral and RED in Health.
- PR #92 publication truth, successful-send checkpointing, exact rolling 24-hour Health, distinct `last_post_at`/`last_poll_at`, terminal/deferred semantics and source-aware alerts remain intact. The historical recovery really published messages 760/761/762; message 757 remains valid historical proof.
- TheMarker Telegraph author header links to `https://t.me/demarkerpremium`; the original TheMarker URL remains exactly once in footer attribution. No existing production Telegraph page was mass edited.
- Tech Feed IL is isolated from TheMarker authority/outage policy and retains its existing writer, freshness, publication and publisher-cooldown behavior.

## Validation actually executed

- Final documentation branch local validation: message-format suite passed; `unittest discover -v` discovered 3,224 tests, with 3,221 passed, one skipped and the same two PRoot-only private-cache ownership tests reporting `authority_cache_unsafe`. Both compileall commands, Node syntax and 21/21 Gate tests, all 23 tracked workflow YAML parses, all nine tracked shell `bash -n` checks, `git diff --check`, and tracked-state SHA-256 invariance passed.
- Hosted exact-head PR #139 CI **52100910141** passed the complete suite in the supported runner, including the ownership tests; trusted Codex current-head review returned no findings and Gate **52100910269** passed. Merge Bot completed, and final-main CI **52101268117** passed on exact project HEAD `ebeb6f611a6f1333211e1c263135c4b5263e522d`.
- Earlier exact-head/final-main CI and clean trusted review/Gate passed through PRs #137/#138. Shadow/on-host release tests passed. Physical active acceptance did not pass: no provider qualified, no VPS publication occurred, natural article-to-Telegram latency remains unverified, and sustained market-hours resource impact remains unverified.

## Current result and continuation

Status is **safe but failed/blocked**, not deployed:

1. Keep Actions in `drain` and all VPS units stopped. Do not use an environment-only failover and do not erase the private state/journal.
2. Reconcile the retained private checkpoint with tracked/destination publication evidence through a reviewed state path. Prove stable remote authority reads from both runtime identities and deploy only the current exact reviewed main.
3. If VPS active deployment continues, retain conservative limits, pass local active health without masking the extraction outage, then observe a naturally eligible article end to end. Record original publication, source appearance, discovery, extraction, validation, Telegraph and Telegram acknowledgement times. An empty interval is not acceptance.
4. If VPS deployment is abandoned, first reconcile private state and destination evidence, then land a reviewed higher authority generation returning capabilities to Actions; only after exact-head CI/review may the scheduler variable leave `drain`.
5. Keep all unqualified providers disabled/shadow-only and fail closed on incomplete, contaminated or identity-weak content. No candidate and an empty natural interval are not PASS.

Canonical current records: `TODO.md`, `PROJECT_STATE.md`, `README.md`, `handoffs/CONTEXT.md`, `deploy/README.md`, `docs/themarker-vps-fenced-runtime-20261227.md`, `docs/themarker-realtime-lanes-20261226.md`, and `docs/production-health-remediation-20261226.md` at project HEAD `ebeb6f611a6f1333211e1c263135c4b5263e522d`.

Open unrelated/shared work remains preserved: paywall-bot PR #107 is open/unstable, #116 and #118 remain conflicting drafts, Issue #50 and existing CI Doctor issues remain open. Do not bypass their unresolved gates or recreate shared automation fixes locally.
