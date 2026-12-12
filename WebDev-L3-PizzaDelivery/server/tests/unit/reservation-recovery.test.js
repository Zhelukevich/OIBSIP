import assert from "node:assert/strict";
import test from "node:test";
import { reservationRetry } from "../../dist/services/reservationRecovery.js";
import { HttpError, logFailure } from "../../dist/middleware/errors.js";

test("reservation retries back off, escalate after five failures and stay bounded", () => {
  const now = 1_000_000;
  const results = [1, 2, 5, 1000].map((attempts) => reservationRetry(attempts, now));
  assert.deepEqual(
    results.map(({ requiresAction }) => requiresAction),
    [false, false, true, true],
  );
  assert.deepEqual(
    results.map(({ nextAttemptAt }) => nextAttemptAt.getTime() - now),
    [60_000, 120_000, 960_000, 3_600_000],
  );
});

test("failure diagnostics retain safe status and codes without provider secrets", (t) => {
  const log = t.mock.method(console, "error", () => {});
  logFailure(
    "provider failed",
    Object.assign(new HttpError(503, "secret credential"), {
      code: "ECONNRESET",
      body: "private response",
    }),
  );
  assert.deepEqual(log.mock.calls[0].arguments, [
    "provider failed",
    { errorType: "Error", status: 503, code: "ECONNRESET" },
  ]);
});
