import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createApp } from "../../dist/app.js";

test("serves the client build and preserves API routing and asset errors", async (t) => {
  const clientDirectory = await mkdtemp(join(tmpdir(), "pizza-client-"));
  const index = "<!doctype html><title>Slice Pizza</title>";
  await mkdir(join(clientDirectory, "assets"));
  await writeFile(join(clientDirectory, "index.html"), index);
  await writeFile(join(clientDirectory, "assets", "app.js"), "export {};");
  const server = createApp("https://pizza.example.test", clientDirectory).listen(0, "127.0.0.1");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(clientDirectory, { recursive: true, force: true });
  });
  await once(server, "listening");
  const get = (path) => fetch(`http://127.0.0.1:${server.address().port}${path}`);

  assert.equal(await (await get("/")).text(), index);
  assert.equal(await (await get("/orders/123")).text(), index);
  assert.equal(await (await get("/assets/app.js")).text(), "export {};");
  assert.equal((await get("/assets/missing.js")).status, 404);
  assert.deepEqual(await (await get("/api/health")).json(), { status: "ok", database: "disconnected" });
  for (const path of ["/api/missing", "/socket.io"]) {
    const response = await get(path);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { message: "Route not found" });
  }
});
