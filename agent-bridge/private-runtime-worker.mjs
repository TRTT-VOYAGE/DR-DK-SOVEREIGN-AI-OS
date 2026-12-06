import {EVENT_TYPE, REPOSITORY, validateEvent, validateQueuedTask} from "./protocol.mjs";

const EVENT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;
const TASK_ID = /^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/;
const SAFE_CODE = /^[A-Za-z0-9_.:-]{1,160}$/;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_CALLBACK_BODY_BYTES = 16 * 1024;

function response(status, payload) {
  return new Response(JSON.stringify(payload), {status, headers:{
    "content-type":"application/json; charset=utf-8",
    "cache-control":"no-store",
    "x-content-type-options":"nosniff"
  }});
}
function equalSecret(a,b) {
  if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length) return false;
  let diff=0; for(let i=0;i<a.length;i++) diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
function bearer(request) {
  const match=(request.headers.get("authorization")||"").match(/^Bearer ([a-fA-F0-9]{64,})$/);
  return match?match[1].toLowerCase():null;
}
async function bodyJson(request,maxBytes=MAX_BODY_BYTES) {
  if(!(request.headers.get("content-type")||"").toLowerCase().startsWith("application/json")) return {error:response(415,{error:"application/json is required"})};
  const declaredLength=Number(request.headers.get("content-length")||0);
  if(declaredLength>maxBytes) return {error:response(413,{error:"request body too large"})};
  const bytes=await request.arrayBuffer();
  if(bytes.byteLength>maxBytes) return {error:response(413,{error:"request body too large"})};
  try { return {value:JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}; }
  catch { return {error:response(400,{error:"invalid JSON"})}; }
}
function exactKeys(value,keys) {
  return value&&typeof value==="object"&&!Array.isArray(value)&&
    Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
}
function runtimePayload(value) {
  if(!exactKeys(value,["event","task","attempt"])) return false;
  if(!exactKeys(value.attempt,["attempt_number"])||
     !Number.isSafeInteger(value.attempt.attempt_number)||value.attempt.attempt_number<1) return false;
  if(value.event?.repository!==REPOSITORY||typeof value.event.event_id!=="string"||!EVENT_ID.test(value.event.event_id)) return false;
  if(value.event?.task_id!==value.task?.task_id||typeof value.task?.task_id!=="string"||!TASK_ID.test(value.task.task_id)) return false;
  return validateEvent(value.event).length===0&&validateQueuedTask(value.task,value.event).length===0;
}
async function notifyIngress(env,event,outcome,details) {
  if(!env.KING_INGRESS||typeof env.KING_INGRESS.fetch!=="function") throw new Error("ingress service binding is not configured");
  const secret=env.KING_RUNTIME_CALLBACK_SECRET;
  if(typeof secret!=="string"||! /^[a-fA-F0-9]{64,}$/.test(secret)) throw new Error("runtime callback secret is not configured");
  const url="https://king-ingress.internal/v1/runtime/events/"+encodeURIComponent(event.event_id)+"/"+outcome;
  const result=await env.KING_INGRESS.fetch(new Request(url,{method:"POST",headers:{
    "content-type":"application/json","authorization":"Bearer "+secret
  },body:JSON.stringify(details)}));
  if(!result||!result.ok) throw new Error("ingress terminal callback failed");
  let receipt;
  try { receipt=await result.json(); } catch { throw new Error("ingress terminal callback receipt is invalid"); }
  const expectedStatus=outcome==="complete"?"completed":"failed";
  if(!receipt||typeof receipt!=="object"||Array.isArray(receipt)||
     !["completed","failed","duplicate_ignored"].includes(receipt.status)||
     (receipt.status!=="duplicate_ignored"&&receipt.status!==expectedStatus)||
     receipt.event_id!==event.event_id||
     receipt.attempt_number!==details.attempt_number) {
    throw new Error("ingress terminal callback receipt does not match the request");
  }
  return receipt;
}
async function execute(request,env) {
  const secret=env.KING_RUNTIME_INGRESS_SECRET;
  const supplied=bearer(request);
  if(typeof secret!=="string"||! /^[a-fA-F0-9]{64,}$/.test(secret)) return response(503,{error:"runtime ingress authentication is not configured"});
  if(!supplied||!equalSecret(supplied,secret.toLowerCase())) return response(401,{error:"runtime ingress authentication failed"});
  const parsed=await bodyJson(request); if(parsed.error) return parsed.error;
  const payload=parsed.value;
  if(!runtimePayload(payload)) return response(422,{error:"runtime execution envelope or task policy is invalid"});
  if(!env.KING_AGENT_EXECUTOR||typeof env.KING_AGENT_EXECUTOR.fetch!=="function") {
    return response(503,{error:"agent executor service binding is not configured"});
  }
  const executorSecret=env.KING_AGENT_EXECUTOR_INGRESS_SECRET;
  if(typeof executorSecret!=="string"||! /^[a-fA-F0-9]{64,}$/.test(executorSecret)) {
    return response(503,{error:"agent executor authentication is not configured"});
  }
  let executorResponse;
  try {
    executorResponse=await env.KING_AGENT_EXECUTOR.fetch(new Request("https://king-agent-executor.internal/v1/execute",{
      method:"POST",headers:{"content-type":"application/json","cache-control":"no-store",
        "authorization":"Bearer "+executorSecret},
      body:JSON.stringify(payload)
    }));
  } catch { return response(502,{error:"agent executor handoff failed"}); }
  if(executorResponse.status===202) {
    return response(202,{status:"accepted",execution_status:"pending",event_id:payload.event.event_id,attempt_number:payload.attempt.attempt_number});
  }
  if(executorResponse.status!==200) return response(502,{error:"agent executor did not return a terminal result or 202 Accepted"});
  let result;
  try { result=await executorResponse.json(); } catch { return response(502,{error:"agent executor returned invalid JSON"}); }
  if(result?.status==="completed"&&typeof result.result_status==="string"&&SAFE_CODE.test(result.result_status)) {
    try {
      await notifyIngress(env,payload.event,"complete",{task_id:payload.task.task_id,attempt_number:payload.attempt.attempt_number,result_status:result.result_status});
      return response(202,{status:"accepted",execution_status:"completed",event_id:payload.event.event_id,attempt_number:payload.attempt.attempt_number});
    } catch { return response(502,{error:"terminal completion callback failed"}); }
  }
  if(result?.status==="failed"&&typeof result.error_code==="string"&&SAFE_CODE.test(result.error_code)) {
    try {
      await notifyIngress(env,payload.event,"fail",{task_id:payload.task.task_id,attempt_number:payload.attempt.attempt_number,error_code:result.error_code});
      return response(202,{status:"accepted",execution_status:"failed",event_id:payload.event.event_id,attempt_number:payload.attempt.attempt_number});
    } catch { return response(502,{error:"terminal failure callback failed"}); }
  }
  return response(502,{error:"agent executor terminal result contract is invalid"});
}
async function asyncCallback(request,env,eventId,outcome) {
  const secret=env.KING_AGENT_EXECUTOR_CALLBACK_SECRET;
  const supplied=bearer(request);
  if(typeof secret!=="string"||! /^[a-fA-F0-9]{64,}$/.test(secret)) return response(503,{error:"executor callback authentication is not configured"});
  if(!supplied||!equalSecret(supplied,secret.toLowerCase())) return response(401,{error:"executor callback authentication failed"});
  const parsed=await bodyJson(request,MAX_CALLBACK_BODY_BYTES); if(parsed.error) return parsed.error;
  const payload=parsed.value;
  const keys=outcome==="complete"?["task_id","attempt_number","result_status"]:["task_id","attempt_number","error_code"];
  if(!exactKeys(payload,keys)||typeof payload.task_id!=="string"||!TASK_ID.test(payload.task_id)||
     !Number.isSafeInteger(payload.attempt_number)||payload.attempt_number<1) return response(422,{error:"executor callback payload is invalid"});
  const code=outcome==="complete"?payload.result_status:payload.error_code;
  if(typeof code!=="string"||!SAFE_CODE.test(code)) return response(422,{error:"executor callback result code is invalid"});
  try {
    await notifyIngress(env,{event_id:eventId},outcome,payload);
    return response(200,{status:outcome==="complete"?"completed":"failed",event_id:eventId,attempt_number:payload.attempt_number});
  } catch { return response(502,{error:"ingress terminal callback failed"}); }
}
export function createPrivateRuntimeHandler() {
  return async function handle(request,env={}) {
    const url=new URL(request.url);
    if(request.method==="GET"&&url.pathname==="/healthz") {
      let executorConfigured=false;
      try {
        if(env.KING_AGENT_EXECUTOR&&typeof env.KING_AGENT_EXECUTOR.fetch==="function") {
          const executorResponse=await env.KING_AGENT_EXECUTOR.fetch(new Request(
            "https://king-agent-executor.internal/healthz",
            {method:"GET",headers:{"cache-control":"no-store"}}
          ));
          let executorHealth=null;
          if(executorResponse?.ok) {
            try { executorHealth=await executorResponse.json(); } catch {}
          }
          executorConfigured=executorHealth?.status==="alive"&&executorHealth?.readiness==="configured";
        }
      } catch {
        executorConfigured=false;
      }
      const ingressConfigured=Boolean(env.KING_INGRESS&&typeof env.KING_INGRESS.fetch==="function");
      const secretsConfigured=
        typeof env.KING_RUNTIME_INGRESS_SECRET==="string"&&/^[a-fA-F0-9]{64,}$/.test(env.KING_RUNTIME_INGRESS_SECRET)&&
        typeof env.KING_RUNTIME_CALLBACK_SECRET==="string"&&/^[a-fA-F0-9]{64,}$/.test(env.KING_RUNTIME_CALLBACK_SECRET)&&
        typeof env.KING_AGENT_EXECUTOR_INGRESS_SECRET==="string"&&/^[a-fA-F0-9]{64,}$/.test(env.KING_AGENT_EXECUTOR_INGRESS_SECRET);
      const ready=ingressConfigured&&secretsConfigured&&executorConfigured;
      return response(200,{status:"alive",readiness:ready?"ready":"not_ready",executor_configured:executorConfigured});
    }
    if(request.method==="POST"&&url.pathname==="/v1/execute") return execute(request,env);
    const match=url.pathname.match(/^\/v1\/executor\/events\/([A-Za-z0-9._:-]{8,128})\/(complete|fail)$/);
    if(request.method==="POST"&&match&&EVENT_ID.test(match[1])) return asyncCallback(request,env,match[1],match[2]);
    return response(404,{error:"not found"});
  };
}
const fetchHandler=createPrivateRuntimeHandler();
export default {fetch:fetchHandler};
