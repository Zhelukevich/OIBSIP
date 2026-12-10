# Codex in Pizza Delivery

Open `WebDev-L3-PizzaDelivery/` as the workspace and trust the checkout in Codex to load its [project configuration](../.codex/config.toml). The first entry point is [AGENTS.md](../AGENTS.md), which maps tasks to skills, project docs, and validation commands. Repository skills are discovered from `.agents/skills/`.

The project config provides Playwright for browser checks and Context7 for library documentation. Refero uses `REFERO_MCP_TOKEN` from the local environment when design research is needed.

## Agent profiles

Use the profiles when delegating a scoped change or review. Give each agent the affected paths and acceptance criteria, then collect findings and verification results in the main task.

| Profile | Scope |
| --- | --- |
| [pizza-backend](../.codex/agents/pizza-backend.toml) | Express and MongoDB implementation |
| [pizza-backend-review](../.codex/agents/pizza-backend-review.toml) | Read-only review of server contracts, authorization, retries, and concurrent writes |
| [pizza-frontend](../.codex/agents/pizza-frontend.toml) | Customer and admin React flows |
| [pizza-qa](../.codex/agents/pizza-qa.toml) | Read-only verification of cross-stack behavior |

## Verification

Install dependencies using the [local development guide](../README.md#local-development). Run `npm run check` for cross-stack changes. For a live inventory transaction check, set `TEST_MONGODB_URI` using the [replica-set test setup](../README.md#build-and-tests).

For changes to interaction flows, run `npm run dev:server` and `npm run dev:client` and verify the affected screens on `http://localhost:5173` using Playwright. Check both the successful path and the relevant error, permissions, or reconnect case. For visible changes, capture the affected desktop and mobile layouts.

## Graphify

The generated graph is local to each checkout. If Graphify is installed into the project's `.venv` and its command is outside `PATH`, run it directly from the project directory.

```powershell
& .\.venv\Scripts\graphify.exe query "Where is checkout verified?"
& .\.venv\Scripts\graphify.exe update .
```

In a shell with Graphify on `PATH`, use `graphify query` and `graphify update .`. For a checkout without a graph, use the [Graphify skill](../.agents/skills/graphify/SKILL.md) to create one when needed.
