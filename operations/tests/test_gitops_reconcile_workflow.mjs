import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const workflow = await readFile(new URL("../.github/workflows/gitops-repository-reconciliation.yml", import.meta.url), "utf8");
const docs = await readFile(new URL("../docs/DR-DK-GITOPS-REPOSITORY-RECONCILIATION.md", import.meta.url), "utf8");
test("scheduled and manual reconciliation are enabled", () => {
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /cron:/);
});
test("workflow requires the owner-approved read-only credential and fails closed", () => {
  assert.match(workflow, /DRDK_REPOSITORY_READ_TOKEN/);
  assert.match(workflow, /Refusing to publish an incomplete fleet snapshot/);
  assert.doesNotMatch(workflow, /DRDK_REPOSITORY_READ_TOKEN.*GITHUB_TOKEN/);
});
test("workflow proposes changes by PR and never enables auto-merge", () => {
  assert.match(workflow, /peter-evans\/create-pull-request@v7/);
  assert.match(workflow, /pull-requests: write/);
  assert.match(workflow, /automation\/gitops-repository-network-reconcile/);
  assert.doesNotMatch(workflow, /auto-merge|gh pr merge|merge_pull_request/i);
});
test("operating contract documents approval and non-destructive boundaries", () => {
  assert.match(docs, /Owner reviews the diff/);
  assert.match(docs, /never writes to main/);
  assert.match(docs, /no auto-merge/i);
  assert.match(docs, /not proof of authorship/);
});

const desiredState = JSON.parse(await readFile(new URL("../registry/desired-state-nine-core-repositories.json", import.meta.url), "utf8"));
test("desired-state registry contains exactly nine unique, safe core repositories", () => {
  assert.equal(desiredState.repositories.length, 9);
  const names = desiredState.repositories.map((item) => item.repository);
  assert.equal(new Set(names).size, 9);
  assert.ok(names.includes("TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS"));
  assert.ok(names.includes("TRTT-VOYAGE/DK-IDEAS-GODOWN"));
  assert.ok(desiredState.repositories.every((item) => item.runtime_enabled === false));
  assert.equal(desiredState.global_safety.direct_default_branch_writes, false);
  assert.equal(desiredState.global_safety.auto_merge, false);
  assert.equal(desiredState.global_safety.auto_deploy, false);
});
test("desired-state dependency references resolve within the nine-repository registry", () => {
  const names = new Set(desiredState.repositories.map((item) => item.repository));
  for (const item of desiredState.repositories) {
    for (const dependency of item.depends_on) assert.ok(names.has(dependency), `${item.repository} -> ${dependency}`);
  }
});

const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
test("README distinguishes nine designated core repositories from broader fleet discovery", () => {
  assert.match(readme, /NINE DESIGNATED CORE REPOSITORIES/);
  assert.doesNotMatch(readme, /ELEVEN CORE REPOSITORIES/);
});

test("workflow runs desired-state reconciliation and includes its report in the PR", () => {
  assert.match(workflow, /node scripts\/drdk_desired_state_reconcile\.mjs/);
  assert.match(workflow, /inventory\/core-repository-reconciliation\.json/);
  assert.match(workflow, /tests\/test_drdk_desired_state_reconcile\.mjs/);
});

test("fleet reconciliation workflow uses valid multiline YAML for PR paths and body", () => {
  assert.match(workflow, /add-paths: \\|\\n\\s+inventory\\/live-repository-network-inventory\\.json\\n\\s+inventory\\/core-repository-reconciliation\\.json/);
  assert.doesNotMatch(workflow, /add-paths: \\|\\\\n/);
  assert.doesNotMatch(workflow, /GET requests\\.\\\\n\\s+- Reconcile/);
test("all nine designated repositories declare the live-verified main default branch", () => {
  assert.ok(desiredState.repositories.every((item) => item.default_branch === "main"));
});
