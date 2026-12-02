import {createHash} from "node:crypto";
export function createQueueRecord(input, options = {}) {
 const taskId=String(input.taskId||"").trim(),title=String(input.title||"").trim(),ownerBrief=String(input.ownerBrief||"").trim();
 const macroStage=Number(input.macroStage),triggerId=Number(input.triggerId);
 const now=(options.now instanceof Date?options.now:new Date(options.now||Date.now())).toISOString();
 const requestedAction=String(input.requestedAction||"inspect");
 const allowedActions=new Set(["inspect","dry_run","write_scoped_files","create_branch","create_pull_request"]);
 const readScope=input.readScope??[],writeScope=input.writeScope??[],branch=input.branch;
 const validScope=paths=>Array.isArray(paths)&&new Set(paths).size===paths.length&&paths.every(path=>typeof path==="string"&&path.length>0&&path.length<=240&&!path.startsWith("/")&&!path.includes("\\\\")&&path.split("/").every(part=>part&&part!=="."&&part!==".."));
 if(!allowedActions.has(requestedAction)) throw new Error("requested_action is not supported by the Agent Executor.");
 if(!validScope(readScope)||!validScope(writeScope)) throw new Error("read_scope/write_scope must be safe unique repository paths.");
 if(["write_scoped_files","create_branch","create_pull_request"].includes(requestedAction)&&writeScope.length===0) throw new Error("write actions require a non-empty write_scope.");
 if(["create_branch","create_pull_request"].includes(requestedAction)&&!(typeof branch==="string"&&/^feature\\/[A-Za-z0-9._/-]+$/.test(branch)&&branch.split("/").every(part=>part&&part!=="."&&part!==".."))) throw new Error("branch must use a safe feature/* name.");
 const executionPlan=input.executionPlan;
 if(["dry_run","write_scoped_files","create_pull_request"].includes(requestedAction)&&!executionPlan) throw new Error("requested_action requires an explicit execution_plan.");
 if(executionPlan){
  if(!executionPlan||typeof executionPlan!=="object"||Array.isArray(executionPlan)||Object.keys(executionPlan).sort().join(",")!=="branch,files,pull_request"||typeof executionPlan.branch!=="string"||!/^feature\\/[A-Za-z0-9._/-]+$/.test(executionPlan.branch)||!Array.isArray(executionPlan.files)||executionPlan.files.length<1||executionPlan.files.length>8||!executionPlan.pull_request||typeof executionPlan.pull_request.title!=="string"||!executionPlan.pull_request.title.trim()||executionPlan.pull_request.title.length>256||typeof executionPlan.pull_request.body!=="string"||executionPlan.pull_request.body.length>12000) throw new Error("execution_plan is invalid.");
  if(branch&&branch!==executionPlan.branch) throw new Error("branch must match execution_plan.branch.");
  const seen=new Set();let total=0;
  for(const file of executionPlan.files){if(!file||typeof file!=="object"||Array.isArray(file)||Object.keys(file).sort().join(",")!=="content,message,path"||typeof file.path!=="string"||!writeScope.includes(file.path)||typeof file.content!=="string"||file.content.length>16384||typeof file.message!=="string"||!file.message.trim()||file.message.length>160||seen.has(file.path)) throw new Error("execution_plan file must match exact write_scope and size limits.");seen.add(file.path);total+=new TextEncoder().encode(file.content).length;}
  if(total>49152) throw new Error("execution_plan exceeds 48 KiB.");
 }
 if(!/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(taskId)) throw new Error("A valid stable TRTT task ID is required.");
 if(!title||title.length>160) throw new Error("Task title must contain 1–160 characters.");
 if(!ownerBrief||ownerBrief.length>4000) throw new Error("Owner brief must contain 1–4000 characters.");
 if(!Number.isInteger(macroStage)||macroStage<1||macroStage>6) throw new Error("macro_stage must be an integer from 1 to 6.");
 if(!Number.isInteger(triggerId)||triggerId<1||triggerId>100) throw new Error("trigger_id must be an integer from 1 to 100.");
 const record={schema_version:"1.0",task_id:taskId,title,owner_brief:ownerBrief,repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",macro_stage:macroStage,trigger_id:triggerId,status:"queued",risk_tier:"low",requested_action:requestedAction,read_scope:readScope,write_scope:writeScope,approval_required:false,approval_status:"not_required",completed_steps:[],next_step:"DIAMOND KING: inspect this durable queue record, verify current repository state, then execute only this owner-approved task on a feature branch.",acceptance_checks:["One stable task ID maps to exactly one GitHub queue issue","Repeated queue triggers return the existing issue instead of creating duplicates","Checkpoint events append to the same issue and are idempotent","Execution uses a feature branch and a pull request","Tests and read-back evidence are recorded before owner review"],stop_condition:"Stop after the bounded task checkpoint or owner-review PR; never merge, deploy or publish without separate owner approval.",idempotency_key:"kings-trigger:"+taskId,created_at:now,updated_at:now,last_verified_at:null};
 if(branch) record.branch=branch;
 if(executionPlan) record.execution_plan=executionPlan;
 return record;
}
export function buildQueueIssueBody(record,workflowRunUrl) {
 return ["# KING's Trigger — Durable Task Record","", "- Task ID: `"+record.task_id+"`","- Idempotency key: `"+record.idempotency_key+"`","- Status: `"+record.status+"`","- Workflow run: "+workflowRunUrl,"","The JSON block below is the initial versioned task-state snapshot. Subsequent checkpoint events are appended as issue comments; do not overwrite or delete history.","","<!-- TRTT_TASK_STATE_V1_START -->","```json",JSON.stringify(record,null,2),"```","<!-- TRTT_TASK_STATE_V1_END -->","","## Execution boundary","- First-party repository only; inspect before writing.","- Feature branch and PR only; owner performs every merge.","- No production deployment, external publishing, GitLab, Blogger, Telegram or Racing work from this queue item.","- This GitHub issue is durable task state, not evidence that an AI runtime is running or that ChatGPT has been woken."].join("\n");
}
export function extractQueueRecord(issueBody) {
 const match=String(issueBody||"").match(/<!-- TRTT_TASK_STATE_V1_START -->\s*```json\s*([\s\S]*?)\s*```\s*<!-- TRTT_TASK_STATE_V1_END -->/);
 if(!match)return null;try{const record=JSON.parse(match[1]);return record&&record.schema_version==="1.0"&&record.repository==="TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS"?record:null;}catch{return null;}
}
export function findExistingTask(issues,idempotencyKey) {
 const marker='"idempotency_key": "'+idempotencyKey+'"';
 return (issues||[]).find(issue=>!issue.pull_request&&String(issue.body||"").includes(marker))||null;
}
export function buildCheckpointComment(input,options={}) {
 const taskId=String(input.taskId||"").trim(),checkpoint=String(input.checkpoint||"").trim(),nextStep=String(input.nextStep||"").trim();
 if(!/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(taskId))throw new Error("A valid task ID is required.");
 if(!checkpoint||checkpoint.length>1000)throw new Error("Checkpoint must contain 1–1000 characters.");
 if(!nextStep||nextStep.length>1000)throw new Error("Next step must contain 1–1000 characters.");
 const eventId=createHash("sha256").update([taskId,checkpoint,nextStep].join("\n")).digest("hex").slice(0,24);
 const timestamp=(options.now instanceof Date?options.now:new Date(options.now||Date.now())).toISOString();
 return {event_id:eventId,body:["<!-- trtt-checkpoint-event:"+eventId+" -->","## KING's Trigger checkpoint","- Task ID: `"+taskId+"`","- Event ID: `"+eventId+"`","- Status: `checkpoint_pending`","- Recorded at: "+timestamp,"","### Verified completed step",checkpoint,"","### Next unfinished step",nextStep,"","This is an append-only event on the durable task issue. It does not start an AI runtime or authorize merge/deployment/publication."].join("\n")};
}
export function findExistingCheckpoint(comments,eventId) {
 const marker="<!-- trtt-checkpoint-event:"+eventId+" -->";return (comments||[]).find(comment=>String(comment.body||"").includes(marker))||null;
}
export function createWorkflowDetails(record) {
 return ["COMMAND: QUEUE_TASK","TASK_ID: "+record.task_id,"TASK_TITLE: "+record.title,"MACRO_STAGE: "+record.macro_stage,"TRIGGER_ID: "+record.trigger_id,"TASK_DETAILS: "+record.owner_brief].join("\n");
}
