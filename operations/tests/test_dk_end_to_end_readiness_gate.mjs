import test from "node:test";
import assert from "node:assert/strict";
import {runEndToEndReadinessGate} from "../scripts/dk_end_to_end_readiness_gate.mjs";

test("Trigger 006 composes ingress, private runtime, executor and D1 readiness in one stack",async()=>{
  const receipt=await runEndToEndReadinessGate({clock:()=>"2026-12-03T00:00:00.000Z"});
  assert.equal(receipt.trigger_id,6);
  assert.equal(receipt.execution_status,"completed");
  assert.equal(receipt.readiness,"contract_verified");
  assert.equal(receipt.scenarios.length,6);
  assert.ok(receipt.scenarios.every(item=>item.passed));
  const healthy=receipt.scenarios.find(item=>item.name==="healthy_full_stack");
  assert.equal(healthy.readiness.http_status,200);
  assert.deepEqual(healthy.readiness.components,{d1:"ready",private_runtime:"ready",agent_executor:"configured"});
});

test("Trigger 006 fails closed for missing D1, runtime, ingress, callback secret and executor credentials",async()=>{
  const receipt=await runEndToEndReadinessGate();
  for(const name of ["missing_d1_binding","missing_runtime_binding","missing_runtime_ingress_binding","missing_runtime_callback_secret","missing_executor_credentials"]) {
    const scenario=receipt.scenarios.find(item=>item.name===name);
    assert.ok(scenario,name+" scenario exists");
    assert.equal(scenario.passed,true,name+" must match the fail-closed contract");
    assert.equal(scenario.readiness.http_status,503,name+" must fail readiness");
    assert.equal(scenario.readiness.readiness,"not_ready",name+" must report not_ready");
  }
});

test("Trigger 006 keeps liveness alive when readiness is degraded",async()=>{
  const receipt=await runEndToEndReadinessGate();
  for(const scenario of receipt.scenarios) {
    assert.equal(scenario.liveness.http_status,200);
    assert.equal(scenario.liveness.status,"alive");
    assert.equal(scenario.liveness.readiness,"not_checked");
  }
});

test("Trigger 006 receipt explicitly excludes production contact and fixture credentials",async()=>{
  const receipt=await runEndToEndReadinessGate();
  assert.equal(receipt.production_ingress_contacted,false);
  assert.equal(receipt.production_d1_contacted,false);
  assert.equal(receipt.production_runtime_contacted,false);
  assert.equal(receipt.production_executor_contacted,false);
  const serialized=JSON.stringify(receipt);
  for(const value of ["6021380","188165628","PRIVATE KEY","1".repeat(64),"2".repeat(64),"3".repeat(64)])assert.equal(serialized.includes(value),false);
  assert.equal(serialized.includes("fixture-only"),false);
});

test("Trigger 006 does not expose handler exceptions or fixture details",async()=>{
  const serialized=JSON.stringify(await runEndToEndReadinessGate()).toLowerCase();
  for(const value of ["BEGIN PRIVATE KEY","fixture-only","Error:","TypeError:","github_app_private_key"])assert.equal(serialized.toLowerCase().includes(value.toLowerCase()),false);
});
