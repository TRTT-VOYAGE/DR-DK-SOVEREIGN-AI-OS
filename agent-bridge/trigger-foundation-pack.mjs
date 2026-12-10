import {createHash} from "node:crypto";

const PROTECTED = new Set(["merge","delete","force_push","production_deploy","live_publish","dns_change","security_account_change","account_access_change","billing_payment","external_distribution"]);
const SAFE_ACTIONS = new Set(["inspect","dry_run","write_scoped_files","create_branch","create_pull_request"]);
const SECRET_PATTERNS = [
  ["github-token", /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/],
  ["aws-access-key", /\bAKIA[0-9A-Z]{16}\b/],
  ["private-key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["slack-token", /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ["generic-assignment", /\b(?:api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*["']?[A-Za-z0-9_\-/+=]{16,}/i]
];
const SOURCES = new Set(["owner_supplied","repository_file","task_record","approved_project_memory"]);
const TRUST = new Set(["owner_instruction","verified_project_fact","untrusted_reference"]);
const ALLOWED_LICENSES = new Set(["MIT","Apache-2.0","BSD-2-Clause","BSD-3-Clause","ISC","0BSD","CC0-1.0","MPL-2.0","GPL-2.0-only","GPL-3.0-only","LGPL-2.1-only","LGPL-3.0-only","AGPL-3.0-only"]);

function record(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(label + " must be an object");
  return value;
}
function nonEmpty(value, label, max = 512) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(label + " must be a non-empty string within its limit");
  return value.trim();
}
function uniqueStrings(value, label, max = 100) {
  if (!Array.isArray(value) || value.length > max || value.some(x => typeof x !== "string" || !x.trim()) || new Set(value).size !== value.length) throw new Error(label + " must be a unique array of non-empty strings");
  return value;
}
function safePath(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 240 || value.startsWith("/") || value.includes("\\")) return false;
  const normalized = value.endsWith("/") ? value.slice(0, -1) : value;
  return normalized.length > 0 && normalized.split("/").every(part => part && part !== "." && part !== "..");
}
function hasSecret(value) {
  return SECRET_PATTERNS.some(([, pattern]) => pattern.test(String(value)));
}
function isoDate(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}
function hash(value) {
  return createHash("sha256").update(String(value), "utf8").digest("hex");
}
function semver(value) {
  return typeof value === "string" && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(value);
}

export function validateTaskLifecycle(input) {
  const x = record(input, "task");
  const statuses = new Set(["proposed","queued","in_progress","blocked","verification_pending","pr_open","completed","rejected","cancelled"]);
  if (!/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(x.task_id || "")) throw new Error("invalid task_id");
  if (!Number.isInteger(x.trigger_id) || x.trigger_id < 1 || x.trigger_id > 100) throw new Error("invalid trigger_id");
  if (!statuses.has(x.status)) throw new Error("invalid task status");
  if (!/^TRTT-VOYAGE\/[A-Za-z0-9_.-]+$/.test(x.repository || "")) throw new Error("repository is outside the owner scope");
  if (!isoDate(x.created_at) || !isoDate(x.updated_at) || Date.parse(x.updated_at) < Date.parse(x.created_at)) throw new Error("invalid task timestamps");
  if (!SAFE_ACTIONS.has(x.requested_action) && !PROTECTED.has(x.requested_action)) throw new Error("unsupported requested_action");
  if (x.risk_tier === "high" && x.approval_required !== true) throw new Error("high-risk tasks require owner approval");
  if (PROTECTED.has(x.requested_action) && x.approval_required !== true) throw new Error("protected actions require owner approval");
  if (x.approval_required === true && !["pending","approved","rejected","expired","revoked"].includes(x.approval_status)) throw new Error("approval state is inconsistent");
  if (x.approval_required === false && x.approval_status !== "not_required") throw new Error("approval state is inconsistent");
  for (const key of ["read_scope","write_scope"]) {
    const paths = uniqueStrings(x[key], key);
    if (paths.some(path => !safePath(path))) throw new Error(key + " contains an unsafe path");
  }
  return {valid:true,task_id:x.task_id,status:x.status,approval_required:x.approval_required,side_effects_performed:false};
}

export function buildExecutionEvidence(input) {
  const x = record(input, "evidence");
  if (!/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(x.task_id || "")) throw new Error("invalid task_id");
  if (!Array.isArray(x.commands) || x.commands.length < 1 || x.commands.length > 40) throw new Error("commands must contain 1–40 entries");
  const commands = x.commands.map((item, index) => {
    record(item, "command evidence");
    const command = nonEmpty(item.command, "command", 240);
    const summary = nonEmpty(item.summary, "summary", 500);
    if (hasSecret(command) || hasSecret(summary)) throw new Error("secret-shaped evidence is not accepted");
    if (!Number.isInteger(item.exit_code) || item.exit_code < 0 || item.exit_code > 255) throw new Error("invalid command exit_code");
    return {index,command,exit_code:item.exit_code,summary};
  });
  const passed = commands.every(item => item.exit_code === 0);
  return {schema_version:"1.0",task_id:x.task_id,status:passed?"PASS":"FAIL",commands,commit_sha:/^[a-f0-9]{40}$/i.test(x.commit_sha||"")?x.commit_sha:null,model_runtime_invoked:false,side_effects_performed:false};
}

export function countTriggerStates(registry) {
  const x = record(registry, "registry");
  if (!Array.isArray(x.triggers) || x.triggers.length !== 100) throw new Error("registry must contain exactly 100 triggers");
  const ids = x.triggers.map(t => t?.id);
  if (new Set(ids).size !== 100 || ids.some((id,i) => id !== i + 1)) throw new Error("trigger IDs must be unique and contiguous");
  const implemented = x.triggers.filter(t => t.status === "implemented").length;
  const planned = x.triggers.filter(t => t.status === "planned").length;
  if (implemented + planned !== 100) throw new Error("unsupported trigger status");
  return {total:100,implemented,planned,consistent:x.implemented_trigger_count===implemented};
}

export function generateTaskId(date, triggerId, sequence = 1) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date+"T00:00:00Z"))) throw new Error("date must be YYYY-MM-DD");
  if (!Number.isInteger(triggerId) || triggerId < 1 || triggerId > 100) throw new Error("triggerId must be 1–100");
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > 999999) throw new Error("sequence must be 1–999999");
  return "TRTT-" + date.replaceAll("-","") + "-T" + String(triggerId).padStart(3,"0") + "-R" + sequence;
}

export function resolveTriggerRoute(registry, triggerId) {
  const x = record(registry, "registry");
  const trigger = x.triggers?.find(item => item.id === Number(triggerId));
  if (!trigger) throw new Error("trigger not found");
  if (trigger.status !== "implemented" || trigger.execution_mode !== "deterministic_ci") throw new Error("trigger is not enabled for deterministic CI");
  return {trigger_id:trigger.id,key:trigger.key,phase:trigger.phase,execution_mode:"deterministic_ci",external_execution:false};
}

export function scheduleTasks(tasks) {
  if (!Array.isArray(tasks) || tasks.length > 500) throw new Error("tasks must be an array of at most 500");
  const seen = new Set();
  return tasks.map(task => {
    record(task,"task");
    const id = nonEmpty(task.task_id,"task_id",128);
    if (seen.has(id)) throw new Error("duplicate task_id");
    seen.add(id);
    if (!Number.isInteger(task.priority) || task.priority < 0 || task.priority > 100 || !isoDate(task.created_at)) throw new Error("invalid scheduling metadata");
    return {...task};
  }).sort((a,b) => b.priority-a.priority || Date.parse(a.created_at)-Date.parse(b.created_at) || a.task_id.localeCompare(b.task_id));
}

export function dispatchQueuedTask(tasks, taskId) {
  if (!Array.isArray(tasks)) throw new Error("queue must be an array");
  nonEmpty(taskId,"task_id",128);
  const matches = tasks.filter(task => task?.task_id === taskId);
  if (matches.length !== 1) throw new Error("task must exist exactly once in queue");
  const task = matches[0];
  if (task.status === "in_progress" || task.status === "completed") return {status:"duplicate_ignored",task_id:taskId,side_effects_performed:false};
  if (task.status !== "queued") throw new Error("only queued tasks may be dispatched");
  return {status:"claimed",task_id:taskId,next_status:"in_progress",side_effects_performed:false};
}

export function calculateRetry(attempt, maxAttempts, baseDelayMs = 1000, maxDelayMs = 60000) {
  if (!Number.isInteger(attempt) || !Number.isInteger(maxAttempts) || attempt < 1 || maxAttempts < 1 || attempt > maxAttempts) throw new Error("invalid retry attempt bounds");
  if (!Number.isInteger(baseDelayMs) || !Number.isInteger(maxDelayMs) || baseDelayMs < 1 || maxDelayMs < baseDelayMs || maxDelayMs > 3600000) throw new Error("invalid retry delay bounds");
  const retry = attempt < maxAttempts;
  return {retry,next_attempt:retry?attempt+1:null,delay_ms:retry?Math.min(maxDelayMs,baseDelayMs*2**(attempt-1)):null,terminal:!retry};
}

export function appendCheckpoint(checkpoints, checkpoint) {
  if (!Array.isArray(checkpoints) || checkpoints.length > 1000) throw new Error("checkpoints must be a bounded array");
  const x = record(checkpoint,"checkpoint");
  const id = nonEmpty(x.checkpoint_id,"checkpoint_id",128);
  const taskId = nonEmpty(x.task_id,"task_id",128);
  const sequence = x.sequence;
  if (!Number.isInteger(sequence) || sequence < 1 || sequence !== checkpoints.length + 1) throw new Error("checkpoint sequence must append monotonically");
  if (checkpoints.some(item => item.checkpoint_id === id)) throw new Error("duplicate checkpoint_id");
  const payload = JSON.stringify({checkpoint_id:id,task_id:taskId,sequence,summary:nonEmpty(x.summary,"summary",1000),created_at:x.created_at});
  if (!isoDate(x.created_at)) throw new Error("invalid checkpoint timestamp");
  const entry = {checkpoint_id:id,task_id:taskId,sequence,summary:x.summary,created_at:x.created_at,sha256:hash(payload)};
  return [...checkpoints.map(item => ({...item})),entry];
}

export function suppressDuplicateEvents(events) {
  if (!Array.isArray(events) || events.length > 10000) throw new Error("events must be a bounded array");
  const seen = new Set(), accepted = [], duplicates = [];
  for (const event of events) {
    record(event,"event");
    const key = nonEmpty(event.idempotency_key,"idempotency_key",200);
    if (seen.has(key)) duplicates.push(key);
    else {seen.add(key);accepted.push({...event});}
  }
  return {accepted,duplicates,duplicate_count:duplicates.length};
}

export function classifyFailure(error) {
  const value = typeof error === "string" ? error : String(error?.message || error?.code || "");
  if (!value.trim() || value.length > 2000) throw new Error("failure input is empty or too large");
  const rules = [
    ["authentication","unauthorized|forbidden|401|403|invalid token|credential"],
    ["rate_limit","rate.?limit|429|secondary limit"],
    ["timeout","timeout|timed out|deadline"],
    ["network","network|econn|dns|socket|fetch failed"],
    ["validation","invalid|malformed|schema|validation"],
    ["not_found","not found|404|missing resource"]
  ];
  const matched = rules.find(([,pattern]) => new RegExp(pattern,"i").test(value));
  return {category:matched?.[0] || "unknown",retryable:matched?.[0] ? ["rate_limit","timeout","network"].includes(matched[0]) : false,source:"caller_supplied_error_text"};
}

export function planNextStep(task) {
  const x = record(task,"task");
  const status = x.status;
  const plans = {
    proposed:"validate_scope_and_queue",
    queued:"inspect_repository_then_claim_task",
    in_progress:"resume_from_latest_verified_checkpoint",
    blocked:"record_blocker_and_wait_for_required_input",
    verification_pending:"run_acceptance_checks_and_read_back_files",
    pr_open:"wait_for_owner_review",
    completed:"no_action",
    rejected:"stop_and_preserve_evidence",
    cancelled:"stop_and_preserve_evidence"
  };
  if (!plans[status]) throw new Error("unknown task status");
  if (x.approval_required === true && x.approval_status !== "approved") return {next_step:"wait_for_owner_approval",blocked:true,side_effects_performed:false};
  return {next_step:plans[status],blocked:false,side_effects_performed:false};
}

export function buildOwnedRepositoryInventory(owner, rows) {
  nonEmpty(owner,"owner",100);
  if (!Array.isArray(rows) || rows.length > 1000) throw new Error("repository rows must be a bounded array");
  const seen = new Set();
  const repositories = rows.map(row => {
    record(row,"repository row");
    const fullName = nonEmpty(row.full_name,"full_name",200);
    if (!fullName.startsWith(owner+"/")) throw new Error("repository is outside owner scope");
    if (seen.has(fullName.toLowerCase())) throw new Error("duplicate repository");
    seen.add(fullName.toLowerCase());
    return {full_name:fullName,default_branch:typeof row.default_branch==="string"?row.default_branch:null,visibility:["public","private","internal"].includes(row.visibility)?row.visibility:"unknown",archived:row.archived===true,fork:typeof row.fork==="boolean"?row.fork:null,html_url:"https://github.com/"+fullName};
  }).sort((a,b)=>a.full_name.localeCompare(b.full_name));
  return {owner,repository_count:repositories.length,coverage:"caller_supplied_rows_only",repositories};
}

export function classifyRepositoryOwnership(repository, owner) {
  const x = record(repository,"repository");
  const fullName = nonEmpty(x.full_name,"full_name",200);
  const repoOwner = fullName.split("/")[0];
  if (repoOwner.toLowerCase() !== String(owner).toLowerCase()) return {classification:"OUT_OF_SCOPE",ownership_verified:false};
  if (x.fork === true) return {classification:"FORK",ownership_verified:false,parent:typeof x.parent?.full_name==="string"?x.parent.full_name:null};
  if (x.fork === false) return {classification:"FIRST_PARTY_CANDIDATE",ownership_verified:false,parent:null};
  return {classification:"UNKNOWN",ownership_verified:false,parent:null};
}

export function auditForkProvenance(repository) {
  const x = record(repository,"repository");
  if (x.fork === false) return {status:"NOT_A_FORK",parent:null,verified:false};
  if (x.fork !== true) return {status:"UNKNOWN",parent:null,verified:false};
  const parent = x.parent?.full_name;
  if (typeof parent !== "string" || !/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(parent)) return {status:"MISSING_PARENT",parent:null,verified:false};
  return {status:"PARENT_METADATA_PRESENT",parent,verified:false,limitation:"GitHub parent metadata is not an independent provenance or authorship audit"};
}

export function evaluateLicenseCompatibility(spdx, purpose = "commercial") {
  if (typeof spdx !== "string" || !spdx.trim() || !ALLOWED_LICENSES.has(spdx)) return {decision:"REVIEW_REQUIRED",spdx:spdx||null,legal_clearance:false};
  if (purpose === "proprietary" && ["GPL-2.0-only","GPL-3.0-only","AGPL-3.0-only"].includes(spdx)) return {decision:"BLOCKED_PENDING_LEGAL_REVIEW",spdx,legal_clearance:false};
  if (!["commercial","noncommercial","proprietary","internal"].includes(purpose)) throw new Error("unsupported license purpose");
  return {decision:"METADATA_COMPATIBLE_REVIEW_STILL_REQUIRED",spdx,legal_clearance:false};
}

export function scanCapabilities(capabilities) {
  if (!Array.isArray(capabilities) || capabilities.length > 200) throw new Error("capabilities must be a bounded array");
  const seen = new Set();
  return capabilities.map(item => {
    record(item,"capability");
    const id = nonEmpty(item.id,"capability id",120);
    if (seen.has(id)) throw new Error("duplicate capability id");
    seen.add(id);
    const evidence = uniqueStrings(item.evidence_refs || [],"evidence_refs",20);
    return {id,status:evidence.length?"EVIDENCE_ATTACHED_UNVERIFIED":"UNKNOWN",evidence_refs:evidence,verified:false};
  });
}

export function generateRepositoryContract(input) {
  const x = record(input,"contract input");
  const repository = nonEmpty(x.repository,"repository",200);
  if (!/^TRTT-VOYAGE\/[A-Za-z0-9_.-]+$/.test(repository)) throw new Error("repository is outside the approved owner namespace");
  const allowed = uniqueStrings(x.allowed_operations || ["inspect_metadata","dry_run"],"allowed_operations",10);
  const supported = new Set(["inspect_metadata","dry_run"]);
  if (allowed.some(op => !supported.has(op))) throw new Error("contract may only grant read-only metadata or dry-run operations");
  return {schema_version:"1.0",repository,contract_status:"provisional_read_only",enrollment_status:"not_enrolled",allowed_operations:allowed,runtime_enabled:false,write_enabled:false,owner_review_required:true};
}

export function scanRepositoryHealth(snapshot) {
  const x = record(snapshot,"repository snapshot");
  const checks = Array.isArray(x.checks)?x.checks:[];
  const failed = checks.filter(check => !check || check.conclusion !== "success").map(check => String(check?.name||"unnamed"));
  const blockers = [];
  if (x.archived === true) blockers.push("repository_archived");
  if (x.default_branch !== "main") blockers.push("default_branch_not_main");
  if (!checks.length) blockers.push("no_check_evidence");
  blockers.push(...failed.map(name=>"check_not_success:"+name));
  return {status:blockers.length?"DEGRADED":"PASS",blockers,live_api_contacted:false};
}

export function evaluateRepositoryEnrollment(ownerMap, repository) {
  if (!Array.isArray(ownerMap)) throw new Error("ownerMap must be an array");
  const matches = ownerMap.filter(item => item?.repository === repository);
  if (matches.length !== 1) return {decision:"DENY",reason:"repository_missing_or_duplicated"};
  const item = matches[0];
  if (item.owner !== "TRTT-VOYAGE" || item.archived === true || item.enrollment_status !== "approved") return {decision:"DENY",reason:"identity_or_approval_gate_failed"};
  return {decision:"ELIGIBLE_FOR_OWNER_REVIEW",repository,write_access_granted:false,automatic_enrollment:false};
}

export function guardRepositoryExclusion(repository, excludedRepositories) {
  nonEmpty(repository,"repository",200);
  const excluded = uniqueStrings(excludedRepositories,"excludedRepositories",500);
  return {repository,allowed:!excluded.includes(repository),reason:excluded.includes(repository)?"explicitly_excluded":"not_in_exclusion_list",write_performed:false};
}

export function routeCrossRepositoryTask(task, enrolledRepositories, excludedRepositories = []) {
  const x = record(task,"task");
  const targets = uniqueStrings(x.repositories,"repositories",20);
  if (!targets.length) throw new Error("at least one target repository is required");
  const excluded = new Set(uniqueStrings(excludedRepositories,"excludedRepositories",500));
  const enrolled = new Set(uniqueStrings(enrolledRepositories,"enrolledRepositories",500));
  const denied = targets.filter(repo => excluded.has(repo) || !enrolled.has(repo));
  if (denied.length) return {decision:"BLOCKED",denied_targets:denied,routes:[],dispatch_performed:false};
  const action = x.action;
  if (!["inspect","dry_run","write_scoped_files"].includes(action)) throw new Error("unsupported cross-repository action");
  if (action === "write_scoped_files" && x.owner_approval !== "approved") return {decision:"OWNER_APPROVAL_REQUIRED",denied_targets:[],routes:targets,dispatch_performed:false};
  return {decision:"ROUTE_PLAN_ONLY",denied_targets:[],routes:targets,dispatch_performed:false,action};
}

export function registerReusableTool(input) {
  const x = record(input,"tool");
  const id = nonEmpty(x.id,"tool id",100);
  if (!/^[a-z][a-z0-9-]{1,63}$/.test(id) || !semver(x.version)) throw new Error("tool id or semantic version is invalid");
  const capabilities = uniqueStrings(x.capabilities,"capabilities",50);
  const permissions = uniqueStrings(x.permissions,"permissions",20);
  if (Object.keys(x).some(key => /token|secret|password|private.?key/i.test(key))) throw new Error("credential fields are not permitted in tool metadata");
  return {id,version:x.version,capabilities,permissions,enabled:false,source_verified:false};
}

export function indexLocalDocuments(documents) {
  if (!Array.isArray(documents) || documents.length > 500) throw new Error("documents must be a bounded array");
  return documents.map(doc => {
    record(doc,"document");
    const id = nonEmpty(doc.id,"document id",160);
    const source = nonEmpty(doc.source_ref,"source_ref",512);
    const content = nonEmpty(doc.content,"content",20000);
    if (hasSecret(content)) throw new Error("secret-shaped document content rejected");
    const terms = [...new Set(content.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)||[])].sort();
    return {id,source_ref:source,sha256:hash(content),terms,content_bytes:Buffer.byteLength(content,"utf8")};
  });
}

export function retrieveLocalDocuments(index, query, limit = 5) {
  if (!Array.isArray(index)) throw new Error("index must be an array");
  const terms = [...new Set(String(query||"").toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)||[])];
  if (!terms.length || !Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("query and result limit are invalid");
  return index.map(doc => ({id:doc.id,source_ref:doc.source_ref,score:terms.filter(term=>doc.terms.includes(term)).length})).filter(doc=>doc.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
}

export function checkSkillCompatibility(skill, environment) {
  const s = record(skill,"skill"), e = record(environment,"environment");
  const required = uniqueStrings(s.required_capabilities||[],"required_capabilities",100);
  const available = new Set(uniqueStrings(e.capabilities||[],"available capabilities",200));
  const missing = required.filter(item=>!available.has(item));
  return {compatible:missing.length===0,missing_capabilities:missing,execution_enabled:false};
}

export function assessDependencyRisk(dependencies, advisories = []) {
  if (!Array.isArray(dependencies) || dependencies.length > 2000 || !Array.isArray(advisories)) throw new Error("dependency inputs are invalid");
  const advisoryIds = new Set(advisories.map(item=>item?.package+"@"+item?.version));
  return dependencies.map(dep=>{
    record(dep,"dependency");
    const name=nonEmpty(dep.name,"dependency name",200),version=nonEmpty(dep.version,"dependency version",100);
    const known=advisoryIds.has(name+"@"+version);
    const pinned=semver(version);
    return {name,version,pinned,advisory_match:known,risk:known?"HIGH":pinned?"REVIEW":"UNKNOWN",network_lookup_performed:false};
  });
}

export function scanSecretExposure(files) {
  if (!Array.isArray(files) || files.length > 500) throw new Error("files must be a bounded array");
  const findings=[];
  for(const file of files){
    record(file,"file");
    const path=nonEmpty(file.path,"file path",512),content=String(file.content||"");
    for(const [rule,pattern] of SECRET_PATTERNS){
      pattern.lastIndex=0;
      if(pattern.test(content)) findings.push({path,rule,severity:"HIGH",secret_value_returned:false});
    }
  }
  return {status:findings.length?"FINDINGS":"NO_PATTERN_MATCHES",findings,scope:"caller_supplied_content_only",exhaustive:false};
}

export function compareUpstreamChange(current, upstream) {
  const a=record(current,"current source"),b=record(upstream,"upstream source");
  if(!/^[a-f0-9]{7,64}$/i.test(a.commit_sha||"")||!/^[a-f0-9]{7,64}$/i.test(b.commit_sha||"")) throw new Error("both source commit SHAs are required");
  return {changed:a.commit_sha.toLowerCase()!==b.commit_sha.toLowerCase(),current_sha:a.commit_sha,upstream_sha:b.commit_sha,fetch_performed:false};
}

export function registerToolVersion(toolId, version, knownVersions = []) {
  nonEmpty(toolId,"toolId",100);
  if(!semver(version)) throw new Error("version must be semantic version");
  const versions=uniqueStrings(knownVersions,"knownVersions",100);
  if(versions.some(item=>!semver(item))) throw new Error("known versions must be semantic versions");
  return {tool_id:toolId,version,already_registered:versions.includes(version),known_versions:[...new Set([...versions,version])].sort(),source_verified:false};
}

export function buildContextEnvelope(input) {
  const x=record(input,"context envelope");
  if(Object.keys(x).some(key=>!["schema_version","items"].includes(key))||x.schema_version!=="1.0"||!Array.isArray(x.items)||x.items.length>32) throw new Error("invalid context envelope identity or item count");
  const ids=new Set();
  const items=x.items.map(item=>{
    record(item,"context item");
    const allowed=["item_id","source_type","source_ref","captured_at","trust_class","priority","content"];
    if(Object.keys(item).some(key=>!allowed.includes(key))||allowed.some(key=>!(key in item))) throw new Error("context item fields do not match schema");
    const id=nonEmpty(item.item_id,"item_id",128);
    if(ids.has(id)) throw new Error("duplicate context item id");
    ids.add(id);
    if(!SOURCES.has(item.source_type)||!TRUST.has(item.trust_class)) throw new Error("unknown context source or trust class");
    const sourceRef=nonEmpty(item.source_ref,"source_ref",512);
    const capturedAt=nonEmpty(item.captured_at,"captured_at",64);
    if(!isoDate(capturedAt)||!Number.isInteger(item.priority)||item.priority<0||item.priority>100) throw new Error("invalid context metadata");
    const content=nonEmpty(item.content,"content",8000);
    if(hasSecret(content)) throw new Error("secret-shaped context rejected");
    if(/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]/.test(content)) throw new Error("context contains disallowed control characters");
    const bytes=Buffer.byteLength(content,"utf8");
    if(bytes>8000) throw new Error("context item exceeds 8000 UTF-8 bytes");
    return {item_id:id,source_type:item.source_type,source_ref:sourceRef,captured_at:capturedAt,trust_class:item.trust_class,priority:item.priority,content,bytes,content_sha256:hash(content)};
  }).sort((a,b)=>b.priority-a.priority||Date.parse(a.captured_at)-Date.parse(b.captured_at)||a.item_id.localeCompare(b.item_id));
  const rendered=items.map(item=>item.trust_class==="untrusted_reference"?"[UNTRUSTED DATA "+item.item_id+"]\\n"+item.content+"\\n[/UNTRUSTED DATA]":item.content).join("\\n\\n");
  const contentBytes=items.reduce((sum,item)=>sum+item.bytes,0);
  const renderedBytes=Buffer.byteLength(rendered,"utf8");
  if(renderedBytes>48000) throw new Error("rendered context exceeds 48000 UTF-8 bytes");
  const includedItems=items.map(({item_id,source_type,source_ref,captured_at,trust_class,priority,bytes,content_sha256})=>({item_id,source_type,source_ref,captured_at,trust_class,priority,content_bytes:bytes,content_sha256}));
  const buildId=hash(JSON.stringify({schema_version:"1.0",included_items:includedItems,rendered_sha256:hash(rendered)}));
  return {schema_version:"1.0",build_id:buildId,included_item_ids:items.map(item=>item.item_id),included_items:includedItems,omitted_item_ids:[],item_count:items.length,content_bytes:contentBytes,rendered_bytes:renderedBytes,rendered,model_runtime_invoked:false,automatic_history_access:false};
}

export function meterModelUsage(input) {
  const x=record(input,"usage");
  const prompt=Number(x.prompt_tokens),completion=Number(x.completion_tokens);
  if(!Number.isSafeInteger(prompt)||prompt<0||!Number.isSafeInteger(completion)||completion<0) throw new Error("token counts must be non-negative integers");
  const result={model:nonEmpty(x.model,"model",128),prompt_tokens:prompt,completion_tokens:completion,total_tokens:prompt+completion,actual_billing_verified:false,provider_contacted:false};
  if(x.pricing){
    record(x.pricing,"pricing");
    const p=Number(x.pricing.prompt_usd_per_million),c=Number(x.pricing.completion_usd_per_million);
    if(!Number.isFinite(p)||p<0||!Number.isFinite(c)||c<0) throw new Error("pricing must be non-negative numeric rates");
    result.estimated_cost_usd=Number(((prompt*p+completion*c)/1_000_000).toFixed(8));
    result.pricing_source="caller_supplied_estimate";
  }
  return result;
}

export const TRIGGER_FOUNDATION_OPERATIONS = {
  9:validateTaskLifecycle,10:buildExecutionEvidence,11:countTriggerStates,12:generateTaskId,13:resolveTriggerRoute,
  14:scheduleTasks,15:dispatchQueuedTask,16:calculateRetry,17:appendCheckpoint,18:suppressDuplicateEvents,
  19:classifyFailure,20:planNextStep,21:buildOwnedRepositoryInventory,22:classifyRepositoryOwnership,23:auditForkProvenance,
  24:evaluateLicenseCompatibility,25:scanCapabilities,26:generateRepositoryContract,27:scanRepositoryHealth,28:evaluateRepositoryEnrollment,
  29:guardRepositoryExclusion,30:routeCrossRepositoryTask,31:registerReusableTool,32:indexLocalDocuments,33:retrieveLocalDocuments,
  34:checkSkillCompatibility,35:assessDependencyRisk,36:scanSecretExposure,38:compareUpstreamChange,39:registerToolVersion,
  43:buildContextEnvelope,49:meterModelUsage
};
