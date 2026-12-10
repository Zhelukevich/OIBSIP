# Codex in Pizza Delivery

Open `WebDev-L3-PizzaDelivery/` as the workspace and trust the checkout in Codex to load its [project configuration](../.codex/config.toml). The first entry point is [AGENTS.md](../AGENTS.md), which maps tasks to skills, project docs, and validation commands. Repository skills are discovered from `.agents/skills/`.

The project config provides Playwright for browser checks and Context7 for library documentation. Refero uses `REFERO_MCP_TOKEN` from the local environment when design research is needed.

## Agent profiles

Start a new Codex session from the trusted workspace root after updating the project configuration. The project defaults to GPT-6.2 Astra with high reasoning. If the IDE session uses another model, select GPT-6.2 Astra with High reasoning in the model picker.

| Agent | Model and reasoning | Scope |
| --- | --- | --- |
| Main agent | GPT-6.2 Astra · High | Plan the task, define acceptance criteria, assign work, and verify completion |
| [pizza-backend](../.codex/agents/pizza-backend.toml) | GPT-6.2 Sol · Medium | Implement and fix Express and MongoDB changes |
| [pizza-frontend](../.codex/agents/pizza-frontend.toml) | GPT-6.2 Sol · Medium | Implement and fix customer and admin React flows |
| Built-in `worker` | GPT-6.2 Sol · Medium | Implement and fix changes outside the frontend and backend profiles |
| [pizza-backend-review](../.codex/agents/pizza-backend-review.toml) | GPT-6.2 Astra · High | Review server contracts, authorization, retries, and concurrent writes |
| [pizza-qa](../.codex/agents/pizza-qa.toml) | GPT-6.2 Astra · High | Review frontend and cross-stack behavior |

The main agent reviews the implementation, gathers independent findings, and sends confirmed issues and test failures back to the responsible implementer. After each fix it reviews the updated diff and reruns the affected checks. The task is complete once the acceptance criteria are met, confirmed findings are resolved, and all required checks pass. See the [workflow in AGENTS.md](../AGENTS.md#plan-implement-review-and-fix).

## Verification

Follow the [development workflow](DEVELOPMENT.md) to define acceptance criteria, choose verification, and prepare evidence for review. Install dependencies and set up browser and database checks using the [README](../README.md#build-and-tests).

For changes to interaction flows, run `npm run dev:server` and `npm run dev:client` and verify the affected screens on `http://localhost:5173` with Playwright MCP. Use `npm run test:e2e` for the repeatable browser suite against the built application.

## Graphify

The generated graph is local to each checkout. If Graphify is installed into the project's `.venv` and its command is outside `PATH`, run it directly from the project directory.

```powershell
& .\.venv\Scripts\graphify.exe query "Where is checkout verified?"
& .\.venv\Scripts\graphify.exe update .
```

In a shell with Graphify on `PATH`, use `graphify query` and `graphify update .`. For a checkout without a graph, use the [Graphify skill](../.agents/skills/graphify/SKILL.md) to create one when needed.
