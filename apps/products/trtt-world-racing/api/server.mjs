import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const MAX_BODY = 64 * 1024;
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TRACKS = new Set(["sardinia", "midnight", "highland"]);
const CARS = new Set(["apex", "vortex", "solstice"]);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
}
function cleanText(value, max) { return typeof value === "string" ? value.trim().replace(/[<>\u0000-\u001f]/g, "").slice(0, max) : ""; }
function encode(value) { return Buffer.from(value).toString("base64url"); }
function sign(value, secret) { return createHmac("sha256", secret).update(value).digest("base64url"); }
function makeToken(user, secret, now = Date.now()) {
  const head = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = encode(JSON.stringify({ sub: user.id, email: user.email, name: user.display_name, iat: Math.floor(now / 1000), exp: Math.floor(now / 1000) + TOKEN_TTL_SECONDS }));
  const unsigned = head + "." + body;
  return unsigned + "." + sign(unsigned, secret);
}
function readToken(token, secret, now = Date.now()) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const expected = sign(parts[0] + "." + parts[1], secret);
  const a = Buffer.from(parts[2]), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (!payload.sub || !Number.isInteger(payload.exp) || payload.exp <= Math.floor(now / 1000)) return null;
    return payload;
  } catch { return null; }
}
function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  const derived = scryptSync(password, salt, 64).toString("hex");
  return salt + ":" + derived;
}
function verifyPassword(password, stored) {
  if (typeof stored !== "string" || !stored.includes(":")) return false;
  const [salt, expectedHex] = stored.split(":");
  try {
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch { return false; }
}
async function readBody(request) {
  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY) throw Object.assign(new Error("Request too large"), { status: 413 });
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error("Invalid JSON"), { status: 400 }); }
}
function bearer(request) {
  const value = request.headers.get("authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}
function makePostgrestRepository({ url, key, fetchImpl = fetch }) {
  if (!url || !key) throw new Error("DATABASE_REST_URL and DATABASE_SERVICE_ROLE_KEY are required");
  const base = url.replace(/\/$/, "");
  const headers = { apikey: key, authorization: "Bearer " + key, "content-type": "application/json" };
  async function call(path, options = {}) {
    const response = await fetchImpl(base + "/" + path, { ...options, headers: { ...headers, ...(options.headers || {}) } });
    const text = await response.text();
    let value = null;
    try { value = text ? JSON.parse(text) : null; } catch { throw new Error("Database returned invalid JSON"); }
    if (!response.ok) throw new Error("Database request failed (" + response.status + ")");
    return value;
  }
  return {
    findUser: async email => (await call("racing_profiles?select=id,email,display_name,password_hash&email=eq." + encodeURIComponent(email) + "&limit=1"))?.[0] || null,
    createUser: async user => (await call("racing_profiles", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(user) }))?.[0] || null,
    getSave: async userId => (await call("racing_saves?select=save_data,updated_at&user_id=eq." + encodeURIComponent(userId) + "&limit=1"))?.[0] || null,
    putSave: async (userId, saveData) => (await call("racing_saves?on_conflict=user_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify({ user_id: userId, save_data: saveData, updated_at: new Date().toISOString() }) }))?.[0] || null,
    healthCheck: async () => await call("racing_profiles?select=id&limit=1"),
    listScores: async () => await call("racing_scores?select=id,display_name,track_id,car_id,score,distance_m,duration_ms,created_at&order=score.desc,created_at.asc&limit=50"),
    addScore: async score => (await call("racing_scores", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(score) }))?.[0] || null
  };
}

export function createHandler({ repository, tokenSecret = process.env.AUTH_TOKEN_SECRET, now = () => Date.now(), limit = 30 } = {}) {
  if (!repository) throw new Error("A repository adapter is required");
  const secret = tokenSecret || "";
  const hits = new Map();
  return async function handle(request) {
    const url = new URL(request.url);
    const route = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { allow: "GET,POST,PUT,OPTIONS" } });
    if (route === "/api/health" && request.method === "GET") {
      if (Buffer.byteLength(secret, "utf8") < 32) return json({ ok: false, error: "Authentication service is not configured." }, 503);
      try {
        if (typeof repository.healthCheck === "function") await repository.healthCheck();
        return json({ ok: true, service: "trtt-world-racing-api", version: "0.1.0", database: typeof repository.healthCheck === "function" ? "connected" : "adapter-not-configured" });
      } catch {
        return json({ ok: false, error: "Database readiness check failed." }, 503);
      }
    }
    if (!route.startsWith("/api/")) return json({ error: "Not found" }, 404);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const stamp = now();
    const bucket = hits.get(ip) || [];
    const recent = bucket.filter(time => stamp - time < 60_000);
    if (recent.length >= limit) return json({ error: "Too many requests. Try again shortly." }, 429);
    recent.push(stamp); hits.set(ip, recent);
    if (Buffer.byteLength(secret, "utf8") < 32) return json({ error: "Authentication service is not configured" }, 503);

    let body = {};
    if (["POST", "PUT"].includes(request.method)) {
      try { body = await readBody(request); } catch (error) { return json({ error: error.message }, error.status || 400); }
    }

    try {
      if (route === "/api/auth/register" && request.method === "POST") {
        const email = cleanText(body.email, 254).toLowerCase();
        const password = typeof body.password === "string" ? body.password : "";
        const displayName = cleanText(body.displayName, 20);
        if (!EMAIL_RE.test(email)) return json({ error: "Enter a valid email address." }, 400);
        if (password.length < 12 || password.length > 128) return json({ error: "Password must be 12–128 characters." }, 400);
        if (displayName.length < 2) return json({ error: "Driver name must contain at least 2 characters." }, 400);
        if (await repository.findUser(email)) return json({ error: "Unable to create account with those details." }, 409);
        const user = await repository.createUser({ email, display_name: displayName, password_hash: hashPassword(password) });
        if (!user?.id) return json({ error: "Account could not be created." }, 502);
        return json({ token: makeToken(user, secret, stamp), user: { id: user.id, email: user.email, displayName: user.display_name } }, 201);
      }
      if (route === "/api/auth/login" && request.method === "POST") {
        const email = cleanText(body.email, 254).toLowerCase();
        const password = typeof body.password === "string" ? body.password : "";
        const user = await repository.findUser(email);
        if (!user || !verifyPassword(password, user.password_hash)) return json({ error: "Email or password is incorrect." }, 401);
        return json({ token: makeToken(user, secret, stamp), user: { id: user.id, email: user.email, displayName: user.display_name } });
      }
      if (route === "/api/leaderboard" && request.method === "GET") return json({ entries: await repository.listScores() || [] });
      const payload = readToken(bearer(request), secret, stamp);
      if (!payload) return json({ error: "Sign in to continue." }, 401);
      if (route === "/api/auth/me" && request.method === "GET") return json({ user: { id: payload.sub, email: payload.email, displayName: payload.name } });
      if (route === "/api/save" && request.method === "GET") {
        const save = await repository.getSave(payload.sub);
        return json({ save: save?.save_data || null, updatedAt: save?.updated_at || null });
      }
      if (route === "/api/save" && request.method === "PUT") {
        if (!body.save || typeof body.save !== "object" || Array.isArray(body.save)) return json({ error: "Save must be a JSON object." }, 400);
        if (JSON.stringify(body.save).length > 32_000) return json({ error: "Save is larger than 32 KB." }, 413);
        const saved = await repository.putSave(payload.sub, body.save);
        return json({ ok: true, updatedAt: saved?.updated_at || new Date(stamp).toISOString() });
      }
      if (route === "/api/leaderboard" && request.method === "POST") {
        const score = Number(body.score), distance = Number(body.distanceM), duration = Number(body.durationMs);
        const trackId = cleanText(body.trackId, 24), carId = cleanText(body.carId, 24);
        if (!Number.isSafeInteger(score) || score < 0 || score > 100_000 || !Number.isSafeInteger(distance) || distance < 0 || distance > 100_000 || !Number.isSafeInteger(duration) || duration < 10_000 || duration > 3_600_000 || !TRACKS.has(trackId) || !CARS.has(carId)) return json({ error: "Race result is outside accepted limits." }, 400);
        const saved = await repository.addScore({ user_id: payload.sub, display_name: cleanText(payload.name, 20), score, distance_m: distance, duration_ms: duration, track_id: trackId, car_id: carId });
        return json({ ok: true, entry: saved }, 201);
      }
      return json({ error: "Not found" }, 404);
    } catch (error) {
      // Never log credentials, request bodies, tokens or database responses.
      return json({ error: "Service temporarily unavailable." }, 503);
    }
  };
}

export { makePostgrestRepository };
