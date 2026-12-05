import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const report = JSON.parse(await readFile(new URL("../inventory/t31-github-owner-inventory-2026-12-05.json", import.meta.url), "utf8"));
test("T-31 owner inventory is complete for its recorded search result", () => {
 assert.equal(report.owner, "TRTT-VOYAGE"); assert.equal(report.counts.total_owner_repositories, 237); assert.equal(report.counts.forks, 226); assert.equal(report.counts.first_party_candidates, 11); assert.equal(report.repositories.length, 237); assert.equal(new Set(report.repositories.map(r => r.repository_id)).size, 237); assert.ok(report.repositories.every(r => r.repository.startsWith("TRTT-VOYAGE/"))); assert.ok(report.repositories.every(r => r.runtime_enabled === false)); assert.ok(report.repositories.every(r => r.enrollment_status === "DISCOVERED_NOT_ENROLLED")); assert.ok(report.repositories.every(r => r.allowed_operations.join(",") === "inspect,dry_run"));
});
test("T-31 does not imply authorship or upstream verification", () => {
 assert.ok(report.repositories.every(r => r.parent_metadata_status === "NOT_FETCHED")); assert.ok(report.repositories.every(r => r.product_role === "UNCLASSIFIED")); assert.match(report.coverage_status, /PARENT_METADATA_NOT_FETCHED/); assert.match(report.classification_notes.join(" "), /authorship and rights are not established/i);
});
