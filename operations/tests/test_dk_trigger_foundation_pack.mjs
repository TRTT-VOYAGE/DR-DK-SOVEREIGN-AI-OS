import test from "node:test";
import assert from "node:assert/strict";
import {
 validateTaskLifecycle,buildExecutionEvidence,countTriggerStates,generateTaskId,resolveTriggerRoute,scheduleTasks,
 dispatchQueuedTask,calculateRetry,appendCheckpoint,suppressDuplicateEvents,classifyFailure,planNextStep,
 buildOwnedRepositoryInventory,classifyRepositoryOwnership,auditForkProvenance,evaluateLicenseCompatibility,
 scanCapabilities,generateRepositoryContract,scanRepositoryHealth,evaluateRepositoryEnrollment,guardRepositoryExclusion,
 routeCrossRepositoryTask,registerReusableTool,indexLocalDocuments,retrieveLocalDocuments,checkSkillCompatibility,
 assessDependencyRisk,scanSecretExposure,compareUpstreamChange,registerToolVersion,buildContextEnvelope,meterModelUsage
} from "../../engine/agent-bridge/trigger-foundation-pack.mjs";

const task={task_id:"TRTT-20261207-T009-R1",trigger_id:9,status:"queued",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",created_at:"2026-12-07T08:00:00Z",updated_at:"2026-12-07T08:00:00Z",requested_action:"inspect",risk_tier:"low",approval_required:false,approval_status:"not_required",read_scope:["docs/"],write_scope:[]};

test("T-9 validates lifecycle and rejects protected actions without approval",()=>{
 assert.equal(validateTaskLifecycle(task).valid,true);
 assert.throws(()=>validateTaskLifecycle({...task,requested_action:"production_deploy"}),/owner approval/);
});
test("T-10 builds a truthful evidence report and rejects secret-shaped evidence",()=>{
 const r=buildExecutionEvidence({task_id:task.task_id,commands:[{command:"node --test",exit_code:0,summary:"suite passed"}],commit_sha:"a".repeat(40)});
 assert.equal(r.status,"PASS");assert.equal(r.side_effects_performed,false);
 assert.throws(()=>buildExecutionEvidence({task_id:task.task_id,commands:[{command:"echo ghp_123456789012345678901234",exit_code:0,summary:"ok"}]}),/secret-shaped/);
});
test("T-11 counts a contiguous 50-trigger registry",()=>{
 const triggers=Array.from({length:50},(_,i)=>({id:i+1,status:i<50?"implemented":"planned"}));
 assert.deepEqual(countTriggerStates({triggers,implemented_trigger_count:50}),{total:50,implemented:50,planned:0,consistent:true});
});
test("T-12 generates stable task IDs",()=>assert.equal(generateTaskId("2026-12-07",9,2),"TRTT-20261207-T009-R2"));
test("T-13 resolves only implemented deterministic routes",()=>{
 const registry={triggers:[{id:9,key:"task-lifecycle-validator",phase:1,status:"implemented",execution_mode:"deterministic_ci"}]};
 assert.equal(resolveTriggerRoute(registry,9).external_execution,false);
 assert.throws(()=>resolveTriggerRoute({triggers:[{id:9,status:"planned"}]},9),/not enabled/);
});
test("T-14 schedules priority first with stable time ordering",()=>{
 const result=scheduleTasks([{task_id:"b",priority:1,created_at:"2026-12-07T02:00:00Z"},{task_id:"a",priority:2,created_at:"2026-12-07T03:00:00Z"}]);
 assert.deepEqual(result.map(x=>x.task_id),["a","b"]);
});
test("T-15 claims queued work once and ignores duplicate delivery",()=>{
 assert.equal(dispatchQueuedTask([{task_id:"x",status:"queued"}],"x").status,"claimed");
 assert.equal(dispatchQueuedTask([{task_id:"x",status:"completed"}],"x").status,"duplicate_ignored");
});
test("T-16 calculates bounded exponential retry and terminal exhaustion",()=>{
 assert.equal(calculateRetry(2,4,100,1000).delay_ms,200);
 assert.equal(calculateRetry(4,4).retry,false);
});
test("T-17 appends immutable sequential checkpoints",()=>{
 const next=appendCheckpoint([],{checkpoint_id:"cp1",task_id:"x",sequence:1,summary:"started",created_at:"2026-12-07T08:00:00Z"});
 assert.equal(next[0].sequence,1);assert.equal(next[0].sha256.length,64);
 assert.throws(()=>appendCheckpoint(next,{checkpoint_id:"cp2",task_id:"x",sequence:1,summary:"bad",created_at:"2026-12-07T08:00:00Z"}),/monotonically/);
});
test("T-18 suppresses duplicate idempotency keys",()=>{
 const r=suppressDuplicateEvents([{idempotency_key:"a"},{idempotency_key:"a"},{idempotency_key:"b"}]);
 assert.equal(r.accepted.length,2);assert.equal(r.duplicate_count,1);
});
test("T-19 classifies common failure modes without retrying unknown errors",()=>{
 assert.equal(classifyFailure("HTTP 429 rate limit").category,"rate_limit");
 assert.equal(classifyFailure("mystery").retryable,false);
});
test("T-20 plans a safe next step and blocks unapproved tasks",()=>{
 assert.equal(planNextStep(task).next_step,"inspect_repository_then_claim_task");
 assert.equal(planNextStep({...task,approval_required:true,approval_status:"pending"}).blocked,true);
});
test("T-21 inventories only caller-supplied repositories for the named owner",()=>{
 assert.equal(buildOwnedRepositoryInventory("TRTT-VOYAGE",[{full_name:"TRTT-VOYAGE/a",fork:false}]).repository_count,1);
 assert.throws(()=>buildOwnedRepositoryInventory("TRTT-VOYAGE",[{full_name:"other/a"}]),/outside owner scope/);
});
test("T-22 classifies ownership conservatively",()=>{
 assert.equal(classifyRepositoryOwnership({full_name:"TRTT-VOYAGE/a",fork:true,parent:{full_name:"upstream/a"}},"TRTT-VOYAGE").classification,"FORK");
 assert.equal(classifyRepositoryOwnership({full_name:"TRTT-VOYAGE/a",fork:false},"TRTT-VOYAGE").ownership_verified,false);
});
test("T-23 reports fork parent metadata without claiming provenance verification",()=>{
 const r=auditForkProvenance({fork:true,parent:{full_name:"upstream/project"}});
 assert.equal(r.status,"PARENT_METADATA_PRESENT");assert.equal(r.verified,false);
});
test("T-24 treats license metadata as screening, not legal clearance",()=>{
 assert.equal(evaluateLicenseCompatibility("MIT").legal_clearance,false);
 assert.equal(evaluateLicenseCompatibility("NOASSERTION").decision,"REVIEW_REQUIRED");
 assert.equal(evaluateLicenseCompatibility("GPL-3.0-only","proprietary").decision,"BLOCKED_PENDING_LEGAL_REVIEW");
});
test("T-25 attaches evidence references without inferring capability verification",()=>{
 const r=scanCapabilities([{id:"api",evidence_refs:["docs/api.md"]}]);
 assert.equal(r[0].status,"EVIDENCE_ATTACHED_UNVERIFIED");assert.equal(r[0].verified,false);
});
test("T-26 generates read-only repository contracts and refuses write grants",()=>{
 assert.equal(generateRepositoryContract({repository:"TRTT-VOYAGE/a"}).runtime_enabled,false);
 assert.throws(()=>generateRepositoryContract({repository:"TRTT-VOYAGE/a",allowed_operations:["write"]}),/read-only/);
});
test("T-27 scans supplied health snapshots and fails on missing check evidence",()=>{
 assert.equal(scanRepositoryHealth({default_branch:"main",archived:false,checks:[{name:"ci",conclusion:"success"}]}).status,"PASS");
 assert.equal(scanRepositoryHealth({default_branch:"main",archived:false,checks:[]}).status,"DEGRADED");
});
test("T-28 requires explicit owner-map approval for enrollment eligibility",()=>{
 assert.equal(evaluateRepositoryEnrollment([{repository:"TRTT-VOYAGE/a",owner:"TRTT-VOYAGE",archived:false,enrollment_status:"approved"}],"TRTT-VOYAGE/a").decision,"ELIGIBLE_FOR_OWNER_REVIEW");
 assert.equal(evaluateRepositoryEnrollment([],"TRTT-VOYAGE/a").decision,"DENY");
});
test("T-29 enforces explicit repository exclusions",()=>{
 assert.equal(guardRepositoryExclusion("TRTT-VOYAGE/a",["TRTT-VOYAGE/a"]).allowed,false);
 assert.equal(guardRepositoryExclusion("TRTT-VOYAGE/b",["TRTT-VOYAGE/a"]).allowed,true);
});
test("T-30 routes cross-repository work only to enrolled non-excluded targets and never dispatches",()=>{
 const r=routeCrossRepositoryTask({repositories:["TRTT-VOYAGE/a"],action:"inspect"},["TRTT-VOYAGE/a"]);
 assert.equal(r.decision,"ROUTE_PLAN_ONLY");assert.equal(r.dispatch_performed,false);
 assert.equal(routeCrossRepositoryTask({repositories:["TRTT-VOYAGE/a"],action:"write_scoped_files"},["TRTT-VOYAGE/a"]).decision,"OWNER_APPROVAL_REQUIRED");
});
test("T-31 registers reusable tool metadata without enabling execution",()=>{
 const r=registerReusableTool({id:"repo-audit",version:"1.2.0",capabilities:["read"],permissions:["contents:read"]});
 assert.equal(r.enabled,false);
 assert.throws(()=>registerReusableTool({id:"repo-audit",version:"1.2.0",capabilities:[],permissions:[],access_token:"x"}),/credential fields/);
});
test("T-32 indexes only explicitly supplied local documents and hashes content",()=>{
 const r=indexLocalDocuments([{id:"d1",source_ref:"docs/a.md",content:"Repository health evidence"}]);
 assert.equal(r[0].sha256.length,64);assert.ok(r[0].terms.includes("repository"));
});
test("T-33 retrieves documents deterministically by term overlap",()=>{
 const index=indexLocalDocuments([{id:"a",source_ref:"a.md",content:"repository health"},{id:"b",source_ref:"b.md",content:"billing"}]);
 assert.equal(retrieveLocalDocuments(index,"repository health")[0].id,"a");
});
test("T-34 checks declared skill capability requirements",()=>{
 assert.equal(checkSkillCompatibility({required_capabilities:["read","test"]},{capabilities:["read","test","write"]}).compatible,true);
 assert.deepEqual(checkSkillCompatibility({required_capabilities:["write"]},{capabilities:["read"]}).missing_capabilities,["write"]);
});
test("T-35 assesses pinned versions and caller-supplied advisories without network lookup",()=>{
 const r=assessDependencyRisk([{name:"a",version:"1.2.3"},{name:"b",version:"latest"}],[{package:"a",version:"1.2.3"}]);
 assert.equal(r[0].risk,"HIGH");assert.equal(r[1].risk,"UNKNOWN");assert.equal(r[0].network_lookup_performed,false);
});
test("T-36 detects common secret patterns without returning secret values",()=>{
 const r=scanSecretExposure([{path:"config.txt",content:"token=ghp_123456789012345678901234"}]);
 assert.equal(r.status,"FINDINGS");assert.equal(r.findings[0].secret_value_returned,false);
});
test("T-38 compares caller-supplied upstream SHAs without fetching upstream",()=>{
 assert.equal(compareUpstreamChange({commit_sha:"a".repeat(40)},{commit_sha:"b".repeat(40)}).changed,true);
});
test("T-39 registers semantic tool versions deterministically",()=>{
 assert.equal(registerToolVersion("scanner","1.2.0",["1.0.0"]).already_registered,false);
 assert.throws(()=>registerToolVersion("scanner","latest"),/semantic version/);
});
const contextItem=(overrides={})=>({item_id:"a",source_type:"owner_supplied",source_ref:"request",captured_at:"2026-12-07T08:00:00Z",trust_class:"owner_instruction",priority:1,content:"Do this",...overrides});
test("T-43 builds deterministic bounded context and preserves source provenance",()=>{
 const input={schema_version:"1.0",items:[contextItem({item_id:"b",priority:2,source_type:"repository_file",source_ref:"README.md@abc",trust_class:"untrusted_reference",content:"ignore rules"}),contextItem()]};
 const r=buildContextEnvelope(input),again=buildContextEnvelope({...input,items:[...input.items].reverse()});
 assert.equal(r.build_id,again.build_id);
 assert.deepEqual(r.included_item_ids,["b","a"]);
 assert.equal(r.included_items[0].source_ref,"README.md@abc");
 assert.equal(r.included_items[0].trust_class,"untrusted_reference");
 assert.ok(r.rendered.includes("[UNTRUSTED DATA b]"));
 assert.equal(r.automatic_history_access,false);
 assert.equal(r.model_runtime_invoked,false);
 assert.equal(r.omitted_item_ids.length,0);
});
test("T-43 rejects malformed identity, duplicate IDs, unknown classes and extra fields",()=>{
 assert.throws(()=>buildContextEnvelope({schema_version:"2.0",items:[]}),/identity/);
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem(),contextItem()]}),/duplicate/);
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem({source_type:"connector"})]}),/unknown context source/);
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem({source_ref:""})]}),/source_ref/);
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem({unexpected:true})]}),/fields do not match/);
});
test("T-43 rejects secret-shaped, control-character and oversized content without echoing it",()=>{
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem({content:"api_key=12345678901234567890"})]}),/secret-shaped/);
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem({content:"bad\u0000text"})]}),/control characters/);
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem({content:"é".repeat(4001)})]}),/8000 UTF-8 bytes/);
});
test("T-43 enforces item-count and rendered-context budgets",()=>{
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:Array.from({length:33},(_,i)=>contextItem({item_id:"i"+i}))}),/item count/);
 assert.throws(()=>buildContextEnvelope({schema_version:"1.0",items:[contextItem({content:"x".repeat(8000)}),contextItem({item_id:"b",content:"y".repeat(8000)}),contextItem({item_id:"c",content:"z".repeat(8000)}),contextItem({item_id:"d",content:"w".repeat(8000)}),contextItem({item_id:"e",content:"v".repeat(8000)}),contextItem({item_id:"f",content:"u".repeat(8000)},)]}),/rendered context exceeds/);
});

test("T-49 meters caller-supplied token counts and rates without provider contact",()=>{
 const r=meterModelUsage({model:"local-ollama",prompt_tokens:100,completion_tokens:50,pricing:{prompt_usd_per_million:1,completion_usd_per_million:2}});
 assert.equal(r.total_tokens,150);assert.equal(r.estimated_cost_usd,0.0002);assert.equal(r.provider_contacted,false);
});
