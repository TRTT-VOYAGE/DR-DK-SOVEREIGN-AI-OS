import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTruthGuard, parseTruthGuardContract, pathMatchesAllowlist } from "../../scripts/truth-guard/guard-core.mjs";

const sampleAllowlist = ["tests/truth-guard/**", "scripts/truth-guard/**", "docs/governance/truth-guard/**"];
const rootBody = "Lineage-Mode: root\nClaimed-Loop: 001\nClaimed-Files: 1";
const childBody = (loop = "003", files = 1) => `Lineage-Mode: child\nParent-Loop: #728\nClaimed-Loop: ${loop}\nClaimed-Files: ${files}`;
const maintenanceBody = (files = 1) => `Lineage-Mode: maintenance\nClaimed-Files: ${files}`;
const resolved003 = { status: "resolved", parentPr: 728, expectedLoop: "003" };

test("root 001 accepted with one proven changed file", () => assert.equal(evaluateTruthGuard({ body: rootBody, changedPaths: ["docs/root.md"] }).status, "PASS"));
test("child of parent 002 accepts shared resolver result 003", () => assert.equal(evaluateTruthGuard({ body: childBody(), changedPaths: ["src/a.js"], parentResolution: resolved003 }).status, "PASS"));
test("first sibling 003-A accepted from shared resolver", () => assert.equal(evaluateTruthGuard({ body: childBody("003-A"), changedPaths: ["src/a.js"], parentResolution: { ...resolved003, expectedLoop: "003-A" } }).status, "PASS"));
test("second sibling 003-B accepted from shared resolver", () => assert.equal(evaluateTruthGuard({ body: childBody("003-B"), changedPaths: ["src/b.js"], parentResolution: { ...resolved003, expectedLoop: "003-B" } }).status, "PASS"));
test("wrong 004 claim blocked when parent resolver says 003", () => assert.equal(evaluateTruthGuard({ body: childBody("004"), changedPaths: ["src/a.js"], parentResolution: resolved003 }).status, "BLOCKED"));
test("missing parent lineage entry fails closed", () => assert.equal(evaluateTruthGuard({ body: childBody(), changedPaths: ["src/a.js"], parentResolution: { status: "missing", parentPr: 728 } }).status, "BLOCKED"));
test("parent lookup error fails closed", () => assert.equal(evaluateTruthGuard({ body: childBody(), changedPaths: ["src/a.js"], parentResolution: { status: "error", parentPr: 728 } }).status, "BLOCKED"));
test("declared parent must match resolved parent", () => assert.equal(evaluateTruthGuard({ body: childBody(), changedPaths: ["src/a.js"], parentResolution: { ...resolved003, parentPr: 729 } }).status, "BLOCKED"));
test("missing Lineage-Mode blocked", () => assert.equal(evaluateTruthGuard({ body: "Claimed-Loop: 001\nClaimed-Files: 1", changedPaths: ["a"] }).status, "BLOCKED"));
test("duplicate contract field blocked", () => assert.match(parseTruthGuardContract(rootBody + "\nLineage-Mode: maintenance").error, /Duplicate field/));
test("claimed one file versus actual two blocked", () => assert.equal(evaluateTruthGuard({ body: childBody("003", 1), changedPaths: ["a", "b"], parentResolution: resolved003 }).status, "BLOCKED"));
test("missing diff evidence fails closed", () => assert.equal(evaluateTruthGuard({ body: rootBody, changedPaths: null }).status, "BLOCKED"));
test("maintenance fixture paths pass without product lineage", () => assert.equal(evaluateTruthGuard({ body: maintenanceBody(), changedPaths: ["tests/truth-guard/case.mjs"], maintenanceAllowlist: sampleAllowlist }).status, "POLICY_PASS_NO_LINEAGE"));
test("maintenance path outside allowlist blocked", () => assert.equal(evaluateTruthGuard({ body: maintenanceBody(), changedPaths: ["src/product.js"], maintenanceAllowlist: sampleAllowlist }).status, "BLOCKED"));
test("missing maintenance allowlist fails closed", () => assert.equal(evaluateTruthGuard({ body: maintenanceBody(), changedPaths: ["tests/truth-guard/case.mjs"], maintenanceAllowlist: [] }).status, "BLOCKED"));
test("maintenance cannot claim product loop or parent", () => assert.equal(evaluateTruthGuard({ body: "Lineage-Mode: maintenance\nParent-Loop: #728\nClaimed-Loop: 003\nClaimed-Files: 1", changedPaths: ["tests/truth-guard/case.mjs"], maintenanceAllowlist: sampleAllowlist }).status, "BLOCKED"));
test("duplicate diff paths blocked", () => assert.equal(evaluateTruthGuard({ body: childBody("003", 2), changedPaths: ["a", "a"], parentResolution: resolved003 }).status, "BLOCKED"));
test("root cannot claim parent or non-001 loop", () => assert.equal(evaluateTruthGuard({ body: "Lineage-Mode: root\nParent-Loop: #728\nClaimed-Loop: 002\nClaimed-Files: 1", changedPaths: ["a"] }).status, "BLOCKED"));
test("allowlist supports exact paths and explicit directory prefixes only", () => {
  assert.equal(pathMatchesAllowlist(".github/workflows/loop-lineage.yml", [".github/workflows/loop-lineage.yml"]), true);
  assert.equal(pathMatchesAllowlist(".github/workflows/unrelated.yml", [".github/workflows/loop-lineage.yml"]), false);
  assert.equal(pathMatchesAllowlist("tests/truth-guard/a.mjs", ["tests/truth-guard/**"]), true);
  assert.equal(pathMatchesAllowlist("tests/other/a.mjs", ["tests/truth-guard/**"]), false);
});
