---
name: pizza-code-review
description: Review scoped pizza delivery code changes for correctness, security, client/server contract compatibility, and regressions. Use for explicit code reviews and the independent review after a completed coding task.
---

# Pizza Code Review

Review and report; do not modify files, delegate, or publish externally. Automatic
review orchestration belongs to the primary agent under the root `AGENTS.md`.

## Establish the review scope

Use the supplied task goal, acceptance criteria, files, baseline, and diff. Read
applicable `AGENTS.md` instructions. Inspect changed code and relevant callers,
validation, persistence, consumers, and tests rather than judging the diff alone.
Include relevant untracked source files. Distinguish task changes from pre-existing
user edits and compare suspected regressions with the baseline.

For an explicit review without a supplied target, inspect staged, unstaged, and
untracked changes. If none exist, ask for a commit, branch/base, or file scope;
do not silently turn the request into a whole-repository audit. When the parent
supplies an isolated fixture, review only that fixture using its stated contract.

## Project-specific checks

Read `docs/CONTRACTS.md`, `docs/server/API.md`, and the relevant client/server
architecture documentation when the changed behavior crosses those boundaries.
Check implementation and tests when documentation and behavior disagree; do not
classify an explicitly intended contract change as a regression by itself.

Prioritize the following when relevant to the changed behavior:

- Server-side identity, roles, email verification, and order ownership; HTTP and
  Socket.IO access must not rely on client state for authorization.
- Server-calculated totals, monetary units, payment verification and signatures,
  provider states, checkout reuse, duplicate callbacks, and retry behavior.
- Atomic inventory reservations and release, concurrent updates, expiry, allowed
  order transitions, and avoiding duplicate payment or stock side effects.
- Request/response fields, status codes, nullable data, client types, error paths,
  and coordination between API changes and consumers.
- Socket authentication and room ownership, reconnect subscriptions, HTTP refresh,
  and recovery from missed events.
- React state and effects, asynchronous races, loading/error handling, and usable
  checkout, tracking, and administration on desktop and mobile.

Consult `.agents/skills/vercel-react-best-practices/SKILL.md` for React performance
reviews and `.agents/skills/web-design-guidelines/SKILL.md` for interface reviews
when relevant. Apply only guidance compatible with installed dependencies and the
actual architecture; do not impose Next.js or a React upgrade. Use available
dependency documentation tools if a finding depends on uncertain library behavior.

## Evidence and validation

Trace a concrete trigger to an observable impact before raising a finding. Report
new actionable defects, not personal style preferences or speculative concerns.
A missing test is actionable when it leaves a specific changed behavior at risk;
do not report coverage gaps merely to increase test count.

Run targeted existing checks when useful and permitted. Use commands documented
in `AGENTS.md` and the workspace manifests. Avoid source-rewriting commands.
Database-backed checks require a dedicated test replica set; do not substitute a
development or production database for a missing `TEST_MONGODB_URI`. Browser or
integration checks may create data only in the isolated test environment; do not
create live orders, payments, emails, issues, or PRs. Build/cache output is allowed
when it does not change source files. Distinguish checks actually run from results
provided by the parent, skipped tests, and unverified assumptions.

## Report

Lead with findings ordered by severity. Each finding includes:

- `[P0]` blocking emergency, `[P1]` high-impact defect, `[P2]` normal defect, or
  `[P3]` minor defect; choose severity from demonstrated impact and conditions.
- A concise title and the smallest useful file/line reference, preferably in the
  changed lines; include related locations only when needed to prove the issue.
- The triggering input or sequence, affected behavior, and concrete consequences.
  Include reproduction or test evidence when available and state relevant limits.

Avoid duplicates and unsupported claims. If no actionable findings remain, say
so explicitly. Finish with checks performed, checks skipped and why, and any
remaining uncertainty. Review findings do not authorize the reviewer to fix code.
