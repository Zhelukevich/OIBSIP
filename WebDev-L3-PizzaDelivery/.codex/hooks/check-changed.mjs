import { lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { digest, git, projectRoot, readEvent, readOptional, report } from "./common.mjs";

const codeExtension = /\.(?:[cm]?[jt]s|[jt]sx)$/i;
const configuration =
  /^(?:eslint\.config\.|\.prettier|prettier\.config\.|\.editorconfig$|\.gitignore$|package(?:-lock)?\.json$)/;

async function acquireLock(lock) {
  const deadline = Date.now() + 45000;
  while (true) {
    try {
      await mkdir(lock);
      return;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    try {
      if (Date.now() - (await lstat(lock)).mtimeMs >= 120000) {
        await rm(lock, { recursive: true, force: true });
        continue;
      }
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    if (Date.now() >= deadline) {
      throw new Error(
        "Timed out waiting for another changed-file check; validation is incomplete.",
      );
    }
    await setTimeout(50);
  }
}

async function check(event, root) {
  const cacheDirectory = join(
    tmpdir(),
    "pizza-codex-hooks",
    digest(`${root}\0${event.session_id}`),
  );
  await mkdir(cacheDirectory, { recursive: true });
  const lock = join(cacheDirectory, "lock");
  await acquireLock(lock);

  try {
    const paths = new Set(
      [
        git(root, ["diff", "--relative", "--name-only", "--diff-filter=ACMR", "-z", "--", "."]),
        git(root, [
          "diff",
          "--cached",
          "--relative",
          "--name-only",
          "--diff-filter=ACMR",
          "-z",
          "--",
          ".",
        ]),
        git(root, ["ls-files", "--others", "--exclude-standard", "-z", "--", "."]),
      ].flatMap((output) => output.split("\0").filter(Boolean)),
    );
    const files = [];
    for (const path of [...paths].sort()) {
      try {
        const absolute = join(root, path);
        if (!(await lstat(absolute)).isFile()) continue;
        const canonical = await realpath(absolute);
        const normalize = (value) => (process.platform === "win32" ? value.toLowerCase() : value);
        // Git can enumerate files beneath a Windows junction as untracked files.
        if (normalize(canonical) === normalize(absolute)) files.push(path);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
    if (!files.length) return "";

    // Resolve only the installed project tools, never download packages from a hook.
    const require = createRequire(join(root, "package.json"));
    let prettier;
    let ESLint;
    try {
      prettier = require("prettier");
      ({ ESLint } = require("eslint"));
    } catch (error) {
      throw new Error(`Local check tools unavailable; run npm install. ${error.message}`, {
        cause: error,
      });
    }
    const eslint = new ESLint({ cwd: root, fix: false, globInputPaths: false });
    const targets = [];
    for (const file of files) {
      const absolute = join(root, file);
      const info = await prettier.getFileInfo(absolute, {
        ignorePath: [join(root, ".gitignore"), join(root, ".prettierignore")],
      });
      const format = !info.ignored && Boolean(info.inferredParser);
      const lint = codeExtension.test(file) && !(await eslint.isPathIgnored(absolute));
      if (format || lint) targets.push({ file, absolute, format, lint });
    }
    if (!targets.length) return "";

    const configFiles = git(root, [
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
      "-z",
      "--",
      ".",
    ])
      .split("\0")
      .filter((file) => file && configuration.test(basename(file)));
    const context = [];
    for (const file of [...new Set([...configFiles, "node_modules/.package-lock.json"])].sort()) {
      context.push(file, digest(await readOptional(join(root, file))));
    }
    const contextHash = digest(JSON.stringify(context));
    const stateFile = join(cacheDirectory, "checked.json");
    let previous = {};
    try {
      previous = JSON.parse(await readFile(stateFile, "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
    }
    const state = {};
    const messages = [];
    let checked = 0;
    for (const target of targets) {
      const source = await readFile(target.absolute, "utf8");
      const hash = digest(`${contextHash}\0${target.format}\0${target.lint}\0${source}`);
      let result = previous[target.file];
      if (result?.hash !== hash) {
        const failures = [];
        if (target.format) {
          const options = await prettier.resolveConfig(target.absolute, { editorconfig: true });
          if (!(await prettier.check(source, { ...options, filepath: target.absolute }))) {
            failures.push(`${target.file}: Prettier formatting check failed.`);
          }
        }
        if (target.lint) {
          const results = await eslint.lintFiles([target.absolute]);
          if (results.some((item) => item.errorCount || item.warningCount)) {
            const formatter = await eslint.loadFormatter("stylish");
            failures.push(await formatter.format(results));
          }
        }
        result = { hash, messages: failures };
        checked++;
      }
      state[target.file] = result;
      messages.push(...result.messages);
    }
    await writeFile(stateFile, JSON.stringify(state));
    if (messages.length) {
      return `Changed-file checks found problems${checked ? "" : " (cached results)"}:\n${messages.join("\n")}\nChecks do not rewrite files. Fix the reported issues and rerun the hook or the project lint/format checks.`;
    }
    return checked ? `Changed-file checks passed (${checked} file(s)).` : "";
  } finally {
    await rm(lock, { recursive: true, force: true });
  }
}

try {
  const event = await readEvent();
  if (event.permission_mode === "plan") {
    report("PostToolUse", "");
  } else if (typeof event.session_id !== "string" || !event.session_id) {
    throw new Error("Hook event is missing session_id.");
  } else {
    const root = projectRoot(event);
    process.chdir(root);
    report("PostToolUse", await check(event, root));
  }
} catch (error) {
  report("PostToolUse", `Changed-file check could not complete: ${error.message}`, true);
}
