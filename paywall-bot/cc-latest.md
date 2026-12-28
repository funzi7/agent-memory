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
  `318058041481078ea281a6a425f0876404111a1d`, a normal fenced state-sync
  descendant of #148. State-validation run `52239883742` passed. The exact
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
