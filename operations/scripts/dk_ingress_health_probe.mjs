import {mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {createWorkerHandler} from "../../engine/agent-bridge/worker.mjs";

const REQUIRED_TABLES=["tasks","events","execution_attempts","checkpoints","owner_approvals","audit_log"];
const OUTPUT=resolve(process.env.DK_TRIGGER_RECEIPT_PATH||"artifacts/dk-trigger-002-ingress-health-receipt.json");

function defaultEnvironment(){
 return {
  TRTT_KING_DB:{
   prepare(){return {bind(...names){return {async all(){return {results:REQUIRED_TABLES.filter(name=>names.includes(name)).map(name=>({name}))};}};}};},
   batch(){}
  },
  KING_RUNTIME:{
   async fetch(){return new Response(JSON.stringify({status:"alive",readiness:"ready",executor_configured:true}),{status:200,headers:{"content-type":"application/json"}});}
  }
 };
}
async function requestProbe(handler,env,path){
 try{
  const response=await handler(new Request("https://ingress-probe.test"+path,{method:"GET",headers:{"cache-control":"no-store"}}),env);
  let body=null;
  try{body=await response.json();}catch{}
  return {endpoint:path,http_status:response.status,body};
 }catch{
  return {endpoint:path,http_status:0,body:null};
 }
}
export async function runIngressHealthProbe({handler=createWorkerHandler(),env=defaultEnvironment()}={}){
 const liveness=await requestProbe(handler,env,"/healthz");
 const readiness=await requestProbe(handler,env,"/readyz");
 const livenessPassed=liveness.http_status===200&&liveness.body?.status==="alive"&&liveness.body?.readiness==="not_checked";
 const readinessPassed=readiness.http_status===200&&readiness.body?.status==="alive"&&readiness.body?.readiness==="ready"&&
  readiness.body?.components?.d1==="ready"&&readiness.body?.components?.private_runtime==="ready"&&readiness.body?.components?.agent_executor==="configured";
 return {
  schema_version:"1.0",trigger_id:2,trigger_key:"ingress-health-probe",execution_mode:"deterministic_ci",
  execution_status:livenessPassed&&readinessPassed?"completed":"failed",deployment_probe_performed:false,
  probes:[
   {endpoint:liveness.endpoint,http_status:liveness.http_status,passed:livenessPassed,readiness:liveness.body?.readiness||"unavailable"},
   {endpoint:readiness.endpoint,http_status:readiness.http_status,passed:readinessPassed,readiness:readiness.body?.readiness||"unavailable",
    components:readiness.body?.components||{d1:"unknown",private_runtime:"unknown",agent_executor:"unknown"}}
  ],
  limitations:["This probe invokes the Worker handler in the GitHub runner with in-memory bindings.","It does not contact a deployed Cloudflare endpoint, inspect production bindings or D1 data, or prove production availability."],
  completed_at:new Date().toISOString()
 };
}
async function main(){
 const receipt=await runIngressHealthProbe();
 await mkdir(dirname(OUTPUT),{recursive:true});
 await writeFile(OUTPUT,JSON.stringify(receipt,null,2)+"\n");
 if(process.env.GITHUB_STEP_SUMMARY){
  const summary=["## DR-DK Trigger 002 — Ingress Health Probe","",
   "- Result: "+receipt.execution_status,
   "- Liveness: "+(receipt.probes[0].passed?"PASS":"FAIL"),
   "- Readiness: "+(receipt.probes[1].passed?"PASS":"FAIL"),
   "- Production endpoint contacted: no","- Receipt: "+OUTPUT,""].join("\n");
  await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:"a"});
 }
 process.stdout.write(JSON.stringify(receipt,null,2)+"\n");
 if(receipt.execution_status!=="completed")process.exitCode=1;
}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1]))main().catch(error=>{process.stderr.write("Trigger 002 failed closed: "+error.message+"\n");process.exitCode=1;});
