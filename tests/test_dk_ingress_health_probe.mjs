import test from "node:test";
import assert from "node:assert/strict";
import {runIngressHealthProbe} from "../scripts/dk_ingress_health_probe.mjs";
function env({tables=["tasks","events","execution_attempts","checkpoints","owner_approvals","audit_log"],runtimeStatus="ready"}={}){
 return {
  TRTT_KING_DB:{prepare(){return {bind(...names){return {async all(){return {results:tables.filter(name=>names.includes(name)).map(name=>({name}))};}};}};},batch(){}},
  KING_RUNTIME:{async fetch(){return new Response(JSON.stringify({status:"alive",readiness:runtimeStatus,executor_configured:runtimeStatus==="ready"}),{status:200});}}
 };
}
test("Trigger 002 passes healthy liveness and readiness contracts",async()=>{
 const receipt=await runIngressHealthProbe({env:env()});
 assert.equal(receipt.trigger_id,2);assert.equal(receipt.execution_status,"completed");
 assert.equal(receipt.deployment_probe_performed,false);assert.deepEqual(receipt.probes.map(p=>p.passed),[true,true]);
});
test("Trigger 002 fails closed when D1 schema is incomplete",async()=>{
 const receipt=await runIngressHealthProbe({env:env({tables:["tasks","events"]})});
 assert.equal(receipt.execution_status,"failed");assert.equal(receipt.probes[1].http_status,503);
 assert.equal(receipt.probes[1].components.d1,"not_ready");
});
test("Trigger 002 fails closed when private runtime is not ready",async()=>{
 const receipt=await runIngressHealthProbe({env:env({runtimeStatus:"not_ready"})});
 assert.equal(receipt.execution_status,"failed");assert.equal(receipt.probes[1].http_status,503);
 assert.equal(receipt.probes[1].components.private_runtime,"not_ready");
});
test("Trigger 002 receipt says production was not probed and contains no credentials",async()=>{
 const receipt=await runIngressHealthProbe({env:env()});const serialized=JSON.stringify(receipt).toLowerCase();
 assert.equal(receipt.deployment_probe_performed,false);
 assert.equal(serialized.includes("authorization"),false);
 assert.equal(serialized.includes("secret"),false);
 assert.equal(serialized.includes("token"),false);
});
