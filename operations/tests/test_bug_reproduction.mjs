import test from "node:test";
import assert from "node:assert/strict";
import { validateReproduction, reproduce } from "../../apps/workspaces/developer-tools/bug-repro-lab/bug-repro.mjs";

const spec = {
  schema_version: 1,
  title: "Checkout loses selected currency",
  fixture: { checkout: { currency: "USD", items: [{ sku: "A-1" }], ready: true } },
  checks: [
    { id: "currency", description: "Currency remains USD", path: "/checkout/currency", operator: "equals", value: "USD" },
    { id: "items", description: "Cart includes SKU A-1", path: "/checkout/items", operator: "includes", value: { sku: "A-1" } },
    { id: "ready", description: "Checkout is ready", path: "/checkout/ready", operator: "truthy" }
  ]
};

test("validates and reproduces a deterministic fixture", () => {
  const result = reproduce(spec);
  assert.equal(result.status, "REPRODUCED");
  assert.equal(result.checksPassed, 3);
  assert.equal(result.checksTotal, 3);
});
test("reports NOT_REPRODUCED when any observed check does not match", () => {
  const changed = { ...spec, fixture: { checkout: { currency: "EUR", items: [], ready: false } } };
  const result = reproduce(changed);
  assert.equal(result.status, "NOT_REPRODUCED");
  assert.equal(result.checksPassed, 0);
});
test("supports JSON Pointer escaping and array indexes", () => {
  const result = reproduce({ ...spec, fixture: { "a/b": { "~key": ["ok"] } }, checks: [
    { id: "escaped", description: "Escaped key resolves", path: "/a~1b/~0key/0", operator: "equals", value: "ok" }
  ] });
  assert.equal(result.status, "REPRODUCED");
});
test("supports exists, not_equals, includes, falsy and type operators", () => {
  const result = reproduce({ schema_version: 1, title: "operator coverage", fixture: { name: "TRTT", count: 0, tags: ["bug"] }, checks: [
    { id: "exists", description: "Name exists", path: "/name", operator: "exists" },
    { id: "different", description: "Count is not one", path: "/count", operator: "not_equals", value: 1 },
    { id: "contains", description: "Tags include bug", path: "/tags", operator: "includes", value: "bug" },
    { id: "zero", description: "Zero is falsy", path: "/count", operator: "falsy" },
    { id: "type", description: "Tags are array", path: "/tags", operator: "type", value: "array" }
  ] });
  assert.equal(result.status, "REPRODUCED");
});
test("treats missing paths as missing and never as an existing value", () => {
  const result = reproduce({ schema_version: 1, title: "missing path", fixture: {}, checks: [
    { id: "missing", description: "Path is absent", path: "/not-here", operator: "type", value: "missing" },
    { id: "exists", description: "Path must not exist", path: "/not-here", operator: "exists" }
  ] });
  assert.equal(result.status, "NOT_REPRODUCED");
  assert.equal(result.results[0].passed, true);
  assert.equal(result.results[1].passed, false);
});
test("rejects unknown schema versions and non-object fixtures", () => {
  assert.throws(() => validateReproduction({ ...spec, schema_version: 2 }), /schema_version/);
  assert.throws(() => validateReproduction({ ...spec, fixture: [] }), /fixture/);
});
test("rejects duplicate or malformed check identifiers", () => {
  const duplicate = { ...spec, checks: [spec.checks[0], { ...spec.checks[1], id: spec.checks[0].id }] };
  assert.throws(() => validateReproduction(duplicate), /unique/);
});
test("rejects unsupported operators and malformed JSON Pointer escapes", () => {
  assert.throws(() => validateReproduction({ ...spec, checks: [{ ...spec.checks[0], operator: "eval" }] }), /Unsupported/);
  assert.throws(() => validateReproduction({ ...spec, checks: [{ ...spec.checks[0], path: "/bad~2escape" }] }), /escape/);
});
test("blocks prototype-related object paths", () => {
  assert.throws(() => validateReproduction({ ...spec, checks: [{ ...spec.checks[0], path: "/constructor/prototype" }] }), /blocked/);
});
test("enforces check count and payload size bounds", () => {
  assert.throws(() => validateReproduction({ ...spec, checks: [] }), /1–100/);
  assert.throws(() => validateReproduction({ ...spec, fixture: { data: "x".repeat(270000) } }), /256 KB/);
});
test("does not execute arbitrary strings or JavaScript expressions", () => {
  const payload = "globalThis.__bugReproExecuted = true";
  const result = reproduce({ ...spec, fixture: { payload }, checks: [
    { id: "literal", description: "Treat source-like text as data", path: "/payload", operator: "equals", value: payload }
  ] });
  assert.equal(result.status, "REPRODUCED");
  assert.equal(globalThis.__bugReproExecuted, undefined);
});
