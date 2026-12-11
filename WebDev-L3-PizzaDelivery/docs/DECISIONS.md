# Technical decisions

For each lasting decision, record its date, context, chosen approach, consequences, and supporting links. Preserve superseded decisions and link their replacement.

## 2026-12-11: Fast and full verification

`npm run check` remains available without database or browser prerequisites. `npm run check:full` requires explicit `TEST_MONGODB_URI`, runs `check` with the live reservation suite enabled, then runs browser tests. Missing configuration fails immediately. Provider sandbox acceptance remains a separately recorded live check; database fixtures do not prove provider integration.

## 2026-12-11: Separate Compose database

The harness Compose project exposes a MongoDB 7.0 replica set on loopback port 27018, leaving the legacy container on 27017 available. A healthcheck initializes only an uninitialized replica set and waits for a writable primary. The named volume preserves data; `db:stop` never removes it. Browser runs must use a dedicated test database.

## 2026-12-11: Session handoff

`PROGRESS.md` records active work and verification evidence; the roadmap describes product milestones. Git commits remain checkpoints. The progress file identifies unfinished and unverified work instead of presenting historical acceptance as current evidence.
