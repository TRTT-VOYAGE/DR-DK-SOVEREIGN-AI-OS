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
