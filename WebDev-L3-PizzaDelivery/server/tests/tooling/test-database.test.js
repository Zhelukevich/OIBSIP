import assert from "node:assert/strict";
import test from "node:test";
import { isolatedTestUri, newE2eDatabaseName } from "../../scripts/test-database.mjs";

test("E2E replaces the supplied database and preserves replica-set/auth options", () => {
  const name = newE2eDatabaseName();
  assert.notEqual(name, newE2eDatabaseName());
  for (const [source, expected] of [
    [
      "mongodb://127.0.0.1:27018/production?replicaSet=rs0",
      `mongodb://127.0.0.1:27018/${name}?replicaSet=rs0`,
    ],
    ["mongodb://a:27017,b:27017/working", `mongodb://a:27017,b:27017/${name}`],
    [
      "mongodb+srv://user:p%40ss@host/working?authSource=admin",
      `mongodb+srv://user:p%40ss@host/${name}?authSource=admin`,
    ],
    ["mongodb://localhost?replicaSet=rs0", `mongodb://localhost/${name}?replicaSet=rs0`],
  ]) {
    assert.equal(isolatedTestUri(source, name), expected);
  }
});

test("E2E rejects missing configuration and unsafe cleanup database names", () => {
  assert.throws(() => isolatedTestUri(undefined, newE2eDatabaseName()));
  assert.throws(() => isolatedTestUri("https://host/working", newE2eDatabaseName()));
  assert.throws(() => isolatedTestUri("mongodb://localhost/working", "working"));
  assert.throws(() => isolatedTestUri("mongodb://localhost/working", "pizza_e2e_../working"));
  assert.throws(
    () =>
      isolatedTestUri(
        "mongodb://user:pass@localhost/pizza_test?replicaSet=rs0",
        newE2eDatabaseName(),
      ),
    /explicit authSource/,
  );
  assert.throws(
    () => isolatedTestUri("mongodb+srv://user:pass@host/working?authSource=", newE2eDatabaseName()),
    /explicit authSource/,
  );
});
