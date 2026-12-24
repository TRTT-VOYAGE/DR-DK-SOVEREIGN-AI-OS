import test from "node:test";
import assert from "node:assert/strict";
import {createWorkerHandler} from "../../engine/agent-bridge/worker.mjs";
import {EVENT_TYPE} from "../../engine/agent-bridge/protocol.mjs";
import {createQueueRecord} from "../scripts/kings_trigger_queue.mjs";

const event = {
  event_type:EVENT_TYPE,
  event_id:"evt-worker-20261202-001",
  task_id:"TRTT-20261202-WORKER",
  repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
  issue_number:321,
  action:"START"
};
const task = {
  ...createQueueRecord({
    taskId:event.task_id,
    title:"Worker ingress contract fixture",
    ownerBrief:"Exercise the Worker-native ingress without Cloudflare resources.",
    macroStage:4,
    triggerId:4
  },{now:new Date("2026-12-02T00:00:00.000Z")}),
  issue_number:event.issue_number
};

function request(body=event, options={}) {
  return new Request("https://worker.test/v1/events", {
    method:"POST",
    headers:{
      "content-type":"application/json",
      "authorization":"Bearer ghs_test_installation_token_1234567890",
      ...(options.headers || {})
    },
    body:options.rawBody ?? JSON.stringify(body)
  });
}

function harness({claimResult="claimed", durableTask=task, runtimeStatus=202, runtimeBody=null, runtimeHealth={status:"alive",readiness:"ready",executor_configured:true}, d1Tables=["tasks","events","execution_attempts","checkpoints","owner_approvals","audit_log"]}={}) {
  const calls={github:0, claim:0, complete:[], fail:[], runtime:0, runtimeBody:null, readinessRuntime:0};
  const eventStore={
    async claim(){calls.claim++;return claimResult;},
    async getAttempt(_id,attemptNumber){return {task_id:event.task_id,attempt_number:attemptNumber,status:"claimed"};},
    async getActiveAttempt(){return {task_id:event.task_id,attempt_number:1,status:"claimed"};},
    async complete(_id,details){calls.complete.push(details);return "completed";},
    async fail(_id,reason,attemptNumber){calls.fail.push({reason,attemptNumber});return "failed";}
  };
  const handler=createWorkerHandler({
    githubFactory:({token})=>{assert.match(token,/^ghs_/);calls.github++;return {getIssue:async()=>({number:event.issue_number})};},
    taskStoreFactory:()=>({getTask:async()=>durableTask}),
    eventStoreFactory:()=>eventStore,
    clock:()=>new Date("2026-12-02T12:00:00.000Z").toISOString()
  });
  const env={
    TRTT_KING_DB:{prepare(sql){return {bind(...names){return {async all(){return {results:d1Tables.filter(name=>names.includes(name)).map(name=>({name}))};}};}};},batch(){}},
    KING_RUNTIME:{async fetch(req){if(new URL(req.url).pathname==="/healthz"){calls.readinessRuntime++;return new Response(JSON.stringify(runtimeHealth),{status:200,headers:{"content-type":"application/json"}});}calls.runtime++;calls.runtimeBody=await req.json();calls.runtimeAuthorization=req.headers.get("authorization");return new Response(runtimeBody?JSON.stringify(runtimeBody):null,{status:runtimeStatus,headers:runtimeBody?{"content-type":"application/json"}:{}});}},
    KING_RUNTIME_CALLBACK_SECRET:"a".repeat(64),
    KING_RUNTIME_INGRESS_SECRET:"c".repeat(64)
  };
  return {handler,env,calls};
}

test("health endpoint reports liveness without claiming readiness", async()=>{
  const {handler}=harness();
  const response=await handler(new Request("https://worker.test/healthz"));
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{status:"alive",readiness:"not_checked"});
});


test("readiness endpoint confirms all required D1 tables and private service health",async()=>{
  const {handler,env,calls}=harness();
  const response=await handler(new Request("https://worker.test/readyz"),env);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{
    status:"alive",readiness:"ready",
    components:{d1:"ready",private_runtime:"ready",agent_executor:"configured"}
  });
  assert.equal(calls.readinessRuntime,1);
  assert.equal(calls.github,0);
  assert.equal(calls.claim,0);
});

test("readiness endpoint fails closed when required D1 tables are missing",async()=>{
  const {handler,env}=harness({d1Tables:["tasks","events"]});
  const response=await handler(new Request("https://worker.test/readyz"),env);
  assert.equal(response.status,503);
  assert.equal((await response.json()).components.d1,"not_ready");
});

test("readiness endpoint fails closed when private runtime or executor is not ready",async()=>{
  const {handler,env}=harness({runtimeHealth:{status:"alive",readiness:"not_ready",executor_configured:false}});
  const response=await handler(new Request("https://worker.test/readyz"),env);
  assert.equal(response.status,503);
  assert.deepEqual((await response.json()).components,{
    d1:"ready",private_runtime:"not_ready",agent_executor:"not_ready"
  });
});

test("readiness response does not expose credentials or internal error details",async()=>{
  const {handler,env}=harness({runtimeHealth:{status:"alive",readiness:"not_ready",executor_configured:false}});
  const response=await handler(new Request("https://worker.test/readyz"),env);
  const body=await response.text();
  assert.equal(body.includes("KING_RUNTIME"),false);
  assert.equal(body.includes("authorization"),false);
  assert.equal(body.includes("secret"),false);
});

test("rejects missing bearer authentication before GitHub or D1 access",async()=>{
  const {handler,env,calls}=harness();
  const req=request(event,{headers:{authorization:""}});
  const response=await handler(req,env);
  assert.equal(response.status,401);
  assert.equal(calls.github,0);
  assert.equal(calls.claim,0);
});

test("fails closed when the private runtime binding is absent",async()=>{
  const {handler,env,calls}=harness();
  delete env.KING_RUNTIME;
  const response=await handler(request(),env);
  assert.equal(response.status,503);
  assert.equal(calls.github,0);
  assert.equal(calls.claim,0);
});

test("valid event is authenticated through GitHub Issue lookup and handed to private runtime",async()=>{
  const {handler,env,calls}=harness();
  const response=await handler(request(),env);
  assert.equal(response.status,202);
  assert.deepEqual(await response.json(),{
    status:"accepted",
    event_id:event.event_id,
    task_id:event.task_id,
    execution_status:"pending",
    attempt_number:1,
    runtime_status:202
  });
  assert.equal(calls.github,1);
  assert.equal(calls.claim,1);
  assert.equal(calls.runtime,1);
  assert.equal(calls.complete.length,0);
  assert.equal(calls.fail.length,0);
  assert.deepEqual(calls.runtimeBody,{event,task,attempt:{attempt_number:1}});
  assert.equal(calls.runtimeAuthorization,"Bearer "+"c".repeat(64));
});

test("completed duplicate event is suppressed before runtime handoff",async()=>{
  const {handler,env,calls}=harness({claimResult:"completed"});
  const response=await handler(request(),env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).status,"duplicate_ignored");
  assert.equal(calls.runtime,0);
  assert.equal(calls.complete.length,0);
});

test("policy-rejected task is recorded as failed and never reaches runtime",async()=>{
  const {handler,env,calls}=harness({durableTask:{...task,requested_action:"merge"}});
  const response=await handler(request(),env);
  assert.equal(response.status,403);
  assert.deepEqual(calls.fail,[{reason:"task_policy_rejected",attemptNumber:1}]);
  assert.equal(calls.runtime,0);
});

test("runtime handoff failure records a failed attempt",async()=>{
  const {handler,env,calls}=harness({runtimeStatus:503});
  const response=await handler(request(),env);
  assert.equal(response.status,502);
  assert.deepEqual(calls.fail,[{reason:"runtime_handoff_failed",attemptNumber:1}]);
  assert.equal(calls.complete.length,0);
});

test("rejects oversized payloads before parsing",async()=>{
  const {handler,env,calls}=harness();
  const large=new Request("https://worker.test/v1/events",{
    method:"POST",
    headers:{
      "content-type":"application/json",
      "authorization":"Bearer ghs_test_installation_token_1234567890"
    },
    body:" ".repeat(65537)
  });
  const response=await handler(large,env);
  assert.equal(response.status,413);
  assert.equal(calls.github,0);
});

const callbackRequest=(outcome="complete",body={task_id:event.task_id,attempt_number:1,result_status:"finished"})=>new Request(
  `https://worker.test/v1/runtime/events/${event.event_id}/${outcome}`,
  {method:"POST",headers:{
    "content-type":"application/json",
    "authorization":`Bearer ${"a".repeat(64)}`
  },body:JSON.stringify(body)}
);

test("authenticated runtime completion callback closes only the active attempt",async()=>{
  const {handler,env,calls}=harness();
  const response=await handler(callbackRequest(),env);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{
    status:"completed",event_id:event.event_id,attempt_number:1
  });
  assert.deepEqual(calls.complete,[{
    task_id:event.task_id,attempt_number:1,result_status:"finished"
  }]);
});

test("runtime callback rejects an invalid secret",async()=>{
  const {handler,env,calls}=harness();
  const req=new Request(`https://worker.test/v1/runtime/events/${event.event_id}/complete`,{
    method:"POST",headers:{"content-type":"application/json","authorization":`Bearer ${"b".repeat(64)}`},
    body:JSON.stringify({task_id:event.task_id,attempt_number:1,result_status:"finished"})
  });
  const response=await handler(req,env);
  assert.equal(response.status,401);
  assert.equal(calls.complete.length,0);
});

test("runtime callback rejects a stale attempt number",async()=>{
  const {handler,env,calls}=harness();
  const response=await handler(callbackRequest("complete",{
    task_id:event.task_id,attempt_number:2,result_status:"finished"
  }),env);
  assert.equal(response.status,409);
  assert.equal(calls.complete.length,0);
});

test("authenticated runtime failure callback records failure",async()=>{
  const {handler,env,calls}=harness();
  const response=await handler(callbackRequest("fail",{
    task_id:event.task_id,attempt_number:1,error_code:"runtime_execution_failed"
  }),env);
  assert.equal(response.status,200);
  assert.deepEqual(calls.fail,[{reason:"runtime_execution_failed",attemptNumber:1}]);
});

test("duplicate runtime completion callback is idempotently acknowledged",async()=>{
  const {handler,env}=harness();
  const eventStore={
    async getAttempt(){return {task_id:event.task_id,attempt_number:1,status:"completed"};},
    async getActiveAttempt(){throw new Error("completed callback must not need active attempt");}
  };
  const duplicateHandler=createWorkerHandler({eventStoreFactory:()=>eventStore});
  const response=await duplicateHandler(callbackRequest(),env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).status,"duplicate_ignored");
});

test("returns terminal completion only after private runtime callback has completed",async()=>{
  const {handler,env}=harness({runtimeBody:{status:"accepted",execution_status:"completed"}});
  const response=await handler(request(),env);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{status:"completed",execution_status:"completed",event_id:event.event_id,task_id:event.task_id,attempt_number:1});
});
test("surfaces terminal executor failure to the queue workflow",async()=>{
  const {handler,env}=harness({runtimeBody:{status:"accepted",execution_status:"failed"}});
  const response=await handler(request(),env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).status,"failed");
});
