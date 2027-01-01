# Current handoff — Instant View follow-up and production blockers (2027-01-01 08:44 UTC)

## Verified repository and PR state

- Project identity is only `funzi7/paywall-bot`.
- Current `origin/main` and local `main` are the same exact HEAD:
  `29d5b837c4df9963482921a20469ad27a056b42a`. The project worktree is clean.
- Existing PR #149 was already merged by protected Merge Bot at
  `2d6d16a30e121e441e78d180ec8625912b8fd937` (reviewed branch head
  `fece8dbad11ea50a92a3b087519f8674e9fd8fe9`). Its trusted exact-head CI and
  review passed; the Tech bot-token environment mismatch was corrected there.
- Evidence exposed a separate observer bug: bot-auth Telegram reads returned
  `WebPageEmpty` even for Tech message 3060, previously observed with a
  `cached_page` through a user-session diagnostic. Treating this as pending or
  no-IV was not a valid user-visible verdict. PR #152 changed
  `WebPageEmpty` and context-free `WebPageNotModified` to
  `inspection_unavailable` with unknown booleans, while keeping `WebPagePending`
  distinct and preserving true `WebPage`/no-cached-page as `preview_no_iv`.
  PR #152 merged as `732aee67b41572707946bdcbb1de1f2f827a232b`.
- PR #152 exact-head CI run `53112747471` passed; trusted Codex review on exact
  head `274f9f18563c265048ce445cff9cb32dd2797a4d` said “Didn't find any major
  issues”; Gate run `53112961326` logged
  `current_head_signal_no_active_findings`; Merge Bot merged through policy.
- PR #154 reconciled project docs to actual post-merge evidence. Exact-head CI
  `53114259031` passed on `537e04ec5829a6befea3132aac55cb244db07517`; trusted
  review said no major issues on that exact head; manual exact PR Gate
  `53114493014` passed and logged `current_head_signal_no_active_findings`;
  Merge Bot run `53114532741` completed successfully and merged as final HEAD
  `29d5b837c4df9963482921a20469ad27a056b42a`.
- Final-main CI run `53114534121` passed on `29d5b837c4df9963482921a20469ad27a056b42a`.
  No task changes were pushed directly to `main`; both follow-ups used normal
  branches, exact-head review/CI/Gate and protected Merge Bot.

## Physical production evidence and limits

- Read-only post-#152 inspection workflow run `53113209099` (TheMarker) queried
  message IDs 1791, 1828, 1829 and 1830. IDs 1791/1828 returned
  `telegram_web_page_empty`, status `unavailable`, with preview/cached-page
  booleans unknown. IDs 1829/1830 returned `message_missing`; this cannot
  distinguish never delivered from later deleted and does not settle the
  ambiguous send. Run `53113205629` (Tech Feed IL) queried 3060/3083/3129; all
  returned the same unavailable-to-this-observer result. Both workflows exited
  2 by design because requested inspection was unavailable/missing. No current
  IV availability is established for either tenant.
- TheMarker mirrored state still has poll `2026-12-29T15:02:55.467430Z`, last
  acknowledged publication message 1828 at `2026-12-29T12:00:46.379998Z`, 3
  deferred and 111 terminal rows. Independent read-only VPS audit identified
  fail-closed exit 78 at 15:04:45 UTC after a Telegram `TimedOut` send at
  15:04:38.821 UTC. The private journal retains an in-flight RSS trigger and
  a pending trigger; private state has 5 deferred rows vs 3 mirrored. The
  timeout lacks durable receipt proof. Generation 2 and Actions drain remain
  in effect. Do not restart, sync, clear the journal, reconcile by guess, or
  replay; do not deploy while destination/checkpoint ambiguity remains.
- VPS Health unit was failed; monitor timer was active/elapsed without a next
  firing (`OnBootSec` and `OnUnitActiveSec`, no `OnActiveSec`). Pre-outage
  cgroup memory peak was 193,662,976 bytes below `MemoryHigh=201,326,592`;
  there is no post-exit resource measurement. Runtime/monitor recovery and
  production acceptance remain FAILED/BLOCKED, not a successful deployment.
- Tech Poll `53112486993` completed before #152 merged: 2 official Telegram
  sources read; six natural articles posted; 3 bumped, 1 permanent failure;
  latest successful acknowledgement was message 3135 at
  `2027-01-01T08:24:17.389743Z`, poll checkpoint at 08:24:28Z. This confirms a
  normal Tech publishing cycle, but it used pre-#152 observer code, so it is
  not post-fix IV telemetry. Wait for a natural post-fix poll; do not send a
  test publication.
- No artificial Telegram post/DM, existing-message edit/delete/repost,
  Telegraph create/edit, Backfill, manual production-state edit, TheMarker
  Poll dispatch, or VPS deployment occurred. Scheduled Tech production polling
  continued normally.

## Validation actually completed

- `.venv/bin/python -m tests.test_message_format` passed.
- `.venv/bin/python -m unittest discover -v`: 3,316 passed, 3 skipped.
- `.venv/bin/python -m compileall -q .` and `-m compileall core sites tests`
  passed; 24 tracked workflow YAML files parsed; `bash -n` passed for all 9
  tracked shell scripts; Node `--check` passed and `--test` passed 21/21;
  `git diff --check` passed.
- All tracked state SHA-256 values were identical before and after tests.
  Both exact-head hosted CI runs passed, and final-main CI passed on the final
  SHA above. No unsupported provider or IV success was claimed.

## Exact continuation

1. Keep TheMarker stopped/drained under generation 2 while the in-flight send
   is ambiguous. Use only conclusive authenticated read-only destination and
   receipt evidence plus reviewed controlled reconciliation; fail closed if
   the outcome cannot be proven. Preserve private checkpoint and journal.
2. Do not repair existing Telegram/Telegraph objects. `WebPageEmpty` is
   unavailable to this bot observer, not a no-IV verdict. Do not infer IV from
   a Telegraph URL or an API acknowledgement.
3. Observe the first natural Tech poll after #152 and record IV statuses. For
   TheMarker, first resolve safe runtime ownership/delivery state and monitor
   first-fire recovery through approved review/deployment gates. No natural
   TheMarker publication/latency acceptance is currently available.
4. Project main is `29d5b837c4df9963482921a20469ad27a056b42a`; final-main CI
   passed. No further project commit is needed for this handoff. Agent-memory
   must only be finalized with `/root/work/bin/agent-memory-finalize`; preserve
   unrelated dirty memory files/directories.

---

# Historical handoff checkpoint — Telegram Instant View investigation (2026-12-29)

## Verified task state

- Project is exclusively `funzi7/paywall-bot`.
- Task branch: `fix/telegram-instant-view-verification-20261229`.
- Final pushed project HEAD: `e17d87112d394a48a2bb85d2e6c67aedc0c82869`.
- PR #149 is open, not merged, targeting `main`:
  https://github.com/funzi7/paywall-bot/pull/149
- Exact-head CI run `52458943493` and Codex Gate run `52458943603` both
  terminated before a runner was assigned. Their job annotations say, “The
  job was not started because an Actions budget is preventing further use.”
  Both had runner ID 0 and no execution steps. This is an external budget
  blocker, not a passing check and not evidence that the tests failed. Do not
  bypass it. Trusted review, protected merge, deployment, physical bot-auth
  inspection and natural follow-up remain unverified.
- The follow-up Codex Auto-Fix workflow run `52459101946` also failed before
  starting its archive job for the same Actions-budget reason; it made no
  branch change. PR head remains `e17d87112d394a48a2bb85d2e6c67aedc0c82869`.
- No production Telegram message or Telegraph page was created, edited,
  deleted, or reposted. No production deployment was claimed.

## Production evidence and diagnosis

- Read-only VPS state at fetched commit
  `de20cf562de4d4843abb21c9d1b3978ae068622a` reported latest poll
  `2026-12-29T05:36:41.569812Z`; latest publication remained Telegram message
  1816 at `2026-12-29T04:24:22.989512Z`. Direct systemd read-only inspection at
  05:28 found PID 869863 active with `NRestarts=0`. No later direct systemd
  observation was made.
- Message 1791 (Dec 28 12:12 UTC) had a Telegram preview pointing to the exact
  existing Telegraph URL from its successful-publication event, but no
  `cached_page` around 17 hours later. The existing Telegraph endpoint
  returned HTTP 200 to a read-only HEAD request. This is a real Telegram IV
  absence, not a missing preview or wrong target.
- A small metadata-only sample found `cached_page` on 5/12 TheMarker and 3/6
  Tech Feed IL posts. No-IV results occurred before and after Dec 28. This
  does not establish a channel-wide count, owner-reported ~99% baseline, or a
  single deployment change point.
- The fetched Tech Feed IL ledger had 35 `inspection_unavailable`, 62
  unchecked `pending`, and 3 `not_applicable`; these are not proven missing-IV
  results. The Tech poll workflow lacked `TELEGRAM_API_ID` and
  `TELEGRAM_API_HASH`, while the previous inspector required user-session
  credentials. The fix uses each tenant's existing bot token with a fresh
  ephemeral Telethon `MemorySession`. Tech Actions must never receive or open
  TheMarker's long-lived VPS `TELETHON_SESSION_STRING`.
- Telegram metadata showed a missing server-generated `cached_page`. The
  documented edit/preview APIs do not force IV generation; an edit ack is not
  proof. No safe edit was justified. There is deliberately no automatic edit,
  delete, repost, duplicate Telegraph page, or fake IV success.

## Implementation and local validation

- Added bounded post-poll verification for both tenants. It checks existing
  Telegram message ID, resolved peer and exact Telegraph destination, and
  distinguishes IV present, preview/no IV, pending/no preview, mismatch and
  unavailable. Rechecks are capped at five per poll, spaced by 20 minutes,
  limited to 48 hours, and honor bounded Retry-After. TheMarker uses a
  separate `iv_verification` map seeded only from exact successful
  `publication_events`; Tech publication ledger/accounting remains intact.
- Added the body-free owner-only read-only inspection CLI/workflow; fixed the
  Telegraph doctor to resolve environment-configured channels; updated both
  tenants and the Tech Poll's bot-auth configuration. Article content,
  extraction, quality floors, titles, publication accounting and sends were
  not changed.
- Local full suite after fetched state commits: 3,310 tests passed, 3 skipped.
  `tests.test_message_format`, compileall, 24 workflow YAML parses, tracked
  shell `bash -n`, all 21 Codex Gate Node tests and `git diff --check` passed.
  Tracked production state was unchanged by tests. Physical bot-auth
  inspection could not yet run because the diagnostic workflow is available
  only on protected `main` and the PR is not merged.

## Exact continuation

1. Keep PR #149 open and do not merge while Actions budget blocks exact-head
   CI/Gate. Resolve the budget through the repository owner/admin's normal
   process, then verify CI and trusted current-head review on the exact pushed
   SHA. Address any real P1/P2 and rerun all checks.
2. Merge only via the repository's protected Merge Bot after green exact-head
   CI and trusted review. Do not create Telegram or Telegraph writes.
3. Once merged, dispatch the read-only Instant View inspection workflow for
   known-good and known-missing-IV controls in both channels. Record actual
   bot-auth result and exact `cached_page` outcomes, then verify first
   post-merge poll telemetry and natural follow-up for message 1791. Do not
   claim production remediation or guaranteed IV generation.
4. Update this memory only after actual merge/CI/physical evidence and finalize
   via `/root/work/bin/agent-memory-finalize`.

---

# paywall-bot handoff — 2026-12-28 UTC (TheMarker VPS recovered)

## Final repository and review state

- Project identity is exclusively `funzi7/paywall-bot`.
- PR #146 merged the autonomous authority-cache/runtime recovery as
  `796f36a5567d161e22884d077061c9eef25fadd0`; its reviewed head was
  `c8e16615a80a20f3382c7dfa08d24e9b7eb998c5`.
- The first install-only invocation of #146 failed closed before any unit or
  state mutation because the quoted remote installer lacked one `esac`. PR
  #147 added the missing branch terminator plus exact embedded-heredoc syntax
  coverage and merged as `17447924d1754b590191d2fe2bd09618a2c2eb69`; reviewed
  head `4f3a744f03172733b2bad170b859dbef096dab72`.
- PR #148 recorded the physical acceptance, resolved all independent P2
  documentation findings and merged through the protected Merge Bot as
  `099cefeba4bc72c806f21f6ac05911ac184b2286`; reviewed head
  `ce635db5c419bbcc26f64b7a9a8d04469ad5e165`.
- Current project main at this handoff cutoff is
  `0dd8e396c057e339e55d99c081d1ac8c902c2f06`, a normal fenced state-sync
  descendant of #148. State-validation run `52240096602` passed. The exact
  deployed code-bearing release remains `17447924...`; state/docs descendants
  were not needlessly redeployed.

## Active authority and runtime

- Reviewed authority generation 2 assigns TheMarker `poll`, `state_sync`,
  `health`, `quality` and `runtime_ops` to VPS; Backfill is disabled. Repository
  variable `THEMARKER_RUNTIME_OWNER=drain`, so Actions is not a competing
  writer.
- `/opt/paywall-bot/current` points to exact release `17447924...`.
  `paywall-bot-themarker.service` is active as PID 869863 with `NRestarts=0`.
  Maintenance and health/monitor/daily-health/authority-compaction scheduling
  are enabled. RSS and Telegram discovery are healthy, extraction outage is
  inactive, and the recovery backlog reached zero ready rows. Four deferred
  rows remain on normal schedules and may become ready on later cycles; one was
  ready at the final `06:30:19Z` audit.
- A controlled restart stopped PID 860640 only after the publication in-flight
  set was empty. It retained one pending RSS trigger, waited for fenced
  maintenance, started PID 869863, completed a fresh poll/mirror and made no
  duplicate publication.
- The fixed runtime envelope remains `CPUQuota=20%`, `MemoryHigh=192M`,
  `MemoryMax=256M`, two global HTTP requests, one per provider, 60-second
  non-overlapping polls and no browser. Latest audits showed zero memory/OOM
  events, more than 26 GiB disk, 969 MiB host available RAM, and all four
  co-tenant services active.

## Confirmed root cause and compaction acceptance

- Live GitHub reads succeeded in about 2.5 seconds. The old authority hot path
  synchronously ran `git repack` after crossing the soft artifact threshold;
  that work exceeded the shared 12-second deadline at 20% CPU. The old service
  ultimately reached 387 scheduled restarts / 396 failed-result records before
  the fail-closed drain.
- The recovered architecture keeps fresh remote HEAD/generation/ancestry/cache
  verification at every protected write but moves repack/fsck/offline graph
  verification to separate bounded timers. It includes publisher priority,
  cross-role single-flight, a 60-second aggregate Git budget, process-group
  cleanup, restart-safe four-attempt backoff, cache-instance quarantine,
  cycle-sticky ambiguous-write fencing and conflict-safe state-sync retries.
- The inherited production-derived disposable copy first failed closed on two
  root-owned empty recognized `tmp_pack_*` artifacts and its legacy config.
  Only that fixture was normalized to the exact new-release root-owned config
  and those two recognized temp artifacts removed. Live caches were untouched.
- Normal physical fixture: 162 artifacts / 48,966,426 bytes to 3 / 19,747,103
  in 22.699 seconds, fsck and no-lazy-fetch full graph passed, 238/238 cgroup
  periods throttled.
- Interrupted fixture: durable `SELF_HEALING` attempt one, immediate termination
  with no surviving Git child, early `WAITING_EXTERNAL` observation with no
  second repack, then first post-15-minute run `RECOVERED` from 198 artifacts /
  19,841,844 bytes to 3 / 19,747,022 in 4.584 seconds. The isolated fixture and
  helper were removed afterward.

## Natural delivery and state continuity

- Existing one3ft recovered and delivered eleven natural queued articles:
  Telegram messages 1769–1779. Public read-only checks found each message once,
  message 1780 absent at the acceptance cutoff, and all eleven state receipt
  fingerprints distinct. These were normal production rows, never test posts.
- Latest acknowledgement remains message 1779 at
  `2026-12-28T05:46:25.950029Z`. The capped state contains 1,000 publication
  events, four deferred rows and 99 terminal rows. Two new terminals followed
  healthy-provider article-specific validation failures; they were not systemic
  outage retry burn.
- Fenced mirror `475ef93f3181a30dfba85423f1d7a7b5223807c7` passed
  state-validation run `52235693378` after the restart. Later routine state
  commits remained validated. No journal ambiguity, receipt drift, replay or
  duplicate was found.

## Body-free latency evidence

Publisher timestamps for messages 1769–1779 span
`2026-12-27T18:37:08Z`–`2026-12-28T04:20:01Z`. Every row was first discovered
after downtime at `2026-12-28T05:37:37.312124Z` and acknowledged from
`05:40:03.301575Z` through `05:46:25.947809Z`.

P50 / nearest-rank p95-max seconds:

- publisher to discovery: 5,621.312 / 39,629.312;
- discovery to extraction start (queue): 321.339 / 506.493;
- extraction: 12.219 / 14.300;
- validation at stored precision: 0.000 / 0.000;
- send start to Telegram acknowledgement: 4.199 / 4.997;
- discovery to acknowledgement: 339.538 / 528.636;
- publisher to acknowledgement: 6,067.671 / 40,102.468.

These are genuine backlog-recovery samples, not steady-state latency
acceptance. A natural article published after the recovered service was already
online is still required for the publication-to-delivery target.

## Provider result

- Result remains FAILED / none newly qualified. one3ft recovery is availability
  evidence for an existing configured source, not candidate promotion.
- Lazy.bd, ReplyNodes, RedSEO, Markdown.new, Microlink, Firecrawl,
  ArticleXtractor and other documented candidates remain disabled or
  shadow-only unless their current authorized controls pass the existing
  identity/completeness/contamination/quota/canary gates.
- No paid API call, browser infrastructure or article body sent to an AI
  service. No quality gate was weakened.

## Validation actually executed

- Final local canonical suite: message-format passed; unittest discovery ran
  3,299 tests with three expected PRoot ownership skips; both compileall
  commands passed; Node syntax and 21/21 Gate tests passed; 23 tracked workflow
  YAML files parsed; 9 tracked shell scripts passed `bash -n`; `git diff
  --check` passed. Tracked `state/` was byte-identical across the suite.
- Exact deployed release on-host tests: 151 passed with five environment skips.
  Deployment regression suite: 43 passed. Feed-health focused review: 144
  passed. Independent current-head reviews found no remaining P1/P2.
- PR #148 exact-head CI run `52238787125` and trusted `check-codex-status` passed
  on `ce635db...`; Codex completed with no findings. Merge Bot merged without a
  manual bypass. Final-main CI run `52239193887` passed on merge commit
  `099cefeba4bc72c806f21f6ac05911ac184b2286`.
- No diagnostic/test Telegram or Telegraph write, owner DM, Backfill,
  production Poll dispatch, manual production-state edit, unsafe authority
  transfer, paid call or browser deployment occurred.

## Residual risk and continuation

1. Keep Actions drained while generation 2 names VPS. Never auto-fail over or
   use an environment/local lock as distributed authority.
2. Observe the first naturally eligible article published after recovered
   steady state; record publication/source/discovery/queue/extraction/
   validation/Telegraph/Telegram timestamps. Empty polls do not satisfy it.
3. Continue market-hours CPU throttling, memory, queue-age and co-tenant
   observation. Do not raise limits without measured need.
4. Do not claim production fault injection for authority revocation/generation
   transfer, SIGSTOP/watchdog exhaustion, forced state-sync conflict,
   credential expiry, disk/OOM, ambiguous external acceptance or full rollback.
   These remain isolated/unit evidence plus fail-closed operator runbooks.
5. Qualify a new free provider only through the existing shadow/canary/
   promotion gates. Do not infer qualification from reachability or one3ft.
6. If VPS ownership must end, first drain the VPS, reconcile exact private state
   and destination proof, merge a reviewed higher authority generation, then
   restore the Actions scheduler. There is no automatic rollback.

Canonical project records: `README.md`, `TODO.md`, `PROJECT_STATE.md`,
`handoffs/CONTEXT.md`, `deploy/README.md`,
`docs/themarker-vps-fenced-runtime-20261227.md` and
`docs/themarker-vps-recovery-matrix-20261228.md`.

Open unrelated/shared work remains preserved: PRs #107, #116 and #118 plus
their unresolved findings/issues. Do not bypass their gates.
