# Current handoff — ambiguous-send recovery, monitor and IV blockers (2027-01-01 10:34 UTC)

## Verified repository and PR state

- Project identity is only `funzi7/paywall-bot`.
- Project `origin/main` advanced normally to state commit
  `752e63f861169edae7e8545b6049cf26053eb771`. The task branch
  `fix/themarker-ambiguous-publication-monitor-iv-recovery-20270101` was
  created from `29d5b837c4df9963482921a20469ad27a056b42a` and safely
  fast-forwarded. The latest pushed task HEAD is
  `0133193b31203a95adafdd06a4e32b6fae5de288`.
- PR #155 is OPEN, targets `main`, and is not merged. At pushed HEAD 013 Codex
  exact-head review found two P1s: wrong D-Bus timer object path and quarantine
  health preventing safe deploy readiness. Both are fixed in the current
  staged project worktree, including a corrected encoded path and red exit-10
  degraded readiness only after all runtime/authority checks. These fixes are
  NOT committed or pushed yet. The commit hook has waited behind the shared
  `/root/work/.locks/heavy-build.lock` since 10:20 UTC, held by another
  project's validation. Do not bypass the lock. Current staged work must be
  committed/pushed normally when it releases; then obtain new exact-head CI,
  trusted Codex review, and Gate. Do not merge before those are green.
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
- Independent read-only VPS audit confirms publisher exit 78, Health failed,
  monitor.timer active/elapsed with `NextElapseUSecMonotonic=infinity`,
  generation-2 VPS owner and Actions drain. Latest mirrored TheMarker poll is
  `2026-12-29T15:04:39.104939Z`; latest acknowledged publication is message
  1828 at `2026-12-29T12:00:46.379998Z`. Private state SHA-256 is
  `ad05d73177df3c6c57554c0d0580cf939fffa2fa2f432b5f5723ecfccb41de9e`, journal
  SHA-256 is `ef7467b8e4340b920f2e7685a6aaac5e92cd911de946758edd5d47b66e192beb`,
  owner SHA is `eacd68f784ebb01314efd189ab5f1f3310dc92691825309b4dd0354bed588f91`,
  health SHA is `388f549539f2f4c13c15089385f4463d6a33bf99a7d9e390dbe6353f3ed2493d`.
  Exact URL `https://www.themarker.com/news/macroeconomics/2026-12-29/ty-article/.premium/000001a2-c21d-df37-aff6-dbbfc3790000` had retry 1, `telegram_send_failed:TimedOut` after `send_started_at`; no publication event/receipt exists. `message_missing` is not proof of non-delivery. No service/state mutation has been performed.
- PR #155 implements body-free per-identity quarantine, exact journal archive,
  generation/state/receipt fencing, mirrored identity marker and a private
  sidecar digest; it prevents retry/replay and lets unrelated work proceed only
  with durable proof. A versioned migration matches only the exact audited
  fingerprints, restores one retry, archives the journal, and never resends or
  claims delivery. It is synthetic-tested only, not applied to production.
  It also fixes the monitor timer's first and failure-relative schedule.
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
  continued normally. Current Tech IV is not established: run 53113209099 was
  Tech and 53113205629 TheMarker, and both bot-auth jobs returned WebPageEmpty.
  TheMarker runtime user-session read-only sample found cached pages with
  expected targets at 1734/1816/1828; 1750/1791 returned WebPageEmpty and
  1829/1830 were missing. No Tech user-session observation is authorized or
  available; message 3060's current IV remains unknown.

## Validation actually completed

- `.venv/bin/python -m tests.test_message_format` passed.
- `.venv/bin/python -m unittest discover -v` on pushed HEAD 013: 3,334 passed,
  3 skipped. The newest staged P1 fixes were covered by focused
  `RuntimeMonitorTests` plus `DeploymentAssetsTests`: 31/31 passed; a full
  suite rerun after these staged changes is pending because the shared heavy
  lock remains held.
- `.venv/bin/python -m compileall -q .` and `-m compileall core sites tests`
  passed; 24 tracked workflow YAML files parsed; `bash -n` passed for all 9
  tracked shell scripts; Node `--check` passed and `--test` passed 21/21;
  `git diff --check` passed.
- All tracked state SHA-256 values matched the pre-test snapshot. At pushed
  HEAD 013, hosted `test-message-format` passed, but Codex Gate is red on the
  two then-unfixed P1s; the current staged fixes have no CI/review yet. Local
  `systemd-analyze verify` was attempted and cannot resolve the deployment-only
  `/opt/paywall-bot/current/.venv/bin/python` ExecStart path, so physical unit
  validation remains pending. No unsupported provider or IV success was
  claimed.

## Exact continuation

1. Do not terminate the queued project commit or bypass the global heavy-build
   lock. Wait for lock release; it should commit the staged P1 fixes and push
   to the same branch/PR #155. Verify project `git status`, exact remote head,
   then run the full local suite and all canonical validations.
2. Wait for exact-head CI, Codex review and Gate. Address any real current-head
   P1/P2, push normally, and repeat. Do not use an override label or paid
   fixer; the repo's automatic Claude fixer reported billing_error with 0
   tokens on earlier heads.
3. Keep TheMarker stopped/drained under generation 2 while the in-flight send
   is ambiguous. Use only conclusive authenticated read-only destination and
   receipt evidence plus reviewed controlled reconciliation; fail closed if
   the outcome cannot be proven. Preserve private checkpoint and journal.
4. Do not repair existing Telegram/Telegraph objects. `WebPageEmpty` is
   unavailable to this bot observer, not a no-IV verdict. Do not infer IV from
   a Telegraph URL or an API acknowledgement.
4. Observe the first natural Tech poll after #152 and record IV statuses. For
   TheMarker, first resolve safe runtime ownership/delivery state and monitor
   first-fire recovery through approved review/deployment gates. No natural
   TheMarker publication/latency acceptance is currently available.
5. Project main remains at the normal fetched state commit above; PR #155 must
   remain open/unmerged until protected gates are green. Deploy only through
   the approved path, then observe timer first-fire, safe migration, actual
   service/poll/state continuity, natural publication and IV metadata for both
   tenants. No such post-change physical acceptance exists yet.
6. Agent-memory contains unrelated untracked `.lock` and reset-wiring scratch
   directories. Preserve them. Finalize this update only with
   `/root/work/bin/agent-memory-finalize`; do not run direct Git mutations in
   agent-memory.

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
