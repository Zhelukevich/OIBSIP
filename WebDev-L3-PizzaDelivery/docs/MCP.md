# MCP setup and diagnostics

Project connections are configured in [config.toml](../.codex/config.toml).
Keep credentials outside tracked files. GitHub reads `GITHUB_PAT_TOKEN` from the
environment; Context7 uses its configured OAuth connection. Browser MCP tools use
isolated headless sessions and require installed browser/tool dependencies.

Use Context7 for dependency APIs, GitHub for repository/CI reads, Chrome DevTools for
browser diagnostics, and Playwright for isolated UI validation. Check that the selected
GitHub repository/ref matches the local Git root: this application lives inside the
parent repository, whose workflow is `../.github/workflows/pizza-delivery-ci.yml`.

Connection checks must be read-only: list browser pages, resolve a documentation
library, or read a known repository file. They must not create orders, payments,
emails, issues, PRs or comments. A listed tool or successful connection is not proof
that the application's UI, CI run or branch protection works.

Hooks require client trust and a session reload after configuration changes. The
PostToolUse matcher includes shell and namespaced execution tools, but actual event
dispatch must be checked in the installed client. See [hook documentation](../.codex/hooks/README.md).
Hooks provide advisory diagnostics; npm checks and required CI status checks enforce
verification. Never treat a notification sound as evidence that a task is complete.
