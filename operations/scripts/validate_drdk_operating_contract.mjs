import {readFile} from "node:fs/promises";
import {resolve} from "node:path";

export const FOUNDATION_IDS=[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,39,43,49];
export const DISPATCH_CONTRACT_IDS=[1,2,3,4,5,6,7,8,...FOUNDATION_IDS];
export const MEMORY_MARKER="drdk-unified-operating-contract-20261207";

export function validateOperatingContract(input){
 const errors=[];
 const add=(ok,message)=>{if(!ok)errors.push(message);};
 const {manifest,registry,masterPrompt,ownerPolicy,governance,gitopsPolicy,securityPolicy,licensePolicy,capabilityPolicy,unifiedContract,executionPlan,memory,triggerWorkflow,workerWorkflow,triggerScript,liveWorkflow,liveProbeScript,liveProbeTests}=input;
 const triggers=Array.isArray(registry?.triggers)?registry.triggers:[];
 const ids=triggers.map(t=>t.id);
 const implemented=triggers.filter(t=>t.status==="implemented");
 const planned=triggers.filter(t=>t.status==="planned");
 const active=registry?.active_trigger_ids||[];
 add(manifest?.schema_version==="1.0.0","manifest schema_version must be 1.0.0");
 add(manifest?.trigger_registry==="governance/config/dk-100-trigger-registry.json","manifest must point to canonical registry");
 add(registry?.total_triggers===50&&triggers.length===50,"registry total_triggers does not match trigger records");
 add(new Set(ids).size===ids.length,"registry contains duplicate trigger IDs");
 add(implemented.length===registry?.implemented_trigger_count,"implemented_trigger_count is stale");
 add(implemented.length===50,"expected current main baseline of 50 implemented trigger contracts");
 add(planned.length===0,"expected current main baseline of 0 planned triggers");
 add(active.length===new Set(active).size,"active_trigger_ids contains duplicates");
 add(active.every(id=>implemented.some(t=>t.id===id)),"active_trigger_ids contains an unimplemented trigger");
 add(active.length===12,"expected 12 explicitly active registry IDs in current main baseline");
 add(implemented.every(t=>t.execution_mode==="deterministic_ci"),"implemented registry entries changed execution mode; review live evidence");
 add(manifest?.live_runtime_policy?.deterministic_ci_is_production===false,"manifest must reject CI-as-production equivalence");
 add(manifest?.live_runtime_policy?.hosted_model_runtime==="NOT_VERIFIED","hosted model runtime must remain NOT_VERIFIED until a real test passes");
 add(masterPrompt.includes("CORE IDENTITY & PERMANENT RULES"),"master operating prompt missing");
 add(ownerPolicy.includes("Owner Authenticity")&&ownerPolicy.includes("NOT VERIFIED"),"owner authenticity policy missing");
 add(governance.includes("No direct main pushes"),"governance wiki missing protected-branch rule");
 add(gitopsPolicy.includes("Never write directly to a protected/default branch"),"GitOps policy missing branch rule");
 add(securityPolicy.includes("secret")&&licensePolicy.toLowerCase().includes("provenance"),"security or license/provenance source missing");
 add(capabilityPolicy.includes("append-only")&&capabilityPolicy.includes("idempotency"),"memory capability requirements missing");
 add(unifiedContract.includes(MEMORY_MARKER),"unified contract marker missing");
 add(unifiedContract.includes("NOT VERIFIED")&&unifiedContract.includes("deterministic_ci"),"unified contract must separate CI from live runtime");
 add(executionPlan.includes("68")&&executionPlan.includes("12")&&executionPlan.includes("NOT VERIFIED"),"execution plan is stale or omits live-runtime boundary");
 add(memory.startsWith("# DR-DK Append-Only Memory Log"),"canonical memory log header missing");
 add(memory.includes(MEMORY_MARKER),"append-only memory marker missing");
 add(triggerWorkflow.includes("workflow_dispatch")&&triggerWorkflow.includes("issue_comment"),"sovereign trigger event wiring missing");
 add(triggerWorkflow.includes("dispatch_kings_trigger_event.mjs"),"sovereign trigger workflow missing Agent Bridge dispatch step");
 add(workerWorkflow.includes("workflow_dispatch")&&workerWorkflow.includes("inputs.trigger_id"),"OS-AI worker manual dispatch wiring missing");
 add(workerWorkflow.includes("tests/test_dk_trigger_foundation_pack.mjs"),"worker missing foundation contract suite");
 add(DISPATCH_CONTRACT_IDS.every(id=>workerWorkflow.includes(String(id))),"worker dispatch contract ID list is incomplete");
 add(triggerScript.includes("model_runtime_invoked:false"),"deterministic receipt must record model_runtime_invoked=false");
 add(triggerScript.includes('execution_mode!=="deterministic_ci"'),"receipt must reject non-deterministic execution modes");

 add(manifest?.live_smoke_workflow===".github/workflows/live-runtime-smoke-test.yml","manifest must register live smoke workflow");
 add(manifest?.live_probe_script==="operations/scripts/probe_live_kings_trigger_ingress.mjs","manifest must register live probe script");
 add(liveWorkflow.includes("workflow_dispatch")&&liveWorkflow.includes("live-ingress-smoke"),"manual live ingress workflow missing");
 add(liveWorkflow.includes("probe_live_kings_trigger_ingress.mjs"),"live workflow is not wired to the real HTTP probe");
 add(liveProbeScript.includes('method:"GET"')&&liveProbeScript.includes('["healthz","readyz"]'),"live probe must perform GET healthz and readyz requests");
 add(liveProbeScript.includes("production_ready:passed")&&liveProbeScript.includes("model_runtime_invoked:false"),"live probe receipt must separate ingress readiness from model invocation");
 add(!liveProbeScript.includes('method:"POST"'),"read-only live smoke probe must not queue or mutate tasks");
 add(liveProbeTests.includes("network failure")&&liveProbeTests.includes("readiness failure"),"live probe negative tests missing");
 return {ok:errors.length===0,errors,summary:{registered:triggers.length,implemented:implemented.length,planned:planned.length,active:active.length,implementedButNotListedActive:implemented.length-active.length,implementedExecutionModes:[...new Set(implemented.map(t=>t.execution_mode))],manualDispatchContractIds:DISPATCH_CONTRACT_IDS.length,productionRuntime:"NOT_VERIFIED"}};
}

export async function loadAndValidate(root=process.cwd()){
 const read=async p=>readFile(resolve(root,p),"utf8");
 const [manifest,registry,masterPrompt,ownerPolicy,governance,gitopsPolicy,securityPolicy,licensePolicy,capabilityPolicy,unifiedContract,executionPlan,memory,triggerWorkflow,workerWorkflow,triggerScript,liveWorkflow,liveProbeScript,liveProbeTests]=await Promise.all([
  read("governance/config/drdk-os-operating-contract.json").then(JSON.parse),read("governance/config/dk-100-trigger-registry.json").then(JSON.parse),read("governance/docs/DR-DK-MASTER-OPERATING-PROMPT.md"),read("governance/docs/DR-DK-OWNER-AUTHENTICITY-ANTI-FABRICATION.md"),read("resources/wiki/Governance.md"),read("governance/docs/DR-DK-GITOPS-AND-HEADLESS-CONTENT-PIPELINE.md"),read("governance/docs/SECURITY-BASELINE.md"),read("governance/docs/LICENSE-AND-PROVENANCE.md"),read("governance/docs/DR-DK-CORE-CAPABILITY-PILLARS.md"),read("governance/docs/DR-DK-UNIFIED-OPERATING-CONTRACT.md"),read("governance/docs/DK-100-TRIGGER-EXECUTION-PLAN.md"),read("resources/diamond-king/memory/trtt_memory_log.md"),read(".github/workflows/trtt-sovereign-trigger.yml"),read(".github/workflows/dk-os-ai-execution-worker.yml"),read("operations/scripts/dk_os_ai_trigger.mjs"),read(".github/workflows/live-runtime-smoke-test.yml"),read("operations/scripts/probe_live_kings_trigger_ingress.mjs"),read("operations/tests/test_probe_live_kings_trigger_ingress.mjs")
 ]);
 return validateOperatingContract({manifest,registry,masterPrompt,ownerPolicy,governance,gitopsPolicy,securityPolicy,licensePolicy,capabilityPolicy,unifiedContract,executionPlan,memory,triggerWorkflow,workerWorkflow,triggerScript,liveWorkflow,liveProbeScript,liveProbeTests});
}

if(process.argv[1]?.endsWith("validate_drdk_operating_contract.mjs")){
 loadAndValidate().then(result=>{process.stdout.write(JSON.stringify(result,null,2)+"\n");if(!result.ok)process.exitCode=1;}).catch(error=>{process.stderr.write("DR-DK contract validation failed: "+error.message+"\n");process.exitCode=1;});
}
