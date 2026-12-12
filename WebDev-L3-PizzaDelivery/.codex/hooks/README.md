# Project Codex hooks

Hooks are registered once in the project `.codex/config.toml`. Existing MCP settings
are preserved. Commands find the nearest parent `.codex/hooks/run.mjs`, including
when Codex starts in a workspace subdirectory. File checks resolve the project
from `.codex/config.toml` and `package.json` and stay inside that directory, even
when the Git repository contains multiple projects.

- `SessionStart`: warn about an incompatible Node/npm version or missing dependencies.
- `PostToolUse` (`apply_patch`, `Bash`, `exec_command`, and namespaced `functions` calls): check changed tracked files, staged files,
  and new non-ignored files with the installed Prettier and ESLint. Existing user
  changes are included. Files are never rewritten. Plan mode skips this check.
- `Stop`: play a short sound on Windows; other platforms return an empty JSON object.
  This signals the end of a response, not necessarily completion of the whole task.

Checks honor the project's formatter/linter ignores, including `.codex/`. Successful
and failing results are cached by file content and configuration per repository and
session in the OS temporary directory (`pizza-codex-hooks`). Unchanged failures are
reported from that cache. Configuration and dependency lock changes invalidate it.
Concurrent checks in one session wait for the lock before validating their files,
so overlapping edits are checked too. Waiting is capped at 45 seconds; a timeout
reports incomplete validation. Locks older than two minutes are reclaimed after
an interrupted process.

Hooks never install packages, start the database, run application tests, or replace
the independent reviewer required by `AGENTS.md`. A tool/configuration error is
reported as an incomplete check. Output is capped at 6,000 characters.

After loading the project in Codex, review and trust the new hooks using `/hooks`
in the CLI or the hook settings in the app. Trust is handled by Codex; these files
do not bypass it. Avoid copying these registrations into your global configuration,
which would cause duplicate runs.

Run the isolated hook regression tests from the project root:

```powershell
node --test .codex/hooks/hooks.test.mjs
```
