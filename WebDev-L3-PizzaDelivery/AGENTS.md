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

## Security & Configuration

Use the root `.env.*.example` files as templates for server configuration. Match the MongoDB URI to the Compose port (27018). Keep credentials and local environment files out of commits, and use a separate database for tests.

## MCP Tools

See [MCP setup](docs/MCP.md) for project-scoped Codex connections. Use GitHub for PRs/issues/CI, Context7 for dependency documentation, Chrome DevTools for browser diagnostics, and Playwright for UI exploration. Keep credentials outside tracked files. Connection checks must not create orders, payments, issues, or PRs.
