const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
process.env.NODE_ENV = "test";
require("dotenv").config({ path: ".env.test", quiet: true });
assert.equal(new URL(process.env.DATABASE_URL).pathname, "/nethoc_test");
const { createApp } = require("../dist/main");
const { Db, hash, matches } = require("../dist/core");
let app, url, db;
before(async () => {
  app = await createApp();
  await app.listen(0, "127.0.0.1");
  url = await app.getUrl();
  db = app.get(Db);
});
after(async () => app?.close());
test("scrypt checks exact password", async () => {
  const value = await hash("testing");
  assert.equal(await matches("testing", value), true);
  assert.equal(await matches("Testing", value), false);
});
test("readiness, liveness and spec", async () => {
  for (const path of ["/health/live", "/health/ready", "/docs-json"]) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.success || data.openapi);
  }
  assert.ok((await db.user.count()) >= 4);
});
