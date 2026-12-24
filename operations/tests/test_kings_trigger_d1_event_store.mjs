import test from "node:test";
import assert from "node:assert/strict";
import {createD1EventStore} from "../../engine/agent-bridge/d1-event-store.mjs";
import {EVENT_TYPE} from "../../engine/agent-bridge/protocol.mjs";
import {createQueueRecord} from "../scripts/kings_trigger_queue.mjs";

const repository = "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS";
const event = {
  event_type:EVENT_TYPE,
  event_id:"evt-d1-20261202-0001",
  task_id:"TRTT-20261202-D1STORE",
  repository,
  issue_number:789,
  action:"START"
};
const record = {
  ...createQueueRecord({
    taskId:event.task_id,
    title:"D1 event store test fixture",
    ownerBrief:"Exercise the D1 event-store contract without a live Cloudflare database.",
    macroStage:4,
    triggerId:4
  },{now:new Date("2026-12-02T00:00:00.000Z")}),
  issue_number:event.issue_number
};

class FakeD1 {
  constructor() { this.tasks=new Map(); this.events=new Map(); this.attempts=new Map(); this.nextAttempt=1; }
  prepare(sql) {
    const db=this;
    return {
      bind(...params) {
        return {
          sql, params,
          async all() { return {results:db.execute(sql,params)}; },
          async first() { return db.execute(sql,params)[0] ?? null; }
        };
      }
    };
  }
  async batch(statements) {
    return statements.map(item=>({results:this.execute(item.sql,item.params)}));
  }
  execute(sql,p) {
    if (sql.includes("INSERT INTO tasks")) {
      const [taskId,issueNumber,repo,title,ownerBrief,macroStage,triggerId,status,riskTier,action,
        readScope,writeScope,branch,headSha,prUrl,approvalRequired,approvalStatus,
        completedSteps,acceptanceChecks,nextStep,stopCondition,idempotencyKey,recordJson,
        createdAt,updatedAt,lastVerifiedAt]=p;
      const existing=this.tasks.get(taskId);
      if (existing && existing.idempotency_key!==idempotencyKey) return [];
      this.tasks.set(taskId,{task_id:taskId,issue_number:issueNumber,repository:repo,title,owner_brief:ownerBrief,
        macro_stage:macroStage,trigger_id:triggerId,status,risk_tier:riskTier,requested_action:action,
        read_scope_json:readScope,write_scope_json:writeScope,branch,head_sha:headSha,pull_request_url:prUrl,
        approval_required:approvalRequired,approval_status:approvalStatus,completed_steps_json:completedSteps,
        acceptance_checks_json:acceptanceChecks,next_step:nextStep,stop_condition:stopCondition,
        idempotency_key:idempotencyKey,record_json:recordJson,created_at:createdAt,updated_at:updatedAt,last_verified_at:lastVerifiedAt});
      return [{task_id:taskId}];
    }
    if (sql.includes("INSERT INTO events")) {
      const [eventId,taskId,eventType,action,payload,receivedAt,expectedTaskId,idempotencyKey]=p;
      if (!this.tasks.has(expectedTaskId) || this.tasks.get(expectedTaskId).idempotency_key!==idempotencyKey) return [];
      if (!this.events.has(eventId)) this.events.set(eventId,{event_id:eventId,task_id:taskId,event_type:eventType,action,payload_json:payload,received_at:receivedAt});
      return this.events.get(eventId).payload_json===payload?[{event_id:eventId}]:[];
    }
    if (sql.includes("INSERT INTO execution_attempts")) {
      const [eventId,taskId,startedAt,filterEvent,activeEvent,matchEvent,matchTask,eventType,action,payload]=p;
      const stored=this.events.get(eventId);
      if (!stored || stored.task_id!==matchTask || stored.event_type!==eventType || stored.action!==action || stored.payload_json!==payload) return [];
      const list=this.attempts.get(eventId)||[];
      const latest=list.at(-1);
      if (latest && ["claimed","completed"].includes(latest.status)) return [];
      const attempt={attempt_id:this.nextAttempt++,event_id:eventId,task_id:taskId,attempt_number:(latest?.attempt_number||0)+1,status:"claimed",started_at:startedAt,finished_at:null,error_code:null,output_summary:null};
      list.push(attempt); this.attempts.set(eventId,list);
      return [{attempt_id:attempt.attempt_id,attempt_number:attempt.attempt_number}];
    }
    if (sql.includes("SELECT event_id, task_id, event_type, action, payload_json FROM events")) {
      const row=this.events.get(p[0]); return row?[row]:[];
    }
    if (sql.includes("WHERE event_id=? AND attempt_number=?") && sql.includes("SELECT task_id, attempt_number, status")) {
      const target=(this.attempts.get(p[0])||[]).find(item=>item.attempt_number===p[1]);
      return target?[{task_id:target.task_id,attempt_number:target.attempt_number,status:target.status}]:[];
    }
    if (sql.includes("SELECT task_id, attempt_number, status") && sql.includes("FROM execution_attempts")) {
      const latest=(this.attempts.get(p[0])||[]).at(-1);
      return latest?.status==="claimed"?[{task_id:latest.task_id,attempt_number:latest.attempt_number,status:latest.status}]:[];
    }
    if (sql.includes("SELECT status, attempt_number FROM execution_attempts")) {
      const latest=(this.attempts.get(p[0])||[]).at(-1); return latest?[latest]:[];
    }
    if (sql.includes("UPDATE execution_attempts") && sql.includes("status='completed'")) {
      const [finishedAt,summary,eventId,taskId,attemptNumber]=p; const list=this.attempts.get(eventId)||[];
      const target=list.find(item=>item.attempt_number===attemptNumber);
      if (!target || target.task_id!==taskId || target.status!=="claimed") return [];
      Object.assign(target,{status:"completed",finished_at:finishedAt,output_summary:summary}); return [{attempt_id:target.attempt_id}];
    }
    if (sql.includes("UPDATE execution_attempts") && sql.includes("status='failed'")) {
      const [finishedAt,errorCode,summary,eventId,attemptNumber]=p; const list=this.attempts.get(eventId)||[];
      const target=list.find(item=>item.attempt_number===attemptNumber);
      if (!target || target.status!=="claimed") return [];
      Object.assign(target,{status:"failed",finished_at:finishedAt,error_code:errorCode,output_summary:summary}); return [{attempt_id:target.attempt_id}];
    }
    throw new Error("FakeD1 received an unexpected SQL statement");
  }
}

function makeStore(db) {
  let tick=0;
  return createD1EventStore({db,clock:()=>new Date(Date.UTC(2026,11,2,0,0,tick++)).toISOString()});
}

test("D1 event store atomically claims, completes and suppresses duplicate deliveries", async () => {
  const db=new FakeD1(), store=makeStore(db);
  assert.equal(await store.claim(event.event_id,{event,task:record}),"claimed");
  assert.equal(db.events.size,1);
  assert.equal(db.attempts.get(event.event_id).length,1);
  const attempt=await store.getActiveAttempt(event.event_id);
  await store.complete(event.event_id,{task_id:event.task_id,attempt_number:attempt.attempt_number,result_status:"finished"});
  assert.equal(await store.claim(event.event_id,{event,task:record}),"completed");
  assert.equal(db.attempts.get(event.event_id).length,1);
});

test("D1 event store returns in_progress for a concurrent or previously claimed event", async () => {
  const db=new FakeD1(), store=makeStore(db);
  const claims=await Promise.all(Array.from({length:6},()=>store.claim(event.event_id,{event,task:record})));
  assert.equal(claims.filter(value=>value==="claimed").length,1);
  assert.equal(claims.filter(value=>value==="in_progress").length,5);
  assert.equal(db.attempts.get(event.event_id).length,1);
});

test("D1 event store retries only after failure and increments attempt number", async () => {
  const db=new FakeD1(), store=makeStore(db);
  assert.equal(await store.claim(event.event_id,{event,task:record}),"claimed");
  await store.fail(event.event_id,"temporary adapter failure",1);
  assert.equal(await store.claim(event.event_id,{event,task:record}),"claimed");
  assert.deepEqual(db.attempts.get(event.event_id).map(item=>[item.status,item.attempt_number]),[["failed",1],["claimed",2]]);
  await store.complete(event.event_id,{task_id:event.task_id,attempt_number:2});
  await assert.rejects(store.fail(event.event_id,"no active attempt",2),/specified execution attempt is not active/);
});

test("D1 event store rejects event ID reuse with a different payload", async () => {
  const db=new FakeD1(), store=makeStore(db);
  assert.equal(await store.claim(event.event_id,{event,task:record}),"claimed");
  const changed={...event,action:"CONTINUE"};
  await assert.rejects(store.claim(event.event_id,{event:changed,task:record}),/different event payload/);
});

test("D1 event store validates the task and event before writing", async () => {
  const db=new FakeD1(), store=makeStore(db);
  await assert.rejects(store.claim("bad",{event,task:record}),/invalid event ID/);
  await assert.rejects(store.claim(event.event_id,{event,task:{...record,repository:"OTHER/repo"}}),/allowlist/);
  assert.equal(db.tasks.size,0);
  assert.equal(db.events.size,0);
});

test("D1 event store requires a Cloudflare D1 batch binding", () => {
  assert.throws(()=>createD1EventStore({db:{prepare(){}}}),/prepare\(\) and batch\(\)/);
});

test("D1 terminal transitions are bound to the exact attempt and cannot close a retry",async()=>{
  const db=new FakeD1(),store=makeStore(db);
  assert.equal(await store.claim(event.event_id,{event,task:record}),"claimed");
  await store.fail(event.event_id,"first attempt failed",1);
  assert.equal(await store.claim(event.event_id,{event,task:record}),"claimed");
  await assert.rejects(store.complete(event.event_id,{
    task_id:event.task_id,attempt_number:1,result_status:"late_callback"
  }),/specified execution attempt is not active/);
  const active=await store.getActiveAttempt(event.event_id);
  assert.deepEqual(active,{task_id:event.task_id,attempt_number:2,status:"claimed"});
  await store.complete(event.event_id,{
    task_id:event.task_id,attempt_number:2,result_status:"second_attempt_finished"
  });
  assert.equal(db.attempts.get(event.event_id)[1].status,"completed");
});

test("D1 event store reads terminal attempt state for callback deduplication",async()=>{
  const db=new FakeD1(),store=makeStore(db);
  assert.equal(await store.claim(event.event_id,{event,task:record}),"claimed");
  await store.complete(event.event_id,{task_id:event.task_id,attempt_number:1,result_status:"finished"});
  assert.deepEqual(await store.getAttempt(event.event_id,1),{
    task_id:event.task_id,attempt_number:1,status:"completed"
  });
  assert.equal(await store.getAttempt(event.event_id,2),null);
});
