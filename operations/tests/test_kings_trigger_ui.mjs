import test from "node:test";
import assert from "node:assert/strict";
import {REPOSITORY,createTaskRecord,addCheckpoint,createNextStepPrompt,createWorkflowDetails} from "../../apps/workspaces/core-os/kings-trigger-console/trigger-state.mjs";
const input={title:"Build one governed feature",ownerBrief:"Inspect the current repository, implement one scoped change, test it and open a PR.",macroStage:"1",triggerId:"10"};
const options={taskId:"TRTT-20261201-KING-ABC123",now:"2026-12-01T20:00:00.000Z"};

test("creates one valid queued task using the Phase 1 record contract",()=>{
 const task=createTaskRecord(input,options);
 assert.equal(task.repository,REPOSITORY);assert.equal(task.status,"queued");assert.equal(task.task_id,options.taskId);
 assert.equal(task.idempotency_key,"kings-trigger:"+options.taskId);assert.equal(task.completed_steps.length,0);
 assert.equal(task.approval_status,"not_required");
});
test("rejects empty task title and brief",()=>{
 assert.throws(()=>createTaskRecord({...input,title:" "},options),/Task title/);
 assert.throws(()=>createTaskRecord({...input,ownerBrief:""},options),/Task brief/);
});
test("rejects invalid roadmap stage and trigger ID",()=>{
 assert.throws(()=>createTaskRecord({...input,macroStage:"7"},options),/roadmap stage/);
 assert.throws(()=>createTaskRecord({...input,triggerId:"101"},options),/trigger ID/);
});
test("rejects invalid task IDs",()=>assert.throws(()=>createTaskRecord(input,{...options,taskId:"main"}),/task ID/));
test("requires a checkpoint before generating NEXT STEP",()=>{
 const task=createTaskRecord(input,options);assert.throws(()=>createNextStepPrompt(task),/verified checkpoint/);
});
test("adds a checkpoint and advances lifecycle state",()=>{
 const task=createTaskRecord(input,options);
 const updated=addCheckpoint(task,"Reviewed the current main branch and verified the design contract.","Implement the one-task intake panel.");
 assert.equal(updated.status,"checkpoint_pending");assert.equal(updated.completed_steps.length,1);
 assert.equal(updated.next_step,"Implement the one-task intake panel.");assert.equal(task.completed_steps.length,0);
});
test("NEXT STEP is linked to task ID, checkpoint and next unfinished step",()=>{
 const task=addCheckpoint(createTaskRecord(input,options),"Verified the task-state contract and main branch.","Build the checkpoint UI.");
 const prompt=createNextStepPrompt(task);
 assert.match(prompt,new RegExp(task.task_id));assert.match(prompt,/Verified the task-state contract/);
 assert.match(prompt,/Build the checkpoint UI/);
});
test("workflow details preserve one-task scope and owner approval boundary",()=>{
 const details=createWorkflowDetails(createTaskRecord(input,options));
 assert.match(details,/KING'S TRIGGER TASK/);assert.match(details,/TRTT-20261201-KING-ABC123/);
 assert.match(details,/feature branch and PR only/);assert.match(details,/no merge, deployment or publication/i);
});
