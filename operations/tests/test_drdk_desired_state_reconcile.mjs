import test from "node:test";
import assert from "node:assert/strict";
import {reconcileCoreRepositories} from "../scripts/drdk_desired_state_reconcile.mjs";

const names = Array.from({length: 9}, (_, index) => "TRTT-VOYAGE/core-" + index);
const registry = {registry_id:"test-registry",owner:"TRTT-VOYAGE",repositories:names.map((repository)=>({repository}))};
const inventory = {repositories:names.map((full_name,index)=>({full_name,owner:"TRTT-VOYAGE",visibility:index===6||index===7?"private":"public",default_branch:"main",fork:false,classification:"owner_original"}))};

test("all nine declared repositories reconcile with observed metadata",()=>{
  const report=reconcileCoreRepositories(registry,inventory);
  assert.equal(report.overall,"RECONCILED");
  assert.equal(report.expected_count,9);
  assert.equal(report.counts.FOUND,9);
  assert.equal(report.runtime_integration,"NOT_TESTED");
  assert.equal(report.entries[6].visibility,"private");
});

test("missing core repository is reported as drift, not silently ignored",()=>{
  const report=reconcileCoreRepositories(registry,{repositories:inventory.repositories.slice(1)});
  assert.equal(report.overall,"DRIFT_DETECTED");
  assert.equal(report.counts.MISSING,1);
  assert.equal(report.entries[0].status,"MISSING");
});

test("duplicate observed identity is reported as drift",()=>{
  const report=reconcileCoreRepositories(registry,{repositories:[...inventory.repositories,inventory.repositories[0]]});
  assert.equal(report.counts.DUPLICATE,1);
  assert.equal(report.overall,"DRIFT_DETECTED");
});

test("owner mismatch is reported and unknown provenance remains unknown",()=>{
  const altered=inventory.repositories.map((record)=>({...record}));
  altered[0].owner="another-owner";
  altered[1].fork=null;
  altered[1].classification="unknown";
  const report=reconcileCoreRepositories(registry,{repositories:altered});
  assert.equal(report.entries[0].status,"OWNER_MISMATCH");
  assert.equal(report.entries[1].fork,null);
  assert.equal(report.entries[1].provenance,"unknown");
});

test("registry cardinality and uniqueness are enforced",()=>{
  assert.throws(()=>reconcileCoreRepositories({...registry,repositories:registry.repositories.slice(0,8)},inventory),/exactly nine/);
  assert.throws(()=>reconcileCoreRepositories({...registry,repositories:[...registry.repositories.slice(0,8),registry.repositories[0]]},inventory),/duplicate/);
});
