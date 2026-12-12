# Pizza Delivery

TypeScript application with React/Vite, Express and a MongoDB replica set.
Use Node.js 22.13+ below 23 and npm 11.12.1. Run commands in this directory.

## Development

1. Run `npm ci`.
2. Copy `.env.development.example` to `server/.env.development` and configure it.
3. Run `npm run db:up` (Docker Desktop must be running; MongoDB uses port 27018).
4. Run `npm run dev`. Open http://localhost:5173.

## Build and tests

- `npm run check`: security audit (blocks high/critical), lint, format, typecheck
  including tests, build, server/client tests and isolated tooling regression tests.
- Without `TEST_MONGODB_URI`, the fast check explicitly warns that database tests
  are skipped. A successful fast check is not full product acceptance.
- `npm run check:full`: requires `TEST_MONGODB_URI` for a dedicated test replica set
  and Chromium (`npm exec --workspace client -- playwright install chromium`).
- Example test URI: `mongodb://127.0.0.1:27018/pizza_test?replicaSet=rs0&directConnection=true`.
  Use dedicated test credentials/resources, never production infrastructure.
  URIs containing credentials must set an explicit `authSource` so changing the
  database pathname cannot silently change authentication (including SRV/TXT defaults).
- Both verification profiles have a ten-minute deadline and write input fingerprints,
  HEAD, commands, exit codes and durations to ignored `.validation/*.json` files.
  Attach these reports and independent reviewer findings to the task/PR.
- E2E replaces the URI database with a random `pizza_e2e_<24 hex>` database shared
  by its server/workers and drops only that database at teardown. The reservation
  integration test uses its own random database. Abrupt termination can leave test
  databases behind; clean up only confirmed test databases after stopping the run.
- Current fulfilment E2E uses a verified customer and a paid fixture. It does not
  prove SMTP delivery, real sandbox payment or full registration acceptance.

If the audit registry is unavailable, the security check fails rather than declaring
dependencies safe. Review advisories before changing major versions; do not use
`npm audit fix --force` as an unattended migration strategy.

## Recovery and operational checks

HTTP API requests time out after ten seconds. SMTP uses finite connection/greeting
and inactivity timeouts. Failed reservation reconciliation persists its attempt count
and next retry in the order: retries back off from one minute to a maximum of one
hour. After five failures logs include `requiresAction: true`; operators must inspect
provider availability/configuration and resolve stuck orders. Reconciliation continues
to avoid abandoning paid reservations. This is a log signal, not an external alerting
service. Error logs retain safe status/error codes and omit provider bodies and tokens.

Low-stock email runs hourly and repeats while quantity is below threshold. Actual SMTP
delivery and sandbox checkout still require the acceptance checks in [TODO](docs/TODO.md).

See [agent instructions](AGENTS.md), [MCP setup](docs/MCP.md),
[contracts](docs/CONTRACTS.md) and [server architecture](docs/server/ARCHITECTURE.md).
