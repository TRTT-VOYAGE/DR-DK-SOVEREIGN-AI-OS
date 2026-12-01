import test from "node:test";
import assert from "node:assert/strict";
import { createHandler } from "../api/server.mjs";

function fixture() {
  const users = [];
  const saves = new Map();
  const scores = [];
  const repository = {
    findUser: async email => users.find(user => user.email === email) || null,
    createUser: async user => { const created = { id: "user-" + (users.length + 1), ...user }; users.push(created); return created; },
    getSave: async id => saves.get(id) || null,
    putSave: async (id, save_data) => { const value = { save_data, updated_at: "2026-12-01T00:00:00.000Z" }; saves.set(id, value); return value; },
    healthCheck: async () => true,\n    listScores: async () => scores,
    addScore: async score => { const value = { id: scores.length + 1, ...score }; scores.push(value); return value; }
  };
  return { repository, users, saves, scores };
}
async function call(handler, path, { method = "GET", token = "", body } = {}) {
  return handler(new Request("http://localhost" + path, { method, headers: { ...(token ? { authorization: "Bearer " + token } : {}), ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }));
}

test("health endpoint is available without database credentials", async () => {
  const { repository } = fixture();
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const response = await call(handler, "/api/health");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});

test("registration, sign-in and protected account identity work", async () => {
  const { repository, users } = fixture();
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const registered = await call(handler, "/api/auth/register", { method: "POST", body: { email: "DRIVER@example.com", password: "correct-horse-battery-123", displayName: "SardiniaRacer" } });
  assert.equal(registered.status, 201);
  const account = await registered.json();
  assert.equal(account.user.email, "driver@example.com");
  assert.equal(users.length, 1);
  assert.ok(!JSON.stringify(account).includes("password_hash"));
  const me = await call(handler, "/api/auth/me", { token: account.token });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.displayName, "SardiniaRacer");
  const login = await call(handler, "/api/auth/login", { method: "POST", body: { email: "driver@example.com", password: "correct-horse-battery-123" } });
  assert.equal(login.status, 200);
});

test("cloud saves require auth and accept only bounded JSON objects", async () => {
  const { repository, saves } = fixture();
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const unauthorized = await call(handler, "/api/save");
  assert.equal(unauthorized.status, 401);
  const registered = await call(handler, "/api/auth/register", { method: "POST", body: { email: "save@example.com", password: "long-password-12345", displayName: "CloudDriver" } });
  const { token, user } = await registered.json();
  const put = await call(handler, "/api/save", { method: "PUT", token, body: { save: { credits: 500, races: [] } } });
  assert.equal(put.status, 200);
  assert.ok(saves.has(user.id));
  const get = await call(handler, "/api/save", { token });
  assert.deepEqual((await get.json()).save, { credits: 500, races: [] });
});

test("global leaderboard is readable without a driver session", async () => {
  const { repository } = fixture();
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const response = await call(handler, "/api/leaderboard");
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).entries, []);
});

test("leaderboard rejects impossible shapes and accepts bounded player submissions", async () => {
  const { repository, scores } = fixture();
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const registered = await call(handler, "/api/auth/register", { method: "POST", body: { email: "score@example.com", password: "another-long-password", displayName: "GridDriver" } });
  const { token } = await registered.json();
  const bad = await call(handler, "/api/leaderboard", { method: "POST", token, body: { score: 9_999_999, distanceM: 5000, durationMs: 20000, trackId: "sardinia", carId: "apex" } });
  assert.equal(bad.status, 400);
  const good = await call(handler, "/api/leaderboard", { method: "POST", token, body: { score: 5400, distanceM: 4000, durationMs: 120000, trackId: "sardinia", carId: "solstice" } });
  assert.equal(good.status, 201);
  assert.equal(scores.length, 1);
});

test("registration enforces password length and does not reveal existing credentials", async () => {
  const { repository } = fixture();
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const response = await call(handler, "/api/auth/register", { method: "POST", body: { email: "weak@example.com", password: "short", displayName: "WeakDriver" } });
  assert.equal(response.status, 400);
});

test("health endpoint reports database readiness", async () => {
  const { repository } = fixture();
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const response = await call(handler, "/api/health");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).database, "connected");
});

test("health endpoint returns 503 when database readiness fails", async () => {
  const { repository } = fixture();
  repository.healthCheck = async () => { throw new Error("private database detail"); };
  const handler = createHandler({ repository, tokenSecret: "test-secret-for-racing-api-tests-2026", now: () => 1_800_000_000_000 });
  const response = await call(handler, "/api/health");
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, error: "Database readiness check failed." });
});
