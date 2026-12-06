const MAX_BYTES = 256 * 1024;
const MAX_CHECKS = 100;
const MAX_DEPTH = 32;
const BLOCKED_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const MISSING = Symbol("missing");

function fail(message) { throw new TypeError(message); }
function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function jsonEqual(left, right) {
  if (Object.is(left, right)) return true;
  if (left === null || right === null || typeof left !== "object" || typeof right !== "object") return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const a = Object.keys(left).sort(), b = Object.keys(right).sort();
  if (a.length !== b.length || a.some((key, index) => key !== b[index])) return false;
  return a.every(key => jsonEqual(left[key], right[key]));
}
function parsePointer(pointer) {
  if (typeof pointer !== "string" || (pointer !== "" && !pointer.startsWith("/"))) fail("Check path must be an RFC 6901 JSON Pointer");
  if (pointer === "") return [];
  const parts = pointer.slice(1).split("/").map(part => {
    if (/~(?![01])/.test(part)) fail("Check path contains an invalid JSON Pointer escape");
    const key = part.replace(/~1/g, "/").replace(/~0/g, "~");
    if (BLOCKED_KEYS.has(key)) fail("Check path contains a blocked object key");
    return key;
  });
  if (parts.length > MAX_DEPTH) fail("Check path exceeds the maximum depth");
  return parts;
}
function resolvePointer(root, parts) {
  let current = root;
  for (const part of parts) {
    if (current === null || typeof current !== "object") return MISSING;
    if (Array.isArray(current)) {
      if (!/^(0|[1-9]\d*)$/.test(part)) return MISSING;
      const index = Number(part);
      if (!Number.isSafeInteger(index) || index >= current.length) return MISSING;
      current = current[index];
    } else {
      if (!Object.hasOwn(current, part)) return MISSING;
      current = current[part];
    }
  }
  return current;
}
function valueType(value) {
  if (value === MISSING) return "missing";
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}
function evaluate(check, fixture) {
  const actual = resolvePointer(fixture, parsePointer(check.path));
  const expected = check.value;
  let passed = false;
  switch (check.operator) {
    case "exists": passed = actual !== MISSING; break;
    case "equals": passed = actual !== MISSING && jsonEqual(actual, expected); break;
    case "not_equals": passed = actual === MISSING || !jsonEqual(actual, expected); break;
    case "includes":
      passed = typeof actual === "string" ? actual.includes(expected) :
        Array.isArray(actual) ? actual.some(item => jsonEqual(item, expected)) : false;
      break;
    case "truthy": passed = actual !== MISSING && Boolean(actual); break;
    case "falsy": passed = actual !== MISSING && !actual; break;
    case "type": passed = valueType(actual) === expected; break;
    default: fail("Unsupported check operator: " + String(check.operator));
  }
  return {
    id: check.id,
    description: check.description,
    path: check.path,
    operator: check.operator,
    passed,
    actualType: valueType(actual),
    ...(actual === MISSING ? {} : { actual })
  };
}
export function validateReproduction(spec) {
  if (!isPlainObject(spec)) fail("Reproduction must be a JSON object");
  let serialized;
  try { serialized = JSON.stringify(spec); } catch { fail("Reproduction must contain JSON-safe values only"); }
  if (typeof serialized !== "string" || new TextEncoder().encode(serialized).length > MAX_BYTES) fail("Reproduction exceeds the 256 KB limit");
  if (spec.schema_version !== 1) fail("schema_version must equal 1");
  if (typeof spec.title !== "string" || !spec.title.trim() || spec.title.length > 160) fail("title must contain 1–160 characters");
  if (!isPlainObject(spec.fixture)) fail("fixture must be a JSON object");
  if (!Array.isArray(spec.checks) || spec.checks.length < 1 || spec.checks.length > MAX_CHECKS) fail("checks must contain 1–100 entries");
  const ids = new Set();
  for (const check of spec.checks) {
    if (!isPlainObject(check)) fail("Every check must be an object");
    if (typeof check.id !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(check.id)) fail("Every check needs a valid unique id");
    if (ids.has(check.id)) fail("Check ids must be unique");
    ids.add(check.id);
    if (typeof check.description !== "string" || !check.description.trim() || check.description.length > 240) fail("Every check needs a 1–240 character description");
    if (typeof check.path !== "string") fail("Every check needs a JSON Pointer path");
    parsePointer(check.path);
    if (!["exists", "equals", "not_equals", "includes", "truthy", "falsy", "type"].includes(check.operator)) fail("Unsupported check operator: " + String(check.operator));
    if (check.operator === "includes" && typeof check.value !== "string" && !Array.isArray(check.value)) fail("includes requires a string or array value");
    if (check.operator === "type" && !["missing", "null", "array", "object", "string", "number", "boolean"].includes(check.value)) fail("type requires a supported JSON type");
  }
  return spec;
}
export function reproduce(spec) {
  validateReproduction(spec);
  const checks = spec.checks.map(check => evaluate(check, spec.fixture));
  const passed = checks.filter(check => check.passed).length;
  return {
    title: spec.title,
    status: passed === checks.length ? "REPRODUCED" : "NOT_REPRODUCED",
    checksPassed: passed,
    checksTotal: checks.length,
    results: checks
  };
}
