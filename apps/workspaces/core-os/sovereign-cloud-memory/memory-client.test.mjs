import test from "node:test";
import assert from "node:assert/strict";
import { OWNER_EMAIL, isOwnerEmail, parseMemoryJson, buildActionBody, invokeMemoryFunction } from "./memory-client.js";

test("owner email gate accepts only the configured owner", () => {
  assert.equal(isOwnerEmail(OWNER_EMAIL), true);
  assert.equal(isOwnerEmail(" ENGRTAHER2017@GMAIL.COM "), true);
  assert.equal(isOwnerEmail("someone@example.com"), false);
  assert.equal(isOwnerEmail(null), false);
});

test("JSON validator accepts objects and scalar JSON", () => {
  assert.deepEqual(parseMemoryJson('{"a":1}'), { ok: true, value: { a: 1 }, error: null });
  assert.deepEqual(parseMemoryJson('"hello"'), { ok: true, value: "hello", error: null });
});

test("JSON validator rejects malformed input without throwing", () => {
  const result = parseMemoryJson('{"broken":');
  assert.equal(result.ok, false);
  assert.match(result.error, /JSON|property|position/i);
});

test("action mapping preserves payload and blocks unknown actions", () => {
  assert.deepEqual(buildActionBody("get", { namespace: "projects", record_key: "alpha" }), {
    action: "get", namespace: "projects", record_key: "alpha"
  });
  assert.throws(() => buildActionBody("delete"), /Unsupported/);
});

test("API client invokes only the named Edge Function and validates success", async () => {
  let observed;
  const fake = { functions: { invoke: async (name, options) => {
    observed = { name, options };
    return { data: { ok: true, records: [] }, error: null };
  } } };
  const result = await invokeMemoryFunction(fake, "list");
  assert.equal(observed.name, "owner-cloud-memory");
  assert.deepEqual(observed.options.body, { action: "list" });
  assert.deepEqual(result.records, []);
});

test("API client surfaces failed responses", async () => {
  const fake = { functions: { invoke: async () => ({ data: { error: "Owner access denied" }, error: { message: "403" } }) } };
  await assert.rejects(() => invokeMemoryFunction(fake, "audit"), /Owner access denied/);
});