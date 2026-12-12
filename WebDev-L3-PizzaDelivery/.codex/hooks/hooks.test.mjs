import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import { mkdtemp, mkdir, readFile, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { setTimeout } from "node:timers/promises";
import { digest, git, projectRoot, supportedNode } from "./common.mjs";

const hooks = dirname(fileURLToPath(import.meta.url));
const repository = resolve(hooks, "../..");

async function fixture(t, dependencies = true, nested = false) {
  const gitRoot = realpathSync.native(await mkdtemp(join(tmpdir(), "pizza hooks test ")));
  git(gitRoot, ["init", "--quiet"]);
  const root = nested ? join(gitRoot, "nested project") : gitRoot;
  if (nested) await mkdir(root);
  const event = { cwd: root, session_id: randomUUID(), permission_mode: "default" };
  const cache = join(tmpdir(), "pizza-codex-hooks", digest(`${root}\0${event.session_id}`));
  const modules = join(root, "node_modules");
  t.after(async () => {
    await unlink(join(root, "linked")).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    if (dependencies) await unlink(modules);
    await rm(gitRoot, { recursive: true, force: true });
    await rm(cache, { recursive: true, force: true });
  });
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ private: true, engines: { node: ">=22.13.0 <23", npm: "11.12.1" } }, null, 2) +
      "\n",
  );
  await writeFile(join(root, ".gitignore"), "node_modules/\nignored/\n");
  await mkdir(join(root, ".codex"));
  await writeFile(join(root, ".codex/config.toml"), "# Fixture project marker\n");
  await writeFile(join(root, ".prettierignore"), "dist/\nformatter-ignored.js\n");
  await writeFile(join(root, ".prettierrc.json"), '{ "semi": true, "singleQuote": false }\n');
  await writeFile(
    join(root, "eslint.config.mjs"),
    'export default [{ ignores: ["dist/**", "linter-ignored.js"] }, { files: ["**/*.js"], rules: { "no-unused-vars": "error", "no-debugger": "warn" } }];\n',
  );
  // Keep config files out of the changed-file set while still testing staged files.
  git(root, ["add", "."]);
  git(root, [
    "-c",
    "user.name=Hook Test",
    "-c",
    "user.email=hooks@example.invalid",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--quiet",
    "-m",
    "fixture",
    "--no-verify",
  ]);
  if (dependencies) {
    await symlink(
      join(repository, "node_modules"),
      modules,
      process.platform === "win32" ? "junction" : "dir",
    );
  }
  return { root, event, cache };
}

function run(name, event, input = JSON.stringify(event)) {
  const result = spawnSync(process.execPath, [join(hooks, name)], {
    cwd: event.cwd,
    input,
    encoding: "utf8",
    timeout: 20000,
    windowsHide: true,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

function context(result) {
  return result.hookSpecificOutput?.additionalContext ?? "";
}

function runAsync(name, event) {
  return new Promise((resolveResult, reject) => {
    const child = spawn(process.execPath, [join(hooks, name)], {
      cwd: event.cwd,
      windowsHide: true,
      timeout: 20000,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      try {
        assert.equal(code, 0, stderr);
        resolveResult(JSON.parse(stdout));
      } catch (error) {
        reject(error);
      }
    });
    child.stdin.end(JSON.stringify(event));
  });
}

test("Node range accepts 22.13+ and rejects other majors and older minors", () => {
  assert.equal(supportedNode("22.13.0"), true);
  assert.equal(supportedNode("22.99.0"), true);
  for (const version of ["22.12.9", "20.19.0", "23.0.0", "invalid"]) {
    assert.equal(supportedNode(version), false);
  }
});

test("PostToolUse matcher includes the shell tools used by current clients", async () => {
  const config = await readFile(join(repository, ".codex/config.toml"), "utf8");
  const matcher = /\[\[hooks.PostToolUse\]\]\s+matcher = "([^"]+)"/.exec(config)?.[1];
  assert.ok(matcher);
  const pattern = new RegExp(matcher);
  for (const name of ["apply_patch", "Bash", "exec_command", "functions.exec", "functions.apply_patch", "functions.exec_command"]) {
    assert.ok(pattern.test(name), name);
  }
  assert.equal(pattern.test("unrelated_tool"), false);
});

test("format and lint failures are reported without changing files, then cached", async (t) => {
  const { root, event, cache } = await fixture(t);
  const file = join(root, "bad file.js");
  const source = "const unused=1\n";
  await writeFile(file, source);
  const first = context(run("check-changed.mjs", event));
  assert.match(first, /Prettier formatting check failed/);
  assert.match(first, /no-unused-vars/);
  assert.equal(await readFile(file, "utf8"), source);
  const state = await readFile(join(cache, "checked.json"), "utf8");
  assert.match(context(run("check-changed.mjs", event)), /cached results/);
  assert.equal(await readFile(join(cache, "checked.json"), "utf8"), state);
  await writeFile(file, "export const value = 1;\n");
  assert.match(context(run("check-changed.mjs", event)), /passed \(1 file/);
  assert.deepEqual(run("check-changed.mjs", event), {});
});

test("checks staged and unstaged changes and works from nested paths", async (t) => {
  const { root, event } = await fixture(t);
  await writeFile(join(root, "staged.js"), "export const staged = 1;\n");
  git(root, ["add", "staged.js"]);
  await writeFile(join(root, "package.json"), '{"private":true}\n');
  await mkdir(join(root, "nested folder"));
  event.cwd = join(root, "nested folder");
  const result = context(run("check-changed.mjs", event));
  assert.match(result, /package.json: Prettier/);
  assert.doesNotMatch(result, /staged.js:/);
});

test("ignores deleted, Git-ignored, generated, unsupported, and symlink files", async (t) => {
  const { root, event } = await fixture(t);
  await writeFile(join(root, "deleted.js"), "export const deleted = 1;\n");
  git(root, ["add", "deleted.js"]);
  await unlink(join(root, "deleted.js"));
  for (const directory of ["dist", "ignored"]) {
    await mkdir(join(root, directory));
    await writeFile(join(root, directory, "bad.js"), "const unused=1\n");
  }
  await writeFile(join(root, "binary.png"), Buffer.from([0, 255, 0]));
  // Directory junctions must not be followed or linted as source files.
  await symlink(
    join(root, "ignored"),
    join(root, "linked"),
    process.platform === "win32" ? "junction" : "dir",
  );
  assert.deepEqual(run("check-changed.mjs", event), {});
});

test("respects separate formatter and linter ignores", async (t) => {
  const { root, event } = await fixture(t);
  await writeFile(join(root, "formatter-ignored.js"), "const unused=1\n");
  await writeFile(join(root, "linter-ignored.js"), "const unused=1\n");
  const result = context(run("check-changed.mjs", event));
  assert.doesNotMatch(result, /formatter-ignored.js: Prettier/);
  assert.match(result, /no-unused-vars/);
  assert.match(result, /linter-ignored.js: Prettier/);
});

test("configuration changes invalidate otherwise unchanged results", async (t) => {
  const { root, event } = await fixture(t);
  await writeFile(join(root, "valid.js"), "export const value = 1;\n");
  assert.match(context(run("check-changed.mjs", event)), /passed/);
  assert.deepEqual(run("check-changed.mjs", event), {});
  await writeFile(join(root, ".prettierrc.json"), '{ "semi": false }\n');
  assert.match(context(run("check-changed.mjs", event)), /valid.js: Prettier/);
});

test("projects nested inside a Git repository exclude sibling changes", async (t) => {
  const { root, event } = await fixture(t, true, true);
  await writeFile(join(root, "../sibling.js"), "const unused=1\n");
  await writeFile(join(root, "valid.js"), "export const value = 1;\n");
  await mkdir(join(root, "subdirectory"));
  event.cwd = join(root, "subdirectory");
  assert.equal(projectRoot(event), root);
  assert.match(context(run("check-changed.mjs", event)), /passed \(1 file/);
});

test("configured commands launch from an application subdirectory", async () => {
  const config = await readFile(join(repository, ".codex/config.toml"), "utf8");
  const commands = [...config.matchAll(/^command = """(.+)"""$/gm)].map((match) => match[1]);
  assert.equal(commands.length, 3);
  const event = {
    cwd: join(repository, "client/src"),
    session_id: randomUUID(),
    permission_mode: "plan",
    stop_hook_active: true,
  };
  for (const command of commands) {
    const result = spawnSync(
      process.platform === "win32" ? "powershell.exe" : "/bin/sh",
      process.platform === "win32"
        ? ["-NoProfile", "-NonInteractive", "-Command", command]
        : ["-c", command],
      {
        cwd: event.cwd,
        input: JSON.stringify(event),
        encoding: "utf8",
        timeout: 15000,
        windowsHide: true,
      },
    );
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), {}, result.stderr);
  }
});

test("ESLint warnings fail the zero-warning check", async (t) => {
  const { root, event } = await fixture(t);
  await writeFile(join(root, "warning.js"), "debugger;\n");
  assert.match(context(run("check-changed.mjs", event)), /no-debugger/);
});

test("missing tools, invalid JSON, and missing session report incomplete checks", async (t) => {
  const { root, event } = await fixture(t, false);
  await writeFile(join(root, "valid.js"), "export const value = 1;\n");
  assert.match(context(run("check-changed.mjs", event)), /Local check tools unavailable/);
  assert.match(context(run("check-changed.mjs", event, "{")), /could not complete/);
  assert.match(context(run("check-changed.mjs", { cwd: root })), /missing session_id/);
});

test("plan mode skips checks, even when dependencies are absent", async (t) => {
  const { event } = await fixture(t, false);
  event.permission_mode = "plan";
  assert.deepEqual(run("check-changed.mjs", event), {});
});

test("concurrent checks wait for the lock and validate the latest contents", async (t) => {
  const { root, event, cache } = await fixture(t);
  await writeFile(join(root, "valid.js"), "export const value = 1;\n");
  await mkdir(join(cache, "lock"), { recursive: true });
  let completed = false;
  const waiting = runAsync("check-changed.mjs", event).then((result) => {
    completed = true;
    return result;
  });
  await setTimeout(1000);
  assert.equal(completed, false, "The second hook must not skip validation while a lock is held.");
  await writeFile(join(root, "valid.js"), "export const value=1\n");
  await writeFile(join(root, "new file.js"), "export const added=1\n");
  await rm(join(cache, "lock"), { recursive: true, force: true });
  const result = context(await waiting);
  assert.match(result, /valid.js: Prettier/);
  assert.match(result, /new file.js: Prettier/);
});

test("stale locks are reclaimed after an interrupted checker", async (t) => {
  const { root, event, cache } = await fixture(t);
  await writeFile(join(root, "valid.js"), "export const value = 1;\n");
  await mkdir(join(cache, "lock"), { recursive: true });
  const { utimes } = await import("node:fs/promises");
  await utimes(join(cache, "lock"), 0, 0);
  assert.match(context(run("check-changed.mjs", event)), /passed/);
});

test("environment hook reports missing dependencies and npm mismatch", async (t) => {
  const { root, event } = await fixture(t, false);
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ engines: { node: ">=22.13.0 <23", npm: "0.0.0" } }),
  );
  const result = run("check-env.mjs", event);
  assert.match(context(result), /Dependencies are missing/);
  assert.match(context(result), /npm .*project requires 0.0.0/);
});

test(
  "Windows notification handles invalid input and repeated Stop without blocking",
  { skip: process.platform !== "win32" },
  () => {
    for (const input of ["{", '{"stop_hook_active":true}']) {
      const result = spawnSync(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-File", join(hooks, "notify.ps1")],
        {
          input,
          encoding: "utf8",
          windowsHide: true,
          timeout: 3000,
        },
      );
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(JSON.parse(result.stdout), {});
    }
  },
);
