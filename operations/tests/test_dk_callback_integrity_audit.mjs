import test from "node:test";
import assert from "node:assert/strict";
import {createWorkerHandler} from "../../engine/agent-bridge/worker.mjs";
import {createPrivateRuntimeHandler} from "../../engine/agent-bridge/private-runtime-worker.mjs";
import {EVENT_TYPE} from "../../engine/agent-bridge/protocol.mjs";
import {createQueueRecord} from "../scripts/kings_trigger_queue.mjs";

const event={event_type:EVENT_TYPE,event_id:"evt-dk008-callback-001",task_id:"TRTT-20261203-DK008",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",issue_number:321,action:"START"};
const task={...createQueueRecord({taskId:event.task_id,title:"DK-008 callback audit fixture",ownerBrief:"Isolated callback contract audit.",macroStage:1,triggerId:8},{now:new Date("2026-12-03T00:00:00.000Z")}),issue_number:event.issue_number};
const runtimeSecret="a".repeat(64),executorSecret="b".repeat(64),ingressSecret="c".repeat(64);

function workerHarness({attempt={task_id:event.task_id,attempt_number:1,status:"claimed"},active=attempt,secret=runtimeSecret}={}){
 const calls={complete:[],fail:[]};
 const store={
  async getAttempt(_id,n){return attempt && n===attempt.attempt_number?attempt:null;},
  async getActiveAttempt(){return active;},
  async complete(_id,details){calls.complete.push(details);return "completed";},
  async fail(_id,reason,n){calls.fail.push({reason,attemptNumber:n});return "failed";}
 };
 const handler=createWorkerHandler({eventStoreFactory:()=>store});
 const env={KING_RUNTIME_CALLBACK_SECRET:secret,TRTT_KING_DB:{prepare(){return {};},batch(){return [];}}};
 return {handler,env,calls};
}
function callback(outcome="complete",body={task_id:event.task_id,attempt_number:1,result_status:"finished"},options={}){
 return new Request("https://ingress.test/v1/runtime/events/"+event.event_id+"/"+outcome,{
  method:"POST",
  headers:{"content-type":"application/json","authorization":options.authorization??("Bearer "+runtimeSecret)},
  body:options.rawBody??JSON.stringify(body)
 });
}

test("DK-008: valid completion callback closes the exact active attempt",async()=>{
 const h=workerHarness();const r=await h.handler(callback(),h.env);
 assert.equal(r.status,200);assert.equal((await r.json()).status,"completed");
 assert.equal(h.calls.complete.length,1);assert.equal(h.calls.fail.length,0);
});
test("DK-008: invalid or missing callback bearer is rejected before store mutation",async()=>{
 for(const authorization of ["","Bearer "+"d".repeat(64),"Basic "+"a".repeat(64)]){
  const h=workerHarness();const r=await h.handler(callback("complete",undefined,{authorization}),h.env);
  assert.equal(r.status,401);assert.equal(h.calls.complete.length,0);assert.equal(h.calls.fail.length,0);
 }
});
test("DK-008: missing or malformed configured secret fails closed",async()=>{
 const missing=workerHarness();delete missing.env.KING_RUNTIME_CALLBACK_SECRET;
 const missingResponse=await missing.handler(callback(),missing.env);
 assert.equal(missingResponse.status,503);assert.equal(missing.calls.complete.length,0);
 for(const secret of ["short","z".repeat(64)]){
  const h=workerHarness({secret});const r=await h.handler(callback(),h.env);
  assert.equal(r.status,503);assert.equal(h.calls.complete.length,0);
 }
});
test("DK-008: unknown event attempt returns not found",async()=>{
 const h=workerHarness({attempt:null});const r=await h.handler(callback(),h.env);
 assert.equal(r.status,404);assert.equal(h.calls.complete.length,0);
});
test("DK-008: callback task identity must match the stored attempt",async()=>{
 const h=workerHarness();const r=await h.handler(callback("complete",{task_id:"TRTT-20261203-OTHER",attempt_number:1,result_status:"finished"}),h.env);
 assert.equal(r.status,403);assert.equal(h.calls.complete.length,0);
});
test("DK-008: callback cannot close a superseded attempt",async()=>{
 const h=workerHarness({attempt:{task_id:event.task_id,attempt_number:1,status:"claimed"},active:{task_id:event.task_id,attempt_number:2,status:"claimed"}});
 const r=await h.handler(callback(),h.env);assert.equal(r.status,409);assert.equal(h.calls.complete.length,0);
});
test("DK-008: callback rejects unexpected fields and unsafe result codes",async()=>{
 const h=workerHarness();
 const extra=await h.handler(callback("complete",{task_id:event.task_id,attempt_number:1,result_status:"finished",extra:"no"}),h.env);
 assert.equal(extra.status,422);
 const unsafe=await h.handler(callback("complete",{task_id:event.task_id,attempt_number:1,result_status:"contains spaces"}),h.env);
 assert.equal(unsafe.status,422);assert.equal(h.calls.complete.length,0);
});
test("DK-008: duplicate terminal completion is acknowledged without a second write",async()=>{
 const h=workerHarness({attempt:{task_id:event.task_id,attempt_number:1,status:"completed"}});
 const r=await h.handler(callback(),h.env);assert.equal(r.status,200);
 assert.equal((await r.json()).status,"duplicate_ignored");assert.equal(h.calls.complete.length,0);
});
test("DK-008: duplicate terminal failure is acknowledged without a second write",async()=>{
 const h=workerHarness({attempt:{task_id:event.task_id,attempt_number:1,status:"failed"}});
 const r=await h.handler(callback("fail",{task_id:event.task_id,attempt_number:1,error_code:"runtime_failed"}),h.env);
 assert.equal(r.status,200);assert.equal((await r.json()).status,"duplicate_ignored");assert.equal(h.calls.fail.length,0);
});
test("DK-008: conflicting terminal outcome is rejected",async()=>{
 const h=workerHarness({attempt:{task_id:event.task_id,attempt_number:1,status:"completed"}});
 const r=await h.handler(callback("fail",{task_id:event.task_id,attempt_number:1,error_code:"runtime_failed"}),h.env);
 assert.equal(r.status,409);assert.equal(h.calls.fail.length,0);
});
test("DK-008: invalid event route and malformed payload do not mutate state",async()=>{
 const h=workerHarness();
 const badPath=new Request("https://ingress.test/v1/runtime/events/bad/complete",{method:"POST"});
 assert.equal((await h.handler(badPath,h.env)).status,404);
 const malformed=await h.handler(callback("complete",undefined,{rawBody:"{"}),h.env);
 assert.equal(malformed.status,400);assert.equal(h.calls.complete.length,0);
});
test("DK-008: private runtime executor callback authenticates and forwards exact terminal payload",async()=>{
 const calls=[];const env={KING_AGENT_EXECUTOR_CALLBACK_SECRET:executorSecret,KING_RUNTIME_CALLBACK_SECRET:runtimeSecret,KING_INGRESS:{async fetch(req){const body=await req.json();const url=new URL(req.url);const eventId=url.pathname.split("/").at(-2);calls.push({url:req.url,body});return new Response(JSON.stringify({status:"completed",event_id:eventId,attempt_number:body.attempt_number}),{status:200});}}};
 const req=new Request("https://runtime.test/v1/executor/events/"+event.event_id+"/complete",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+executorSecret},body:JSON.stringify({task_id:event.task_id,attempt_number:1,result_status:"finished"})});
 const r=await createPrivateRuntimeHandler()(req,env);assert.equal(r.status,200);assert.equal(calls.length,1);
 assert.equal(calls[0].body.task_id,event.task_id);assert.equal(calls[0].body.attempt_number,1);
});
test("DK-008: private runtime rejects wrong executor callback secret",async()=>{
 const env={KING_AGENT_EXECUTOR_CALLBACK_SECRET:executorSecret,KING_INGRESS:{async fetch(){throw new Error("must not forward");}}};
 const req=new Request("https://runtime.test/v1/executor/events/"+event.event_id+"/complete",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+"d".repeat(64)},body:JSON.stringify({task_id:event.task_id,attempt_number:1,result_status:"finished"})});
 const r=await createPrivateRuntimeHandler()(req,env);assert.equal(r.status,401);
});
test("DK-008: private runtime rejects invalid executor callback identity and payload",async()=>{
 const env={KING_AGENT_EXECUTOR_CALLBACK_SECRET:executorSecret,KING_INGRESS:{async fetch(){throw new Error("must not forward");}}};
 const make=(path,body)=>new Request("https://runtime.test"+path,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+executorSecret},body:JSON.stringify(body)});
 const badId=await createPrivateRuntimeHandler()(make("/v1/executor/events/bad/complete",{task_id:event.task_id,attempt_number:1,result_status:"finished"}),env);
 assert.equal(badId.status,404);
 const badPayload=await createPrivateRuntimeHandler()(make("/v1/executor/events/"+event.event_id+"/complete",{task_id:event.task_id,attempt_number:0,result_status:"finished"}),env);
 assert.equal(badPayload.status,422);
});
