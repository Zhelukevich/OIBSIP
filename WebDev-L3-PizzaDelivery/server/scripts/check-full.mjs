import { checkScripts, verify } from "./verification.mjs";

if (!process.env.TEST_MONGODB_URI?.trim()) {
  console.error(
    "check:full requires TEST_MONGODB_URI pointing to a dedicated test database on a MongoDB replica set. See README.md#build-and-tests.",
  );
  process.exit(1);
}

process.exitCode = await verify([...checkScripts, "test:e2e"], "check-full");
