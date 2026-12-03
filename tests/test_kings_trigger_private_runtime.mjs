import test from "node:test";
import assert from "node:assert/strict";
import {createPrivateRuntimeHandler} from "../agent-bridge/private-runtime-worker.mjs";
import {EVENT_TYPE} from "../agent-bridge/protocol.mjs";
import {createQueueRecord} from "../scripts/kings_trigger_queue.mjs";

const event={event_type:EVENT_TYPE,event_id:"evt-private-runtime-001",task_id:"TRTT-20261202-PRIVATE",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",issue_number:321,action:"START"};
const task={...createQueueRecord({taskId:event.task_id,title:"Private runtime fixture",ownerBrief:"Test secure runtime contract.",macroStage:4,triggerId:4},{now:new Date("2026-12-02T00:00:00.000Z")}),issue_number:event.issue_number};
const payload={event,task,attempt:{attempt_number:1}};
const ingressSecret="a".repeat(64),callbackSecret="b".repeat(64),executorSecret="c".repeat(64);
function req(path="/v1/execute",body=payload,secret=ingressSecret){return new Request("https://runtime.test"+path,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+secret},body:JSON.stringify(body)});}
function env(executorResponse=new Response(JSON.stringify({status:"completed",result_status:"finished"}),{status:200})){
 const calls={executor:0,callbacks:[]};
 const value={KING_RUNTIME_INGRESS_SECRET:ingressSecret,KING_RUNTIME_CALLBACK_SECRET:callbackSecret,KING_AGENT_EXECUTOR_CALLBACK_SECRET:executorSecret,
  KING_INGRESS:{async fetch(request){calls.callbacks.push({url:request.url,authorization:request.headers.get("authorization"),body:await request.json()});return new Response(JSON.stringify({status:"completed"}),{status:200});}},
  KING_AGENT_EXECUTOR_INGRESS_SECRET:"c".repeat(64),
  KING_AGENT_EXECUTOR:{async fetch(request){if(new URL(request.url).pathname==="/healthz")return new Response(JSON.stringify({status:"alive",readiness:"configured"}),{status:200,headers:{"content-type":"application/json"}});calls.executor++;calls.executorAuthorization=request.headers.get("authorization");calls.executorBody=await request.json();return executorResponse;}}};
 return {value,calls};
}
test("health reports configuration without exposing secrets",async()=>{const {value}=env();const r=await createPrivateRuntimeHandler()(new Request("https://runtime.test/healthz"),value);assert.equal(r.status,200);assert.deepEqual(await r.json(),{status:"alive",readiness:"ready",executor_configured:true});});

test("private runtime health probes the executor through its Service Binding",async()=>{
 const {value,calls}=env();
 const r=await createPrivateRuntimeHandler()(new Request("https://runtime.test/healthz"),value);
 assert.equal(r.status,200);
 assert.deepEqual(await r.json(),{status:"alive",readiness:"ready",executor_configured:true});
 assert.equal(calls.executor,0);
});
test("private runtime readiness is not_ready when executor health is unavailable",async()=>{
 const {value}=env();
 value.KING_AGENT_EXECUTOR={async fetch(){return new Response("unavailable",{status:503});}};
 const r=await createPrivateRuntimeHandler()(new Request("https://runtime.test/healthz"),value);
 assert.equal(r.status,200);
 assert.deepEqual(await r.json(),{status:"alive",readiness:"not_ready",executor_configured:false});
});

test("rejects missing or incorrect ingress shared secret",async()=>{const {value,calls}=env();const r=await createPrivateRuntimeHandler()(req("/v1/execute",payload,"d".repeat(64)),value);assert.equal(r.status,401);assert.equal(calls.executor,0);});
test("fails closed when agent executor binding is absent",async()=>{const {value}=env();delete value.KING_AGENT_EXECUTOR;const r=await createPrivateRuntimeHandler()(req(),value);assert.equal(r.status,503);});
test("valid request forwards only validated event/task/attempt to executor",async()=>{const {value,calls}=env();const r=await createPrivateRuntimeHandler()(req(),value);assert.equal(r.status,202);assert.equal((await r.json()).execution_status,"completed");assert.equal(calls.executor,1);assert.equal(calls.executorAuthorization,"Bearer "+"c".repeat(64));assert.deepEqual(calls.executorBody,payload);assert.equal(calls.callbacks.length,1);assert.equal(calls.callbacks[0].authorization,"Bearer "+callbackSecret);assert.match(calls.callbacks[0].url,/\/complete$/);});
test("accepted asynchronous executor remains pending without false completion",async()=>{const {value,calls}=env(new Response(null,{status:202}));const r=await createPrivateRuntimeHandler()(req(),value);assert.equal(r.status,202);assert.equal((await r.json()).execution_status,"pending");assert.equal(calls.callbacks.length,0);});
test("rejects invalid task policy before executor handoff",async()=>{const {value,calls}=env();const bad={...payload,task:{...task,requested_action:"merge"}};const r=await createPrivateRuntimeHandler()(req("/v1/execute",bad),value);assert.equal(r.status,422);assert.equal(calls.executor,0);});
test("async executor callback authenticates and forwards terminal result",async()=>{const {value,calls}=env();const body={task_id:task.task_id,attempt_number:1,result_status:"finished"};const r=await createPrivateRuntimeHandler()(req("/v1/executor/events/"+event.event_id+"/complete",body,executorSecret),value);assert.equal(r.status,200);assert.equal(calls.callbacks.length,1);});
test("async executor callback rejects wrong secret",async()=>{const {value,calls}=env();const body={task_id:task.task_id,attempt_number:1,result_status:"finished"};const r=await createPrivateRuntimeHandler()(req("/v1/executor/events/"+event.event_id+"/complete",body,"e".repeat(64)),value);assert.equal(r.status,401);assert.equal(calls.callbacks.length,0);});
