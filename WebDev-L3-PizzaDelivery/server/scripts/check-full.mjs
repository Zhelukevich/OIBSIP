import { spawnSync } from "node:child_process";

if (!process.env.TEST_MONGODB_URI?.trim()) {
  console.error(
    "check:full requires TEST_MONGODB_URI pointing to a dedicated test database on a MongoDB replica set. See README.md#build-and-tests.",
  );
  process.exit(1);
}

// Invoke npm through Node so this also works with npm.cmd on Windows without a shell.
for (const script of ["check", "test:e2e"]) {
  const result = spawnSync(process.execPath, [process.env.npm_execpath, "run", script], {
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) {
    console.error(result.error.message);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
