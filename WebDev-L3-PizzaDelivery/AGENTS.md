# Repository Guidelines

## Project Structure

The pizza delivery app lives in `WebDev-L3-PizzaDelivery/`. The React and Vite frontend lives in `client/src/`, with pages in `pages/`, shared API access in `services/api.ts`, and styles in `styles/`. Put imported assets in `client/src/assets/` and static files in `client/public/`. The Express and MongoDB backend starts at `server/src/server.ts` and composes HTTP routes in `server/src/app.ts`. Routes, services, Mongoose models, middleware, and jobs live under `server/src/`.

Shared documentation lives in `docs/`, with client guides in `docs/client/` and server guides in `docs/server/`. See the [architecture guide](docs/ARCHITECTURE.md) for system behavior, the [roadmap](docs/ROADMAP.md#implemented-features) for feature requirements, and the [design guide](docs/client/DESIGN.md) for UI guidance.

## Build and Local Development

Run these commands from `WebDev-L3-PizzaDelivery/`.

- `npm ci --prefix client` and `npm ci --prefix server` install dependencies from the package lockfiles.
- Copy `.env.development.example` to `server/.env.development`, configure local values, and start MongoDB using `docs/server/DOCKER.md`. Keep credentials out of Git.
- `npm run dev:server` starts Express on port 5000. In a second terminal, `npm run dev:client` starts Vite on port 5173 and proxies `/api` to Express. `npm run dev` also starts Express alone.
- `npm run build` builds the Vite client and compiles the TypeScript server. `npm run typecheck` checks both packages.
- When changing environment configuration, update the relevant [development template](.env.development.example), [production template](.env.production.example), or [Docker guide](docs/server/DOCKER.md).

## Coding Style and Naming

Use TypeScript, two-space indentation, double quotes, and semicolons. Use PascalCase for React components and Mongoose models, camelCase for functions, and `<feature>.routes.ts` for Express route modules. Include `.js` extensions on relative server imports for NodeNext resolution. Follow nearby formatting. The project has no lint script or formatter configuration.

## Backend Skills

- Read [pizza-backend](.codex/skills/pizza-backend/SKILL.md) when implementing or refactoring server code.
- Read [pizza-backend-review](.codex/skills/pizza-backend-review/SKILL.md) for server code review and regression verification.
- Read [pizza-payments](.codex/skills/pizza-payments/SKILL.md) for Razorpay checkout, webhook handling, or payment-related stock changes.
- Read [pizza-realtime](.codex/skills/pizza-realtime/SKILL.md) for Socket.IO authentication, subscriptions, order status events, or the polling fallback.

## Frontend Skills

- Read [pizza-frontend-refactor](.codex/skills/pizza-frontend-refactor/SKILL.md) for frontend reviews and refactors involving React components, state, API requests, or regression coverage.
- Read [pizza-tailwind-ui](.codex/skills/pizza-tailwind-ui/SKILL.md) for Tailwind v4 tokens, shared controls, and responsive or interactive styling.

## Codex Agent Profiles

- [pizza-backend](.codex/agents/pizza-backend.toml) implements and refactors the backend.
- [pizza-backend-review](.codex/agents/pizza-backend-review.toml) reviews backend changes and runs regression checks.
- [pizza-frontend](.codex/agents/pizza-frontend.toml) implements and reviews the customer and admin interfaces.
- [pizza-qa](.codex/agents/pizza-qa.toml) verifies application behavior across the client and server.

## Testing

Run `npm test` to compile the server and run Node's test runner. Use `npm --prefix client test -- --run` for a single Vitest run. There is no configured coverage threshold. Add server cases in `server/tests/unit/` or `server/tests/integration/` as `*.test.js` and client cases in `client/tests/` as `*.test.ts` or `*.test.tsx`.

## Commits and Pull Requests

Favor short, descriptive commit subjects. Recent commits use `feat:` for feature changes. In pull requests, summarize the change, list verification commands and results, link related issues when available, and include screenshots for visible UI changes.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
