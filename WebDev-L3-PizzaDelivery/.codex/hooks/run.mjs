import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

switch (process.argv.at(-1)) {
  case "SessionStart":
    await import("./check-env.mjs");
    break;
  case "PostToolUse":
    await import("./check-changed.mjs");
    break;
  case "Stop":
    if (process.platform === "win32") {
      // Capture child output so every notification path returns exactly one JSON object.
      spawnSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-File",
          fileURLToPath(new URL("notify.ps1", import.meta.url)),
        ],
        { input: readFileSync(0, "utf8"), timeout: 1500, windowsHide: true },
      );
    }
    process.stdout.write("{}\n");
    break;
  default:
    throw new Error("Unknown project hook event.");
}
