import {mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {createPrivateRuntimeHandler} from "../../engine/agent-bridge/private-runtime-worker.mjs";
const OUTPUT=resolve(process.env.DK_TRIGGER_RECEIPT_PATH||"artifacts/dk-trigger-004-private-runtime-health-receipt.json");
const secrets={KING_RUNTIME_INGRESS_SECRET:"a".repeat(64),KING_RUNTIME_CALLBACK_SECRET:"b".repeat(64),KING_AGENT_EXECUTOR_INGRESS_SECRET:"c".repeat(64)};
function healthyExecutor(){return {async fetch(){return new Response(JSON.stringify({status:"alive",readiness:"configured"}),{status:200,headers:{"content-type":"application/json"}});}};}
function fixtures(){
 const healthy={...secrets,KING_INGRESS:{async fetch(){return new Response("{}",{status:200});}},KING_AGENT_EXECUTOR:healthyExecutor()};
 return [
  {name:"healthy_runtime",env:healthy,expected_readiness:"ready",expected_executor_configured:true},
  {name:"missing_ingress_binding",env:{...secrets,KING_AGENT_EXECUTOR:healthyExecutor()},expected_readiness:"not_ready",expected_executor_configured:true},
  {name:"missing_callback_secret",env:{...healthy,KING_RUNTIME_CALLBACK_SECRET:undefined},expected_readiness:"not_ready",expected_executor_configured:true},
  {name:"executor_unavailable",env:{...healthy,KING_AGENT_EXECUTOR:{async fetch(){return new Response("unavailable",{status:503});}}},expected_readiness:"not_ready",expected_executor_configured:false},
  {name:"executor_binding_throws",env:{...healthy,KING_AGENT_EXECUTOR:{async fetch(){throw new Error("private diagnostic");}}},expected_readiness:"not_ready",expected_executor_configured:false}
 ];
}
export async function runPrivateRuntimeHealthProbe({clock=()=>new Date().toISOString()}={}){
 const handler=createPrivateRuntimeHandler(),scenarios=[];
 for(const fixture of fixtures()){
  let observed=null,errorCode=null;
  try{
   const response=await handler(new Request("https://private-runtime.test/healthz",{method:"GET",headers:{"cache-control":"no-store"}}),fixture.env);
   let body;try{body=await response.json();}catch{body=null;}
   observed={http_status:response.status,status:body?.status,readiness:body?.readiness,executor_configured:body?.executor_configured};
  }catch{errorCode="handler_failed";}
  const passed=!errorCode&&observed?.http_status===200&&observed.status==="alive"&&observed.readiness===fixture.expected_readiness&&observed.executor_configured===fixture.expected_executor_configured;
  scenarios.push({name:fixture.name,passed,expected_readiness:fixture.expected_readiness,observed,error_code:errorCode});
 }
 const passed=scenarios.every(s=>s.passed);
 return {schema_version:"1.0",trigger_id:4,trigger_key:"private-runtime-health-probe",execution_mode:"deterministic_ci",
  execution_status:passed?"completed":"failed",readiness:passed?"contract_verified":"contract_failed",production_runtime_contacted:false,scenarios,
  limitations:["The existing private runtime health handler is exercised in-process with isolated fake service bindings.","This does not contact a deployed Cloudflare Worker, validate deployed secrets or establish production runtime availability."],
  completed_at:clock()};
}
async function main(){
 const receipt=await runPrivateRuntimeHealthProbe();await mkdir(dirname(OUTPUT),{recursive:true});await writeFile(OUTPUT,JSON.stringify(receipt,null,2)+"\n");
 if(process.env.GITHUB_STEP_SUMMARY){const summary=["## DR-DK Trigger 004 — Private Runtime Health Probe","",
  "- Result: "+receipt.execution_status,"- Scenarios: "+receipt.scenarios.filter(s=>s.passed).length+"/"+receipt.scenarios.length+" passed",
  "- Production runtime contacted: no","- Receipt: "+OUTPUT,""].join("\n");await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:"a"});}
 process.stdout.write(JSON.stringify(receipt,null,2)+"\n");if(!receipt.scenarios.every(s=>s.passed))process.exitCode=1;
}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1]))main().catch(()=>{process.stderr.write("Trigger 004 failed closed.\n");process.exitCode=1;});
