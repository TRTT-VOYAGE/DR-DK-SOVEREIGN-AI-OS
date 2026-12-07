import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {loadAndValidate,validateOperatingContract,FOUNDATION_IDS,DISPATCH_CONTRACT_IDS} from "../scripts/validate_drdk_operating_contract.mjs";

const root=process.cwd();
const base=async()=>{
 const read=p=>readFile(resolve(root,p),"utf8");
 const [manifest,registry,masterPrompt,ownerPolicy,governance,gitopsPolicy,securityPolicy,licensePolicy,capabilityPolicy,unifiedContract,executionPlan,memory,triggerWorkflow,workerWorkflow,triggerScript,liveWorkflow,liveProbeScript,liveProbeTests]=await Promise.all([
  read("config/drdk-os-operating-contract.json").then(JSON.parse),read("config/dk-100-trigger-registry.json").then(JSON.parse),read("docs/DR-DK-MASTER-OPERATING-PROMPT.md"),read("docs/DR-DK-OWNER-AUTHENTICITY-ANTI-FABRICATION.md"),read("wiki/Governance.md"),read("docs/DR-DK-GITOPS-AND-HEADLESS-CONTENT-PIPELINE.md"),read("docs/SECURITY-BASELINE.md"),read("docs/LICENSE-AND-PROVENANCE.md"),read("docs/DR-DK-CORE-CAPABILITY-PILLARS.md"),read("docs/DR-DK-UNIFIED-OPERATING-CONTRACT.md"),read("docs/DK-100-TRIGGER-EXECUTION-PLAN.md"),read("Diamond King/memory/trtt_memory_log.md"),read(".github/workflows/trtt-sovereign-trigger.yml"),read(".github/workflows/dk-os-ai-execution-worker.yml"),read("scripts/dk_os_ai_trigger.mjs"),read(".github/workflows/live-runtime-smoke-test.yml"),read("scripts/probe_live_kings_trigger_ingress.mjs"),read("tests/test_probe_live_kings_trigger_ingress.mjs")
 ]);
 return {manifest,registry,masterPrompt,ownerPolicy,governance,gitopsPolicy,securityPolicy,licensePolicy,capabilityPolicy,unifiedContract,executionPlan,memory,triggerWorkflow,workerWorkflow,triggerScript,liveWorkflow,liveProbeScript,liveProbeTests};
};

test("canonical contract matches registry, rules, memory and real workflow source",async()=>{
 const result=await loadAndValidate(root);
 assert.equal(result.ok,true,result.errors.join("\n"));
 assert.deepEqual(result.summary,{registered:100,implemented:68,planned:32,active:12,implementedButNotListedActive:56,implementedExecutionModes:["deterministic_ci"],manualDispatchContractIds:40,productionRuntime:"NOT_VERIFIED"});
});

test("registry count drift fails closed",async()=>{
 const input=await base();input.registry.implemented_trigger_count=67;
 const result=validateOperatingContract(input);
 assert.equal(result.ok,false);assert.ok(result.errors.some(x=>x.includes("implemented_trigger_count")));
});

test("unimplemented trigger cannot be listed active",async()=>{
 const input=await base();input.registry.active_trigger_ids=[...input.registry.active_trigger_ids,69];
 const result=validateOperatingContract(input);
 assert.equal(result.ok,false);assert.ok(result.errors.some(x=>x.includes("unimplemented trigger")));
});

test("deterministic CI cannot be silently promoted to live runtime",async()=>{
 const input=await base();input.registry.triggers[0].execution_mode="production_live";
 const result=validateOperatingContract(input);
 assert.equal(result.ok,false);assert.ok(result.errors.some(x=>x.includes("execution mode")));
});

test("dispatch coverage count remains explicit and bounded",()=>{
 assert.equal(FOUNDATION_IDS.length,32);assert.equal(DISPATCH_CONTRACT_IDS.length,40);
 assert.equal(new Set(DISPATCH_CONTRACT_IDS).size,40);
});
