# Development workflow

## Define the change

Read [the session handoff](../PROGRESS.md) and update it before stopping unfinished work. Record lasting technical decisions in [DECISIONS.md](DECISIONS.md), including their rationale and consequences.

Describe the user outcome, the affected routes or API operations, and observable acceptance criteria. For a bug, include the smallest reproduction and the expected result. Identify compatibility requirements for existing carts, orders, and clients when they apply. Use the [roadmap](ROADMAP.md) and [architecture guide](ARCHITECTURE.md) for product requirements and current behavior.

Give Codex those inputs and the affected paths. A task spanning checkout, authentication, or status tracking should identify the API or event contract and the regression cases before implementation. Follow the [Codex workflow](../AGENTS.md#plan-implement-review-and-fix) to assign each file to one implementer and coordinate review, fixes, and verification.

## Implement and verify

Build a small change that reaches the normal entry point. For shared behavior, agree on the HTTP or Socket.IO contract first, then update both the producer and consumer in the same change. Add focused regression coverage when existing tests would miss the failure.

| Scope | Local verification | Review focus |
| --- | --- | --- |
| Frontend | `npm run test:client`, client build, and the affected screen in Playwright | Loading, empty, success, and error states that apply. Verify keyboard interaction, focus, and desktop and mobile layouts for visible changes. |
| Backend | `npm test` and the live replica-set test for reservation or transaction changes | Validate request shape, status codes, permissions, and behavior under retry or concurrent writes where relevant. |
| Frontend and backend | `npm run check` and `npm run test:e2e` with the test database | Verify the actual client request or subscription, response or event, and user-visible result. |

Use the [README](../README.md#build-and-tests) to run the same checks locally. Basic builds and tests run without payment or SMTP credentials. The browser checks run the built client through Express, exercise the cart against the live catalog, and check authentication on the admin page and inventory API.

## Review and merge

For full local verification, use `npm run check:full` with an explicit dedicated test database and installed Chromium. Unlike `check`, it requires live MongoDB and runs the browser suite. See the README for setup. Record the checked commit or working tree, failures, and skipped external acceptance separately.

1. Review the diff against the acceptance criteria. For API and data changes, check callers, authorization, error handling, and compatibility. Use the backend review or QA profile when an independent read-through would help.
2. In the pull request, summarize the behavior change and list commands, results, and any skipped checks. Include desktop and mobile evidence for visible changes. Record any follow-up acceptance tests that need a payment sandbox, SMTP, or a specific environment.
3. Use the **Frontend and backend checks** job as the merge check. It installs the declared Node/npm versions and both workspaces from the root lockfile, starts a disposable MongoDB replica set, installs Chromium, and runs `npm run check:full`. This builds and tests both packages and runs desktop and mobile browser tests. A failed browser test can attach screenshots and traces to the workflow run. Review the evidence before merging. See the [CI workflow](../../.github/workflows/pizza-delivery-ci.yml).

When verification exposes a recurring gap, make the next run more reliable by improving the smallest relevant test, fixture, guide, or project instruction. Keep decisions and repeatable commands in the repository so the next developer or agent can reproduce the result.
