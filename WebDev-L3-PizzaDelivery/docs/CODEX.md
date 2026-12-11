# Codex in Pizza Delivery

Open `WebDev-L3-PizzaDelivery/` as the workspace and trust the checkout in Codex to load its [project configuration](../.codex/config.toml). The first entry point is [AGENTS.md](../AGENTS.md), which maps tasks to skills, project docs, and validation commands. Repository skills are discovered from `.agents/skills/`.

The project config provides Playwright for browser checks and Context7 for library documentation. Refero uses `REFERO_MCP_TOKEN` from the local environment when design research is needed.

Harness MCP uses a local external server entry point. Follow the [harness guide](HARNESS.md) for prerequisites, connection checks, the four installed skills, stack confirmation, plan approval, and evaluation. Use the [task contract template](TASK_CONTRACT.md) for acceptance criteria and evidence. Start a new session to discover newly installed skills.

## Agent profiles

Start a new Codex session from the trusted workspace root after updating the project configuration. Use GPT-6.1 Sol for the main agent and all subagents, with Low or Medium reasoning. The default is Low. Select Medium for complex planning, implementation, debugging, or a critical review.

| Agent | Model and reasoning | Scope |
| --- | --- | --- |
| Main agent | GPT-6.1 Sol · Low | Plan, implement, and verify changes, with delegation for substantial independent work |
| [pizza-backend](../.codex/agents/pizza-backend.toml) | GPT-6.1 Sol · Low | Implement and fix Express and MongoDB changes |
| [pizza-frontend](../.codex/agents/pizza-frontend.toml) | GPT-6.1 Sol · Low | Implement and fix customer and admin React flows |
| Built-in `worker` | GPT-6.1 Sol · Low | Implement and fix changes outside the frontend and backend profiles |
| [pizza-backend-review](../.codex/agents/pizza-backend-review.toml) | GPT-6.1 Sol · Medium | Review server contracts, authorization, retries, and concurrent writes |
| [pizza-qa](../.codex/agents/pizza-qa.toml) | GPT-6.1 Sol · Medium | Review frontend and cross-stack behavior |

The main agent handles small changes and reviews the diff. For critical behavior or substantial cross-stack work, it can request an independent review and use the findings to guide fixes. See the [workflow in AGENTS.md](../AGENTS.md#plan-implement-review-and-fix).

## Verification

Follow the [development workflow](DEVELOPMENT.md) to define acceptance criteria, choose verification, and prepare evidence for review. Install dependencies and set up browser and database checks using the [README](../README.md#build-and-tests).

For changes to interaction flows, run `npm run dev` and verify the affected screens on `http://localhost:5173` with Playwright MCP. Use `npm run test:e2e` for the repeatable browser suite against the built application.

## Graphify

The generated graph is local to each checkout. If Graphify is installed into the project's `.venv` and its command is outside `PATH`, run it directly from the project directory.

```powershell
& .\.venv\Scripts\graphify.exe query "Where is checkout verified?"
& .\.venv\Scripts\graphify.exe update .
```

In a shell with Graphify on `PATH`, use `graphify query` and `graphify update .`. For a checkout without a graph, use the [Graphify skill](../.agents/skills/graphify/SKILL.md) to create one when needed.
