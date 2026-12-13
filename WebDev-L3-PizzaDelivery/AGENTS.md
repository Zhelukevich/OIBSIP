# Repository Guidelines

## Project Structure & Module Organization

This TypeScript pizza delivery application uses npm workspaces (`client/` and `server/`) with Turborepo orchestration.

- `client/src/`: React pages, shared components, feature components, API/payment services, and styles. Static images live in `client/public/`; bundled assets live in `client/src/assets/`.
- `server/src/`: Express routes, Mongoose models, services, middleware, scheduled jobs, and Socket.IO handlers.
- `server/tests/`: Node.js unit and integration tests. `client/tests/` contains Vitest tests; `client/e2e/` contains Playwright browser tests.
- `compose.yaml`: local MongoDB replica set. Build output goes to each workspace's `dist/` directory.

## Build, Test, and Development Commands

Use Node.js 22.13+ (below 23) and npm 11.12.1. Run commands from the repository root.

- `npm install`: install dependencies across both workspaces.
- `npm run db:up`: start MongoDB with Docker Compose on port 27018.
- `npm run dev`: start both development servers; the client uses port 5173 and proxies API requests to port 5000.
- `npm run build`: compile the server and build the client.
- `npm start`: run the compiled production server.
- `npm test` / `npm run test:client`: run server tests / client tests.
- `npm run check`: run lint, formatting checks, builds, and server/client tests.
- `npm run check:full`: additionally run Playwright; requires `TEST_MONGODB_URI` and installed Playwright Chromium.

## Coding Style & Naming Conventions

Follow Prettier: two-space indentation, double quotes, semicolons, and a 100-character print width. Use `npm run format` and `npm run lint`; ESLint permits zero warnings. Use PascalCase for React components and models (`OrdersPage.tsx`, `Inventory.ts`), camelCase for functions and variables, and existing patterns such as `order.routes.ts` for routes. Keep business logic in server services.

## Testing Guidelines

Name server tests `*.test.js`, client tests `*.test.ts` or `*.test.tsx`, and browser tests `*.e2e.ts`. Add regression coverage for changed behavior. No numeric coverage threshold is configured. Database-backed tests require `TEST_MONGODB_URI` pointing to a dedicated replica-set database; some tests skip without it. Browser tests cover desktop and mobile.

## Commit & Pull Request Guidelines

Recent history favors `feat:`, `refactor:`, `docs:`, and `test:` prefixes. Use concise, imperative subjects. Pull requests should explain behavior changes, link relevant issues, report validation results, and include screenshots for visible UI changes.

## Task Tracking

The primary agent owns task tracking; do not create a dedicated tracking subagent.

- Use [docs/BACKLOG.md](docs/BACKLOG.md) for future work,
  [docs/TODO.md](docs/TODO.md) for selected, in-progress, review, and blocked work,
  and [docs/DONE.md](docs/DONE.md) for completed tasks. Keep each task card and its
  index row in exactly one of these files; references elsewhere are allowed.
- When resuming work, read TODO and the relevant task materials first, then compare
  recorded progress with the current code and Git state. An existing TODO entry does
  not itself authorize work. Select the next backlog task automatically only when
  the user explicitly delegates task selection.
- At the start of authorized implementation, move the task card and index row from
  BACKLOG to TODO, preserving its ID, criteria, dependencies, progress, and evidence.
  Update its status and date. Plan mode must not change task state.
- Preserve existing task IDs. For new tasks without an established area prefix,
  allocate the next unused TASK-NNN across all three files; never reuse an ID.
- Before ending a work session, update the active card with completed steps,
  remaining work, a concrete next step, blockers and unblock conditions, and check
  results including failures, skipped checks, and unverified scenarios. Keep blocked
  or incompletely verified work in TODO; explicitly deferred work returns to BACKLOG
  with its progress and return condition preserved. Rejected work stays in BACKLOG
  with its reason and must not be checked off as completed.
- Complete a task only after its acceptance criteria and required checks pass and,
  for code changes, the independent review below is complete. Mark it [x], move its
  card and index row to the top of DONE, and record its completion date, outcome,
  and validation evidence. Remove it from TODO. Documentation-only changes retain
  the existing exemption from automatic code review.
- In the same change, update links to moved cards throughout the repository and
  keep indexes consistent with their cards. Do not commit unless asked. Keep
  ROADMAP focused on stages and priorities and REQUIREMENTS on product requirements;
  do not duplicate task status lists there. CHANGELOG, if introduced, records releases.

## Automatic Code Review

After completing code changes for a task, before the final response, delegate one independent review to the project `reviewer` agent. Review once per completed task, not after each intermediate file save. Explicit code-review requests use the same agent. Documentation-only changes do not require automatic review.

Give the reviewer the task goal, acceptance criteria, changed files, the relevant diff or baseline, and validation results. Identify pre-existing user changes so they are not attributed to the task. Include new untracked source files when relevant. The reviewer follows `.agents/skills/pizza-code-review/SKILL.md`, reports findings, and does not edit files or delegate further.

The primary agent evaluates findings and fixes confirmed defects within the authorized task. If fixes are made, request one follow-up review of those fixes. Stop after these two review passes and disclose any remaining findings or validation limits in the final response. A review-only request does not authorize fixes.

If the custom agent is not available in the current client, delegate to one general agent with the reviewer instructions and skill. If delegation is unavailable, perform the same review in the primary agent and disclose the fallback. Review instructions do not grant additional execution permissions or authorize external writes.

## Project Subagents

See [.codex/agents/README.md](.codex/agents/README.md) for available roles and
delegation examples. The primary agent owns task assignment, integration, and
the automatic review above. Give editing agents explicit file/module ownership;
they share the workspace and must preserve and accommodate others' changes.
Delegated agents must not spawn further agents or trigger recursive reviews.

## Security & Configuration

Use the root `.env.*.example` files as templates for server configuration. Match the MongoDB URI to the Compose port (27018). Keep credentials and local environment files out of commits, and use a separate database for tests.

## MCP Tools

See [MCP setup](docs/MCP.md) for project-scoped Codex connections. Use GitHub for PRs/issues/CI, Context7 for dependency documentation, Chrome DevTools for browser diagnostics, and Playwright for UI exploration. Keep credentials outside tracked files. Connection checks must not create orders, payments, issues, or PRs.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
