# paywall-bot handoff — 2026-12-27 UTC (TheMarker VPS active)

## Final repository, review and deployment state

- Project identity is exclusively `funzi7/paywall-bot`. PR #145 merged through
  the protected Merge Bot as **`342cf388053124c6c80e63ac9f3c623ab723a78d`**.
  Its exact reviewed head was `3c48bee600e1df75c37539cb030ae3474633608d`.
  Exact-head CI run `52124915104`, trusted current-head Codex review, rerun Gate
  `52124914981`, Merge Bot `52125224624`, and final-main CI `52125280575` all
  passed. Codex reported no findings.
- PRs #140/#141 repaired remote authority observation and reconciled the exact
  retained checkpoint. PR #142 (`45b22b4f218eedfcdd98e570f77c0f14b6ef5d40`)
  added maintenance-safe provider-degraded readiness. Review found stale/signal
  status ambiguity, fixed by PR #143
  (`3315bebe1a855737a6c59085511a679591b3bb36`) with a fresh InvocationID and
  exact `ExecMainCode=1`, `ExecMainStatus=10`, `Result=exit-code` provenance.
  PR #144 (`16fec8447ee21379ca49ad160fb0e0c2d03c2262`) retained those strict checks
  and extended the bounded readiness window to 600 seconds. Every exact-head
  and final-main CI, trusted review/Gate and protected merge passed.
- The physically accepted code-bearing release is
  **`16fec8447ee21379ca49ad160fb0e0c2d03c2262`**. The final project HEAD is a
  documentation/state descendant; it was not needlessly redeployed or used to
  restart the unchanged code.
- No diagnostic/test Telegram or Telegraph write, owner DM, Backfill, paid API,
  browser deployment, manual production-state edit or unsafe failover occurred.

## Active owner and runtime truth

- Reviewed authority generation 2 assigns TheMarker `poll`, `state_sync`,
  `health`, `quality` and `runtime_ops` to VPS; Backfill is disabled. GitHub
  Actions `THEMARKER_RUNTIME_OWNER` remains `drain`. VPS is the active production
  owner; Actions is not a competing writer.
- `/opt/paywall-bot/current` points to exact release `16fec844...`.
  `paywall-bot-themarker.service` is active/enabled with PID 687565 and zero
  automatic restarts. Health, monitor and daily-health timers plus the
  maintenance path are active/enabled. Their oneshots are static/inactive
  between runs.
- A controlled restart was performed only with `pending={}`, `in_flight={}` and
  no maintenance in flight. PID 684757 was replaced by 687565; subsequent polls
  resumed without duplicate publication.
- Final read-only audit at `2026-12-27T14:51:34Z`: 981 publication events, 24
  deferred rows, 97 terminal rows, 243 poll events, last post
  `2026-12-27T14:22:29.282286Z`, latest Telegram message 1739, empty
  pending/in-flight journal. Publisher memory was 124,981,248 bytes current and
  134,078,464 peak, below `MemoryHigh=192M`/`MemoryMax=256M`.
- The restricted-provider outage is active and intentionally RED. The first
  mirrored representative signature at 14:39:53Z was Jina HTTP 401, smry
  `no_body`, one3ft HTTP 429 and Wayback `no_snapshot`; five ready rows were
  parked retry-neutrally. Later cycles used bounded poll-local unavailable
  evidence and reported seven affected rows. Health has
  `ExecMainCode=1`/`ExecMainStatus=10`; the publisher/public lane remains active.
- `continuous-watch`, `issuer-news-watch`, `equity-paper` and
  `unusual-option-flow` remained active. Task code did not change Tech Feed IL;
  its legitimate scheduled state advance was preserved.

## Natural delivery and measured latency

- Active recovery produced five natural, destination-verified publications:
  Telegram 1735–1737 through complete direct content, 1738 through complete
  Jina content, and 1739 through complete direct content. These were natural
  eligible articles, not test posts.
- Message 1739 source:
  `https://themarker.com/news/2026-12-27/ty-article/000001a2-b7d2-df37-aff6-bff2ddce0000`.
  Direct extraction yielded 12 paragraphs and 3,538 characters and passed the
  existing identity/completeness gates. Its Telegraph page is
  `https://telegra.ph/בארץ-ובעולם-אלו-הם-המועמדים-המובילים-להחלפת-הנגיד-12-27`.
  Read-only inspection confirmed author URL `https://t.me/demarkerpremium` and
  exactly one original TheMarker footer attribution.
- Message 1739 body-free telemetry: trusted publisher timestamp 14:07:00Z;
  first observed official RSS/discovery 14:22:15.489627Z; extraction
  14:22:17.304290Z–14:22:20.702825Z; validation 14:22:20.703023Z; send start
  14:22:24.719596Z; Telegram acknowledgement 14:22:29.281352Z.
  Discovery-to-acknowledgement was **13.792 seconds** and met the 30-second
  target.
- Publisher-to-first-observation was 915.490 seconds and publisher-to-ack was
  929.281 seconds. The interval spanned documented downtime, but the article's
  actual first RSS appearance before the 14:22 observation is unknown. This is
  not steady-state publisher-to-discovery evidence; a future natural article
  published while the service is already online is still required.

## Provider qualification

- Result remains **FAILED / none newly qualified**. Existing Jina had one
  complete natural success (message 1738), but later incomplete/talkback bodies
  were correctly rejected. Direct first-party extraction delivered public
  message 1739.
- The bounded VPS diagnostic was rerun at 14:41Z with message 1739's public URL
  and the existing declarative catalog. Its fresh first-party control returned
  HTTP 403 in 0.217 seconds. Strict control validation therefore made zero
  Lazy.bd, ReplyNodes, RedSEO or AnyCrawler article requests and consumed no
  candidate quota. This is an environment/control-access limitation, not a
  candidate-provider failure.
- Browser/auth/same-failure-domain candidates remain disabled; public-only
  declarative candidates remain unqualified shadow-only. Example.com
  reachability is not qualification. No paid call, arbitrary code or article
  body sent to an AI service occurred.

## Capacity and retained limits

- Independent host audit: one vCPU, 1,967 MiB RAM, 2,047 MiB swap, more than
  26 GiB free disk, historical exceptional load 6.41 and no seven-day OOM.
  At the acceptance audit, 1,118 MiB RAM was available and load was
  0.14/0.25/0.33.
- Post-restart acceptance initially measured about 75 MiB current/84 MiB peak
  service memory and zero memory-pressure/OOM counters. CPU cgroup evidence had
  496 throttled periods and 34.788 seconds throttled time across 1,091 periods;
  fresh discovery-to-delivery still completed in 13.792 seconds.
- Retain `CPUQuota=20%`, `MemoryHigh=192M`, `MemoryMax=256M`, two simultaneous
  HTTP requests globally, one per provider, 60-second non-overlapping polls and
  no heavyweight browser. There is no measured basis for a quota/concurrency
  increase. Longer market-hours impact remains pending.

## Validation actually executed

- Local: message-format passed; compileall passed twice; Node syntax and 21/21
  Gate tests passed; 25 tracked YAML files parsed; every tracked shell script
  passed `bash -n`; `git diff --check` passed; tracked state hashes were
  unchanged by tests/docs.
- Local full discovery ran 3,240 tests: 3,237 passed, one expected PRoot skip,
  and two known PRoot-only private-cache ownership cases errored with
  `authority_cache_unsafe`. Hosted exact-head and final-main CI passed those
  same ownership cases and the entire canonical suite.
- Physical release archive ran 103 tests with five expected environment skips.
  Focused degraded-readiness tests passed 36 cases. Controlled restart,
  authority loss/strict exit provenance, rollback cleanup, duplicate prevention
  and tenant isolation were exercised without synthetic production writes.
- Independent review caught and resolved stale health-exit provenance, latency
  causation and provider-control evidence issues. Final independent review and
  trusted current-head Codex review found no P1/P2.

## Remaining work and exact continuation

1. Keep Actions drained while generation 2 names VPS. Never auto-fail over or
   use an environment variable/local lock as distributed authority.
2. Observe a natural article published after the active service is already
   online; record publisher/source/discovery/extraction/validation/Telegraph/
   Telegram timestamps. Empty polls do not establish steady-state latency.
3. Continue market-hours observation of throttling, queue age and co-tenant
   health. Do not raise current limits without measured need.
4. Keep the active restricted-provider outage RED and retry-neutral. The normal
   bounded representative probe may clear it; do not burn retries or hammer
   remaining parked rows.
5. Qualify a new free provider only after a complete current control is
   accessible and the existing shadow/canary/promotion gates pass. Do not weaken
   quality gates.
6. If VPS ownership must end: stop/drain VPS writers, reconcile private state
   and destination proof, land a reviewed higher authority generation assigning
   capabilities to Actions, wait for exact-main review/CI, then change the
   scheduler variable. There is no unsafe automatic rollback.

Canonical records at project HEAD `342cf388053124c6c80e63ac9f3c623ab723a78d`:
`README.md`, `PROJECT_STATE.md`, `TODO.md`, `handoffs/CONTEXT.md`,
`docs/themarker-vps-fenced-runtime-20261227.md`, `deploy/README.md` and
`docs/themarker-realtime-lanes-20261226.md`.

Open unrelated/shared work remains preserved: PRs #107, #116 and #118 are open;
Issue #50 and existing CI Doctor issues remain open. Do not bypass their gates.
