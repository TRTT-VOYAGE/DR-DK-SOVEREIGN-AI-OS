export const REPOSITORY = "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS";

export function createTaskRecord(input, options = {}) {
  const title = String(input.title || "").trim();
  const ownerBrief = String(input.ownerBrief || "").trim();
  const macroStage = Number(input.macroStage);
  const triggerId = Number(input.triggerId);
  const taskId = String(options.taskId || "").trim();
  const now = options.now instanceof Date ? options.now.toISOString() : new Date(options.now || Date.now()).toISOString();
  if (!title || title.length > 160) throw new Error("Task title must contain 1–160 characters.");
  if (!ownerBrief || ownerBrief.length > 4000) throw new Error("Task brief must contain 1–4000 characters.");
  if (!Number.isInteger(macroStage) || macroStage < 1 || macroStage > 6) throw new Error("Choose a roadmap stage from 1 to 6.");
  if (!Number.isInteger(triggerId) || triggerId < 1 || triggerId > 100) throw new Error("Choose a trigger ID from 1 to 100.");
  if (!/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(taskId)) throw new Error("A valid generated task ID is required.");
  return {
    schema_version:"1.0", task_id:taskId, title, owner_brief:ownerBrief,
    repository:REPOSITORY, macro_stage:macroStage, trigger_id:triggerId,
    status:"queued", risk_tier:"low", requested_action:"inspect",
    read_scope:[], write_scope:[], approval_required:false, approval_status:"not_required",
    completed_steps:[], next_step:"Review this draft, then submit the task through the GitHub Sovereign Trigger workflow.",
    acceptance_checks:[
      "One owner brief maps to this single stable task ID",
      "Repository and task scope are verified before any write",
      "Execution uses a feature branch and a pull request",
      "Tests and read-back evidence are recorded before owner review"
    ],
    stop_condition:"Stop after preparing this local draft. Do not write repository files, merge, deploy, publish or start external work from this screen.",
    idempotency_key:"kings-trigger:"+taskId, created_at:now, updated_at:now, last_verified_at:null
  };
}

export function addCheckpoint(record, checkpoint, nextStep) {
  const note=String(checkpoint||"").trim(), next=String(nextStep||"").trim();
  if (!record || !/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(record.task_id||"")) throw new Error("Load a valid task before adding a checkpoint.");
  if (!note || note.length>1000) throw new Error("Checkpoint must contain 1–1000 characters.");
  if (!next || next.length>1000) throw new Error("Next step must contain 1–1000 characters.");
  return {...record,status:"checkpoint_pending",completed_steps:[...record.completed_steps,note],next_step:next,updated_at:new Date().toISOString()};
}

export function createNextStepPrompt(record) {
  if (!record || !record.task_id) throw new Error("No task is loaded.");
  if (!Array.isArray(record.completed_steps) || record.completed_steps.length===0) throw new Error("Add a verified checkpoint before creating a NEXT STEP trigger.");
  return [
    "NEXT STEP — Resume task "+record.task_id+".",
    "Latest checkpoint: "+record.completed_steps[record.completed_steps.length-1],
    "Next unfinished step: "+record.next_step,
    "Reload the durable task record, verify the current feature-branch head and existing PR, then execute only this next bounded step.",
    "Do not repeat completed work, create duplicate records, merge, deploy or publish. Stop at the next owner checkpoint."
  ].join("\n");
}

export function createWorkflowDetails(record) {
  return [
    "KING'S TRIGGER TASK", "Task ID: "+record.task_id, "Title: "+record.title,
    "Repository: "+record.repository, "Roadmap stage: "+record.macro_stage,
    "Trigger ID: "+record.trigger_id, "Owner brief: "+record.owner_brief,
    "Execution boundary: Inspect first; feature branch and PR only; no merge, deployment or publication.",
    "Idempotency key: "+record.idempotency_key,
    "GitHub workflow command: QUEUE_TASK",
    "Task title: "+record.title,
    "Macro stage: "+record.macro_stage,
    "Trigger ID: "+record.trigger_id,
    "Task details: "+record.owner_brief
  ].join("\n");
}
