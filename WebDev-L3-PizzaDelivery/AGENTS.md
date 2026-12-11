# Repository Guidelines

## Project Structure

Use `WebDev-L3-PizzaDelivery/` as the working directory. The React and Vite frontend lives in `client/src/`, with pages in `pages/`, shared API access in `services/api.ts`, and styles in `styles/`. Put imported assets in `client/src/assets/` and static files in `client/public/`. The Express and MongoDB backend starts at `server/src/server.ts` and composes HTTP routes in `server/src/app.ts`. Routes, services, Mongoose models, middleware, and jobs live under `server/src/`.

Shared documentation lives in `docs/`, with client guides in `docs/client/` and server guides in `docs/server/`. See the [architecture guide](docs/ARCHITECTURE.md) for system behavior, the [roadmap](docs/ROADMAP.md#implemented-features) for feature requirements, and the [design guide](docs/client/DESIGN.md) for UI guidance.

## Build and Local Development

Run these commands from `WebDev-L3-PizzaDelivery/`.

- `npm ci` installs both npm workspaces from the root `package-lock.json`.
- Copy `.env.development.example` to `server/.env.development`, configure local values, and start MongoDB using `docs/server/DOCKER.md`. Keep credentials out of Git.
- `npm run dev` starts Express on port 5000 and Vite on port 5173 through Turborepo. Vite proxies `/api` to Express. Use `npm run dev:server` or `npm run dev:client` to start either process separately.
- `npm run build` builds the Vite client and compiles the TypeScript server. `npm run typecheck` checks both packages.
- When changing environment configuration, update the relevant [development template](.env.development.example), [production template](.env.production.example), or [Docker guide](docs/server/DOCKER.md).

## Dependency Management

- Run npm commands from `WebDev-L3-PizzaDelivery/`. Use the npm version declared in the root `package.json` under `packageManager` and install the locked dependency tree with `npm ci`.
- Reuse existing dependencies when they meet the task's needs. Declare direct dependencies in every workspace that uses them. Put application dependencies in `dependencies` and workspace-only build, test, or type-checking tools in `devDependencies`. Keep shared tooling in the root `devDependencies`.
- Pass `--workspace client` or `--workspace server` to target the consumer. Use `npm install <package>@<version> --workspace client` to add or change a dependency, `npm update <package> --workspace client` to update within the declared range, and `npm uninstall <package> --workspace client` to remove it. Add `--save-dev` for development-only dependencies or `--save-exact` for an intentional version pin.
- Check the package's Node.js and peer dependency requirements before choosing a version. Keep updates focused on the packages needed for the task and review the affected manifests with the single root `package-lock.json`. Let npm generate the lockfile and include it with the manifest changes.
- After a dependency change, run `npm ci` and `npm run check` to verify installation, linting, formatting, builds, and tests.

## Coding Style and Naming

Use TypeScript, two-space indentation, double quotes, and semicolons. Use PascalCase for React components and Mongoose models, camelCase for functions, and `<feature>.routes.ts` for Express route modules. Include `.js` extensions on relative server imports for NodeNext resolution.

Run `npm run lint` for ESLint and `npm run format:check` for Prettier. Use `npm run lint:fix` and `npm run format` to apply automatic fixes across the configured files. To format individual files, pass their paths to `npm exec -- prettier --write`.

## Codex Workflow

Read the skill for the affected behavior before editing or reviewing. Trace changes to API requests, checkout, or order events through both the producer and consumer.

| Work | Skill |
| --- | --- |
| Server implementation and refactoring | [pizza-backend](.agents/skills/pizza-backend/SKILL.md) |
| Server review and regression checks | [pizza-backend-review](.agents/skills/pizza-backend-review/SKILL.md) |
| Razorpay checkout, webhooks, and payment-related stock changes | [pizza-payments](.agents/skills/pizza-payments/SKILL.md) |
| Socket.IO authentication, subscriptions, order events, and polling | [pizza-realtime](.agents/skills/pizza-realtime/SKILL.md) |
| React review and refactoring, state, requests, and coverage | [pizza-frontend-refactor](.agents/skills/pizza-frontend-refactor/SKILL.md) |
| Tailwind tokens, shared controls, and responsive or interactive styling | [pizza-tailwind-ui](.agents/skills/pizza-tailwind-ui/SKILL.md) |

Use the [development workflow](docs/DEVELOPMENT.md) for acceptance criteria, verification, and review. Use the [Codex guide](docs/CODEX.md) for workspace setup and agent profiles.

For harness setup or maintenance, use [harness-bootstrap](.agents/skills/harness-bootstrap/SKILL.md) and the [harness guide](docs/HARNESS.md). Reuse confirmed stack and approved scope within the current session; obtain explicit approval before changing either. Define bounded work with the [task contract](docs/TASK_CONTRACT.md) and request independent [harness-evaluator](.agents/skills/harness-evaluator/SKILL.md) review after harness changes.

Read [PROGRESS.md](PROGRESS.md) when starting work. Before handing off unfinished work or ending a session, update its task, completed work, remaining work, blockers, and verification evidence. Record the base commit and distinguish checks on the current working tree from historical results. Never include credentials. Record lasting technical decisions and their rationale in [docs/DECISIONS.md](docs/DECISIONS.md).

### Plan, implement, review, and fix

Use the main Codex agent to own every implementation task from planning through verification. For plan-only or review-only requests, follow the requested scope.

Use GPT-6.1 Sol for the main agent and all subagents. Allowed reasoning levels are Low and Medium. Default to Low for implementation and Medium for independent review. Use Medium for complex planning, implementation, or debugging.

1. Inspect the affected paths and tests, reproduce bugs when possible, and define acceptance criteria. Handle small changes directly, including routine documentation and tooling updates.
2. Delegate substantial, independent work to `pizza-backend`, `pizza-frontend`, or the built-in `worker`. Give each agent the relevant context, owned files, acceptance criteria, and focused checks. Assign one owner per file and preserve existing edits. Ask for concise results with checks and blockers.
3. Review the diff against the acceptance criteria. Use `pizza-backend-review` for independent review of payment, authorization, or concurrent inventory changes on the server. Use `pizza-qa` for substantial cross-stack changes or when the independent review needs to cover frontend behavior in those flows. Use both only when their scopes cover distinct risks. Ask reviewers to cite the affected file and line, explain the impact, and report checks and gaps.
4. Fix confirmed findings or return them to the implementer with evidence and the expected result. Review the updated diff and rerun checks affected by the fixes. Reuse passing results when they still cover the current changes.
5. After the last edit, run `npm run check` for application code and the additional checks required by the affected behavior in the development workflow. Use checks appropriate to documentation or tooling changes. Mark the task complete when the acceptance criteria are met, all required checks pass, and review findings are resolved. Report an unavailable required check or other unresolved external blocker with its specific cause and keep the task open.

## Testing

Use `npm test` for the server suite and `npm run test:client` for a single Vitest run. `npm run check` runs linting and formatting checks, then builds both packages and runs both suites. For order reservation or transaction changes, include the live MongoDB suite when a local replica set is available. See the [README test setup](README.md#build-and-tests).

Add server cases in `server/tests/unit/` or `server/tests/integration/` as `*.test.js` and client cases in `client/tests/` as `*.test.ts` or `*.test.tsx`. Report the checks that ran and any skipped integration or browser checks that cover the change.

## Commits and Pull Requests

Favor short, descriptive commit subjects. Recent commits use `feat:` for feature changes. In pull requests, summarize the change, list verification commands and results, link related issues when available, and include screenshots for visible UI changes.

## Graphify

Follow the [Graphify skill](.agents/skills/graphify/SKILL.md) when the user requests `/graphify`. If `graphify-out/graph.json` exists, run `graphify query "<question>"` before searching or reading source for a codebase question. Include this instruction in prompts for any delegated code exploration. Use the graph to locate relevant files, then verify the affected paths in source. Use `path`, `explain`, and `section` for focused lookups, and prefer the wiki index for broad navigation when it exists. Read `GRAPH_REPORT.md` for architecture reviews or when targeted queries leave gaps.

Use targeted source search if a graph is missing or Graphify is unavailable. After code changes, run `graphify update .` when Graphify is available. The [Codex guide](docs/CODEX.md#graphify) shows how to invoke the project virtual environment on Windows.

Compare the graph report's source commit with HEAD and check extractor coverage. Graphs may omit configuration and new files; inspect the actual config and `git diff` before drawing conclusions about their presence or behavior.
