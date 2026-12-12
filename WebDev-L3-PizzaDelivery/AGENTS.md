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
