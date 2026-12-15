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

const { randomUUID } = require("node:crypto");
const { digest } = require("../dist/core");
const fs = require("node:fs");
const password = process.env.SEED_PASSWORD;
async function api(
  path,
  body,
  access,
  status,
  method = body ? "POST" : "GET",
  headers = {},
) {
  const res = await fetch(url + "/v1/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(access ? { Authorization: "Bearer " + access } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  assert.equal(
    res.status,
    status ?? (method === "POST" ? 201 : 200),
    path + " " + res.status + " " + (data.code ?? ""),
  );
  return data.data;
}
const sign = async (name) =>
  (await api("auth/login", { email: name + "@test.invalid", password })).tokens
    .accessToken;
test("identity, rotation, replay, logout and password reset", async () => {
  const email = randomUUID() + "@test.invalid",
    input = { email, password },
    reg = { ...input, fullName: "Test" };
  const read = () =>
    new URL(
      JSON.parse(fs.readFileSync(".local/mail/" + digest(email) + ".json"))
        .text,
    ).searchParams.get("token");
  await api("auth/me", null, null, 401);
  await api("auth/register", { ...reg, role: "lecturer" }, null, 400);
  await api("auth/register", reg);
  await api("auth/register", reg, null, 409);
  await api("auth/login", input, null, 403);
  await api("auth/verify-email", { token: read() });
  await api("auth/verify-email", { token: read() }, null, 401);
  await api("auth/login", { email, password: password + "!" }, null, 401);
  const login = async () => (await api("auth/login", input)).tokens;
  const a = await login();
  await api("users/me", { role: "lecturer" }, a.accessToken, 400, "PATCH");
  const b = (await api("auth/refresh", { refreshToken: a.refreshToken }))
    .tokens;
  await api("auth/me", null, a.accessToken, 401);
  await api("auth/me", null, b.accessToken);
  await api("auth/refresh", { refreshToken: a.refreshToken }, null, 401);
  await api("auth/me", null, b.accessToken, 401);
  const c = await login();
  await api("auth/logout", { refreshToken: c.refreshToken });
  await api("auth/me", null, c.accessToken, 401);
  const d = await login();
  assert.deepEqual(
    await api("auth/forgot-password", { email }),
    await api("auth/forgot-password", { email: "absent@test.invalid" }),
  );
  await api("auth/reset-password", { token: read(), password: randomUUID() });
  await api("auth/me", null, d.accessToken, 401);
  await api("auth/login", input, null, 401);
});
test("web session requires origin and cookie, never exposes refresh in JSON", async () => {
  const origin = process.env.WEB_ORIGIN;
  const response = await fetch(url + "/v1/auth/login", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ email: "a@test.invalid", password }),
  });
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly.*SameSite=Strict/);
  assert.equal((await response.json()).data.tokens.refreshToken, undefined);
  await api("auth/refresh", {}, null, 403, "POST", {
    origin: "https://other.invalid",
    cookie,
  });
  await api("auth/refresh", {}, null, 201, "POST", { origin, cookie });
});

test("provisioned identities have distinct roles and safe profiles", async () => {
  for (const [name, role] of [
    ["x", "lecturer"],
    ["b", "student"],
  ]) {
    const me = await api("auth/me", null, await sign(name));
    assert.equal(me.role, role);
    assert.ok(!me.passwordHash);
  }
});

const people = {};
async function actors() {
  if (!people.x)
    for (const n of ["x", "a", "y", "b"]) people[n] = await sign(n);
  return people;
}
async function course(x, autoJoin = false) {
  return api(
    "classes",
    { name: randomUUID(), subject: "Web", semester: "2026", autoJoin },
    x,
  );
}
test("enrollment serializes joins, scopes roster and respects archive", async () => {
  const { x, a, y, b } = await actors();
  const { id, code } = await course(x);
  const path = "classes/" + id;
  await api(path + "/enrollments", null, y, 404);
  await api(path, { archived: true }, y, 404, "PATCH");
  const join = () => api("classes/join", { code }, a);
  const [one, two] = await Promise.all([join(), join()]);
  assert.equal(one.status, "pending");
  assert.deepEqual(one, two);
  await api(path, null, a, 404);
  const decision = { studentId: one.studentId, status: "active" };
  await api(path + "/decision", decision, y, 404);
  await api(path + "/decision", decision, x);
  await api(path + "/decision", decision, x, 409);
  assert.equal((await api(path, null, a))._count.enrollments, 1);
  await api(path + "/enrollments", null, b, 404);
  await api(path + "/leave", {}, a);
  await api(path, null, a, 404);
  await api(path + "/invite", { email: "b@test.invalid" }, x);
  assert.equal((await api("classes/join", { code }, b)).status, "active");
  await api(path, { archived: true }, x, 200, "PATCH");
  await api("classes/join", { code }, a, 409);
  await api(path, { name: "oops" }, x, 409, "PATCH");
});

async function joined() {
  const { x, a, y, b } = await actors(),
    cls = await course(x, true);
  const join = (access) => api("classes/join", { code: cls.code }, access);
  const member = await join(a);
  return {
    x,
    a,
    y,
    b,
    cls,
    root: "classes/" + cls.id,
    join,
    studentId: member.studentId,
  };
}
test("visibility, notes, progress and archive", async () => {
  const { x, a, b, root, join } = await joined();
  const input = { title: "Topic", content: "Private class text" };
  const future = new Date(Date.now() + 86400000).toISOString();
  const hidden = await api(
    root + "/announcements",
    { ...input, publishAt: future },
    x,
  );
  await api("announcements/" + hidden.id, null, a, 404);
  const post = await api(root + "/announcements", input, x);
  const link = "announcements/" + post.id;
  await api(link, null, b, 404);
  await api(link + "/comments", { content: "hello" }, a);
  assert.equal((await api(link, null, x)).comments.length, 1);
  const l = await api(
    root + "/lessons",
    { ...input, chapter: "First", order: 1, kind: "reading" },
    x,
  );
  const path = "lessons/" + l.id;
  await api(path, null, a, 404);
  await api(path, { publishAt: future }, x, 200, "PATCH");
  await api(path, null, a, 404);
  await api(path, { publishAt: new Date().toISOString() }, x, 200, "PATCH");
  await api(path, null, b, 404);
  const n = await api(path + "/notes", { seconds: 2, content: "only A" }, a);
  await api(path + "/progress", { completed: true }, a);
  await join(b);
  const other = await api(path, null, b);
  assert.deepEqual(other.notes, []);
  assert.deepEqual(other.progress, []);
  await api("notes/" + n.id, null, b, 404, "DELETE");
  assert.equal((await api(path, null, a)).progress[0].completed, true);
  await api(root, { archived: true }, x, 200, "PATCH");
  await api(link + "/comments", { content: "blocked" }, a, 409);
});
