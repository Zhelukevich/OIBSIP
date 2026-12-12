# Project subagents

Project roles are standalone `.codex/agents/*.toml` files, discovered by current
Codex clients. Each defines `name`, `description`, and `developer_instructions`.
No additional role registration in `.codex/config.toml` is needed. See the
[official subagent documentation](https://learn.chatgpt.com/docs/agent-configuration/subagents).

## Choose a role

| Role | Responsibility |
| --- | --- |
| `architect-planner` | Read-only discovery, requirements, architecture, contracts, and task planning |
| `frontend-developer` | React interfaces, responsive behavior, accessibility, and client integration |
| `backend-developer` | Express services, API contracts, Mongoose, transactions, and Socket.IO |
| `qa-engineer` | Reproduction, regression tests, integration checks, and browser validation |
| `reviewer` | Independent findings; no edits, fixes, external publication, or delegation |
| `security-engineer` | Scoped security assessment; remediation only when explicitly assigned |
| `devops-engineer` | Docker, CI, builds, and environment configuration |
| `debugger` | Evidence-based root-cause investigation and minimal regression fixes |
| `documentation-writer` | Repository-grounded README, setup, API, architecture, and planning documentation |

The primary agent owns user communication, task assignment, integration, and
review orchestration. Use subagents when requested by the user or applicable
project/skill instructions. Do not start every role for every task.

## Delegate a bounded task

Give each agent the goal, acceptance criteria, relevant context or baseline,
assigned files/modules, allowed actions, and required validation. Tell editing
agents they are not alone: preserve others' changes and accommodate concurrent
work. Keep simultaneous editing assignments disjoint. Resolve shared-file work
in the primary agent or sequence it explicitly.

Examples:

- "Use architect-planner to inspect checkout and propose a plan with acceptance
  criteria and frontend/backend ownership. Do not edit files or delegate."
- "Use frontend-developer for the assigned checkout component and its client
  tests. Preserve the API contract, cover loading and error states, and check
  keyboard and mobile behavior. You are not alone; preserve others' edits."
- "Use backend-developer for the assigned inventory service and server tests.
  Verify concurrent reservations using the dedicated test replica set. You are
  not alone; preserve others' edits."
- "Use debugger to reproduce this failure, establish its cause, and fix only the
  assigned modules with a regression test. You are not alone; preserve others'
  edits. Report actual checks and any missing test resources."
- "Use reviewer to review the completed diff against the supplied baseline,
  including untracked source files. Report findings without editing or delegating."
- "Use documentation-writer to update the assigned API documentation from the
  implemented routes and validation. Verify examples and links, report discrepancies,
  and preserve others' edits. Do not change application code."

Agents return concise results in the user's language: evidence or behavior,
changed files where applicable, actual validation, and risks or blockers. Plans
and proposed checks must be distinguished from completed work.

## Review and execution boundaries

Follow the root [AGENTS.md](../../AGENTS.md) automatic review procedure: the primary
agent requests one independent review after the completed coding task, evaluates
findings, and requests one follow-up if fixes are made. Stop after two passes.
Delegated implementers do not recursively request reviews or spawn more agents.
The existing reviewer uses the project `pizza-code-review` skill.

The frontend role uses applicable React and UI skills; the debugger follows
`systematic-debugging`. Skills do not expand task scope or execution permissions.
All roles inherit the parent's model, reasoning effort, permissions, and tools;
these definitions do not select models, widen permissions, or change concurrency
limits. Read-only role instructions are behavioral constraints, not a separate
sandbox. Tests that create data must use isolated resources, never live orders,
payments, or emails.

## Load and check

Start a new Codex session in this repository after adding or changing roles so
the client can load them. Ask the primary agent to delegate a small read-only
task to the desired role to verify availability. Existing sessions may retain
the role catalog they loaded earlier; if a role is missing, check the installed
client's version, project trust, and startup warnings before changing settings.

For local validation, parse the TOML files, ensure names are unique and match
filenames, and verify referenced project files exist. The installed CLI also
supports `codex app-server --strict-config --print-startup-config` for startup
configuration validation. A successful parse alone does not prove a delegated
agent's behavior or availability in another client.
