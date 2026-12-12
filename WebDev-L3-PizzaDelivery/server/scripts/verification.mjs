import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

export const checkScripts = [
  "security:check",
  "lint",
  "format:check",
  "typecheck",
  "build",
  "test",
  "test:client",
  "test:tooling",
];

export async function verify(scripts, profile) {
  const startedAt = new Date().toISOString();
  const deadline = Date.now() + 10 * 60_000;
  const root = resolve(import.meta.dirname, "../..");
  const git = (args) => spawnSync("git", args, { cwd: root, encoding: "utf8", windowsHide: true });
  const files = git(["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", "."]);
  if (files.status !== 0) throw new Error("Cannot fingerprint the verification inputs.");
  const hash = createHash("sha256");
  for (const file of [...new Set(files.stdout.split("\0").filter(Boolean))].sort()) {
    hash.update(file).update("\0");
    try {
      hash.update(await readFile(resolve(root, file)));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      hash.update("<deleted>");
    }
  }
  const report = {
    profile,
    startedAt,
    head: git(["rev-parse", "HEAD"]).stdout.trim(),
    inputSha256: hash.digest("hex"),
    node: process.version,
    databaseTestsRequested: Boolean(process.env.TEST_MONGODB_URI?.trim()),
    results: [],
  };
  let exitCode = 0;
  try {
    for (const script of scripts) {
      const start = Date.now();
      const result = await new Promise((resolveResult) => {
        const child = spawn(process.execPath, [process.env.npm_execpath, "run", script], {
          cwd: root,
          stdio: "inherit",
          windowsHide: true,
          detached: process.platform !== "win32",
        });
        let timedOut = false;
        const timer = setTimeout(
          () => {
            timedOut = true;
            if (process.platform === "win32") {
              spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true });
            } else {
              try {
                process.kill(-child.pid, "SIGKILL");
              } catch {
                child.kill("SIGKILL");
              }
            }
          },
          Math.max(1, deadline - Date.now()),
        );
        child.once("error", () => {
          clearTimeout(timer);
          resolveResult({ exitCode: 1, timedOut, launchFailed: true });
        });
        child.once("close", (code) => {
          clearTimeout(timer);
          resolveResult({ exitCode: code ?? 1, timedOut });
        });
      });
      report.results.push({ script, ...result, durationMs: Date.now() - start });
      if (result.exitCode !== 0 || result.timedOut) {
        exitCode = result.exitCode || 1;
        break;
      }
    }
  } finally {
    await mkdir(resolve(root, ".validation"), { recursive: true });
    await writeFile(
      resolve(root, `.validation/${profile}.json`),
      JSON.stringify(
        {
          ...report,
          finishedAt: new Date().toISOString(),
          exitCode,
        },
        null,
        2,
      ) + "\n",
    );
  }
  return exitCode;
}
