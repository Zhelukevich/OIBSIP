import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createApp } from "../../dist/app.js";

test("serves the client and preserves API, Socket.IO, and asset 404s", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "pizza-client-"));
  const index = "<!doctype html><title>Pizza Delivery</title>";
  await writeFile(join(directory, "index.html"), index);
  await writeFile(join(directory, "client.js"), "console.log('Pizza Delivery');");

  const server = createApp("http://localhost", directory).listen(0, "127.0.0.1");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;

  const page = await fetch(`${origin}/admin/login`, { headers: { Accept: "text/html" } });
  assert.equal(page.status, 200);
  assert.equal(await page.text(), index);

  const asset = await fetch(`${origin}/client.js`);
  assert.equal(asset.status, 200);
  assert.equal(await asset.text(), "console.log('Pizza Delivery');");

  const health = await fetch(`${origin}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, "ok");

  for (const path of ["/api/missing", "/socket.io/", "/assets/missing.js"]) {
    const response = await fetch(`${origin}${path}`, { headers: { Accept: "text/html" } });
    assert.equal(response.status, 404, path);
    assert.deepEqual(await response.json(), { message: "Route not found" });
  }
});
