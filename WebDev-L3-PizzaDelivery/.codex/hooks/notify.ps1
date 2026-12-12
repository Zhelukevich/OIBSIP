$ErrorActionPreference = "Stop"

try {
  $event = [Console]::In.ReadToEnd() | ConvertFrom-Json
  if (-not $event.stop_hook_active) {
    [Console]::Beep(900, 150)
  }
} catch {
  # Notification failures must not prevent Codex from finishing a turn.
}

[Console]::Out.WriteLine('{}')
exit 0
