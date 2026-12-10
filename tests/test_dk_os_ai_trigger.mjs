import test from "node:test";
import assert from "node:assert/strict";
import {loadRegistry,resolveTrigger,createReceipt} from "../scripts/dk_os_ai_trigger.mjs";

test("registry contains exactly 50 unique triggers with stable IDs",async()=>{
 const r=await loadRegistry();
 assert.equal(r.total_triggers,50);
 assert.equal(r.triggers.length,50);
 assert.deepEqual(r.triggers.map(x=>x.id),Array.from({length:50},(_,i)=>i+1));
 assert.equal(new Set(r.triggers.map(x=>x.key)).size,50);
});
test("only explicit dispatch contracts execute; other IDs fail closed",async()=>{
 const r=await loadRegistry();
 for(const id of [1,2,3,4,5,6,7,8])assert.equal(resolveTrigger(id,r).status,"implemented");
 for(const id of [37,40,41,42,44,45,46,47,48,50])assert.throws(()=>resolveTrigger(id,r),/no explicit deterministic dispatch\/receipt contract/);
 assert.throws(()=>resolveTrigger(51,r),/1 through 50/);
 for(const id of [0,101,"abc","1.5"])assert.throws(()=>resolveTrigger(id,r),/trigger_id/);
});
test("Trigger 001 receipt records evidence and does not claim model execution",async()=>{
 const t=resolveTrigger(1,await loadRegistry());
 const r=createReceipt({trigger:t,taskId:"TRTT-20261203-DK001-R1",runId:"12345",runNumber:"1",sha:"a".repeat(40),ref:"feature/test",eventName:"push",runUrl:"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/12345",timestamp:"2026-12-03T00:00:00.000Z"});
 assert.equal(r.execution_status,"completed");
 assert.equal(r.model_runtime_invoked,false);
 assert.ok(r.evidence_commands.length>=3);
 assert.match(r.workflow.url,/actions\/runs\/12345$/);
});
test("Trigger 008 receipt is explicit about fake-only, non-production callback audit",async()=>{
 const t=resolveTrigger(8,await loadRegistry());
 const r=createReceipt({trigger:t,taskId:"TRTT-20261205-DK008-R1",runId:"12345",runNumber:"1",sha:"b".repeat(40),ref:"feature/test",eventName:"workflow_dispatch",runUrl:"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/12345",timestamp:"2026-12-05T00:00:00.000Z"});
 assert.equal(r.trigger_id,8);
 assert.equal(r.model_runtime_invoked,false);
 assert.equal(r.production_contact_flags.production_ingress_contacted,false);
 assert.equal(r.production_contact_flags.production_runtime_contacted,false);
 assert.deepEqual(r.evidence_commands,["node --test tests/test_dk_callback_integrity_audit.mjs"]);
});
test("receipt refuses unsupported trigger and malformed task identity",async()=>{
 const r=await loadRegistry();
 assert.throws(()=>createReceipt({trigger:r.triggers[49],taskId:"TRTT-20261203-T050-R1"}),/no deterministic CI receipt contract/);
 assert.throws(()=>createReceipt({trigger:r.triggers[0],taskId:"main"}),/task_id/);
});
test("registry active set and implementation declarations remain internally consistent",async()=>{
 const r=await loadRegistry();
 const implemented=r.triggers.filter(x=>x.status==="implemented").map(x=>x.id);
 const planned=r.triggers.filter(x=>x.status==="planned");
 assert.equal(r.implemented_trigger_count,implemented.length);
 assert.deepEqual(r.active_trigger_ids,[1,2,3,4,5,6,7,8,37,40,41,42]);
 assert.deepEqual(implemented,Array.from({length:50},(_,i)=>i+1));
 assert.ok(r.active_trigger_ids.every(id=>implemented.includes(id)));
 assert.equal(planned.length,r.total_triggers-implemented.length);
});
