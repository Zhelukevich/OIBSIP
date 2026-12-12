import { checkScripts, verify } from "./verification.mjs";

if (!process.env.TEST_MONGODB_URI?.trim()) {
  console.warn(
    "FAST CHECK: MongoDB reservation tests will be skipped. Acceptance requires npm run check:full.",
  );
}
process.exitCode = await verify(checkScripts, "check");
