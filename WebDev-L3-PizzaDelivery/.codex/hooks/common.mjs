import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

export async function readEvent() {
  let input = "";
  for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > 1024 * 1024) throw new Error("Hook input exceeds 1 MiB.");
  }
  return JSON.parse(input);
}

export function git(root, args) {
  const result = spawnSync("git", args, {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
    timeout: 5000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    throw new Error(result.error?.message ?? result.stderr.trim() ?? "Git failed.");
  }
  return result.stdout;
}

export function projectRoot(event) {
  if (typeof event.cwd !== "string") throw new Error("Hook event is missing cwd.");
  let directory = realpathSync.native(resolve(event.cwd));
  while (true) {
    if (
      existsSync(join(directory, ".codex/config.toml")) &&
      existsSync(join(directory, "package.json"))
    ) {
      return directory;
    }
    const parent = dirname(directory);
    if (parent === directory) throw new Error("Project configuration not found above cwd.");
    directory = parent;
  }
}

export function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function supportedNode(version) {
  const [major, minor] = version.split(".").map(Number);
  return major === 22 && minor >= 13;
}

export async function readOptional(file) {
  try {
    return await readFile(file);
  } catch (error) {
    if (error.code === "ENOENT") return Buffer.from("<missing>");
    throw error;
  }
}

export function report(eventName, message, warning = false) {
  const text = message.length > 6000 ? `${message.slice(0, 6000)}\n[Output truncated]` : message;
  const output = {};
  if (text) {
    output.hookSpecificOutput = { hookEventName: eventName, additionalContext: text };
    if (warning) output.systemMessage = text;
  }
  process.stdout.write(`${JSON.stringify(output)}\n`);
}
