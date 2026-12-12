import { spawnSync } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { projectRoot, readEvent, report, supportedNode } from "./common.mjs";

try {
  const root = projectRoot(await readEvent());
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const warnings = [];
  if (!supportedNode(process.versions.node)) {
    warnings.push(`Node ${process.versions.node}; project requires ${manifest.engines.node}.`);
  }

  const npm = spawnSync(
    process.platform === "win32" ? "powershell.exe" : "npm",
    process.platform === "win32"
      ? ["-NoProfile", "-NonInteractive", "-Command", "& npm --version; exit $LASTEXITCODE"]
      : ["--version"],
    { cwd: root, encoding: "utf8", timeout: 5000, windowsHide: true },
  );
  const npmVersion = npm.stdout?.trim();
  if (npm.error || npm.status !== 0) {
    warnings.push("Unable to check npm version; verify npm is available on PATH.");
  } else if (npmVersion !== manifest.engines.npm) {
    warnings.push(`npm ${npmVersion}; project requires ${manifest.engines.npm}.`);
  }

  try {
    await access(join(root, "node_modules"));
  } catch {
    warnings.push("Dependencies are missing. Run npm install from the repository root.");
  }
  for (const [workspace, names] of [
    ["", ["prettier", "eslint", "typescript"]],
    ["client", ["vite"]],
    ["server", ["express"]],
  ]) {
    const require = createRequire(join(root, workspace, "package.json"));
    for (const name of names) {
      try {
        require.resolve(name);
      } catch {
        warnings.push(
          `Dependency ${name} is unavailable. Run npm install from the repository root.`,
        );
      }
    }
  }
  report("SessionStart", warnings.join("\n"), warnings.length > 0);
} catch (error) {
  report("SessionStart", `Environment check could not complete: ${error.message}`, true);
}
