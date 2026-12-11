# Task contract template

Keep the active contract in [PROGRESS.md](../PROGRESS.md) or an approved task document; this file stays reusable. Follow [DEVELOPMENT.md](DEVELOPMENT.md) for product work and [HARNESS.md](HARNESS.md) for harness changes.

## Identity and outcome

- Task ID and status: planned / active / blocked / complete.
- User outcome and smallest reproduction when applicable:
- Base commit and branch:
- Confirmed stack and user approval evidence for harness work:

## Scope and ownership

- Exact files or modules in scope and one owner per file:
- Existing edits to preserve:
- Out of scope:
- Dependencies, environment prerequisites, and unanswered questions:
- API/event producers and consumers affected, if applicable:

## Acceptance and verification

| Observable acceptance criterion | Command or inspection | Required evidence |
| --- | --- | --- |
| Replace with a testable result | Exact command and environment | Exit code and result, or specific blocker |

Separate current-tree checks from historical results. Select required checks from the development workflow. Include independent review where required; report skipped checks and their impact.

## Recovery and handoff

- Risks and rollback of task-owned changes while preserving existing work:
- Review findings and their resolution:
- Commands run, exit codes, and limitations:
- Remaining work, blockers, and next action:
- Durable decisions to record in [DECISIONS.md](DECISIONS.md):

Mark complete only when acceptance criteria and required checks pass and material review findings are resolved. Never store credentials here.
