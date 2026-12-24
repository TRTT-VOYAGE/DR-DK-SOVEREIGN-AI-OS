import test from "node:test";
import assert from "node:assert/strict";
import {createPrivateRuntimeHandler} from "../../engine/agent-bridge/private-runtime-worker.mjs";
import {EVENT_TYPE} from "../../engine/agent-bridge/protocol.mjs";
import {createQueueRecord} from "../scripts/kings_trigger_queue.mjs";

const event={event_type:EVENT_TYPE,event_id:"evt-private-runtime-001",task_id:"TRTT-20261202-PRIVATE",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",issue_number:321,action:"START"};
const task={...createQueueRecord({taskId:event.task_id,title:"Private runtime fixture",ownerBrief:"Test secure runtime contract.",macroStage:4,triggerId:4},{now:new Date("2026-12-02T00:00:00.000Z")}),issue_number:event.issue_number};
const payload={event,task,attempt:{attempt_number:1}};
const ingressSecret="a".repeat(64),callbackSecret="b".repeat(64),executorSecret="c".repeat(64);
function req(path="/v1/execute",body=payload,secret=ingressSecret){return new Request("https://runtime.test"+path,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+secret},body:JSON.stringify(body)});}
function env(executorResponse=new Response(JSON.stringify({status:"completed",result_status:"finished"}),{status:200})){
 const calls={executor:0,callbacks:[]};
 const value={KING_RUNTIME_INGRESS_SECRET:ingressSecret,KING_RUNTIME_CALLBACK_SECRET:callbackSecret,KING_AGENT_EXECUTOR_CALLBACK_SECRET:executorSecret,
  KING_INGRESS:{async fetch(request){const body=await request.json();const url=new URL(request.url);const eventId=url.pathname.split("/").at(-2);const status=url.pathname.endsWith("/complete")?"completed":"failed";calls.callbacks.push({url:request.url,authorization:request.headers.get("authorization"),body});return new Response(JSON.stringify({status,event_id:eventId,attempt_number:body.attempt_number}),{status:200});}},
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
function callbackRequest(outcome="complete",body={task_id:task.task_id,attempt_number:1,result_status:"finished"},secret=executorSecret,headers={"content-type":"application/json"}) {
 const path="/v1/executor/events/"+event.event_id+"/"+outcome;
 return new Request("https://runtime.test"+path,{method:"POST",headers:{...headers,...(secret?{authorization:"Bearer "+secret}:{})},body:typeof body==="string"?body:JSON.stringify(body)});
}
test("async executor callback authenticates and forwards a receipt-bound completion",async()=>{
 const {value,calls}=env();const body={task_id:task.task_id,attempt_number:1,result_status:"finished"};
 const r=await createPrivateRuntimeHandler()(callbackRequest("complete",body),value);
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{status:"completed",event_id:event.event_id,attempt_number:1});
 assert.equal(calls.callbacks.length,1);assert.equal(calls.callbacks[0].authorization,"Bearer "+callbackSecret);assert.deepEqual(calls.callbacks[0].body,body);
});
test("async executor callback forwards the exact failure payload",async()=>{
 const {value,calls}=env();const body={task_id:task.task_id,attempt_number:1,error_code:"worker_timeout"};
 const r=await createPrivateRuntimeHandler()(callbackRequest("fail",body),value);
 assert.equal(r.status,200);assert.deepEqual(calls.callbacks[0].body,body);assert.match(calls.callbacks[0].url,/\/fail$/);
});
test("async executor callback rejects wrong or missing credentials before ingress",async()=>{
 for(const secret of ["e".repeat(64),null]){const {value,calls}=env();const r=await createPrivateRuntimeHandler()(callbackRequest("complete",undefined,secret),value);assert.equal(r.status,401);assert.equal(calls.callbacks.length,0);}
});
test("async executor callback fails closed when callback secret is not configured",async()=>{
 const {value,calls}=env();delete value.KING_AGENT_EXECUTOR_CALLBACK_SECRET;
 const r=await createPrivateRuntimeHandler()(callbackRequest(),value);assert.equal(r.status,503);assert.equal(calls.callbacks.length,0);
});
test("async executor callback rejects extra or missing payload fields",async()=>{
 for(const body of [{task_id:task.task_id,attempt_number:1,result_status:"finished",extra:true},{task_id:task.task_id,attempt_number:1}]){
  const {value,calls}=env();const r=await createPrivateRuntimeHandler()(callbackRequest("complete",body),value);assert.equal(r.status,422);assert.equal(calls.callbacks.length,0);
 }
});
test("async executor callback rejects malformed task identity, attempt and result code",async()=>{
 const cases=[
  {task_id:"wrong",attempt_number:1,result_status:"finished"},
  {task_id:task.task_id,attempt_number:0,result_status:"finished"},
  {task_id:task.task_id,attempt_number:1,result_status:"bad code!"}
 ];
 for(const body of cases){const {value,calls}=env();const r=await createPrivateRuntimeHandler()(callbackRequest("complete",body),value);assert.equal(r.status,422);assert.equal(calls.callbacks.length,0);}
});
test("async executor callback enforces JSON content type, syntax and byte budget",async()=>{
 const h=createPrivateRuntimeHandler();
 let {value,calls}=env();let r=await h(callbackRequest("complete",{},executorSecret,{"content-type":"text/plain"}),value);assert.equal(r.status,415);assert.equal(calls.callbacks.length,0);
 ({value,calls}=env());r=await h(callbackRequest("complete","{broken"),value);assert.equal(r.status,400);assert.equal(calls.callbacks.length,0);
 ({value,calls}=env());r=await h(callbackRequest("complete","x".repeat(16*1024+1)),value);assert.equal(r.status,413);assert.equal(calls.callbacks.length,0);
});
test("async executor callback rejects an invalid event route",async()=>{
 const {value,calls}=env();const r=await createPrivateRuntimeHandler()(new Request("https://runtime.test/v1/executor/events/bad/complete",{method:"POST"}),value);assert.equal(r.status,404);assert.equal(calls.callbacks.length,0);
});
test("async executor callback fails closed when ingress is absent or rejects the callback",async()=>{
 let {value,calls}=env();delete value.KING_INGRESS;let r=await createPrivateRuntimeHandler()(callbackRequest(),value);assert.equal(r.status,502);assert.equal(calls.callbacks.length,0);
 ({value,calls}=env());value.KING_INGRESS={async fetch(){return new Response("no",{status:503});}};r=await createPrivateRuntimeHandler()(callbackRequest(),value);assert.equal(r.status,502);
});
test("async executor callback rejects a mismatched ingress receipt",async()=>{
 const {value,calls}=env();value.KING_INGRESS={async fetch(){return new Response(JSON.stringify({status:"completed",event_id:"other-event",attempt_number:1}),{status:200});}};
 const r=await createPrivateRuntimeHandler()(callbackRequest(),value);assert.equal(r.status,502);assert.equal(calls.callbacks.length,0);
});
test("async executor callback accepts an idempotent terminal receipt",async()=>{
 const {value}=env();value.KING_INGRESS={async fetch(){return new Response(JSON.stringify({status:"duplicate_ignored",event_id:event.event_id,attempt_number:1}),{status:200});}};
 const r=await createPrivateRuntimeHandler()(callbackRequest(),value);assert.equal(r.status,200);
});
