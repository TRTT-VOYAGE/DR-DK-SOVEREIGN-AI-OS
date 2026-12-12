import {mkdir,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const DEFAULT_INGRESS="https://trtt-king-trigger-bridge.engrtaher2017.workers.dev";
const TIMEOUT_MS=10000;

function safeOrigin(value){
 const url=new URL(value||DEFAULT_INGRESS);
 if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/")throw new Error("ingress URL must be an HTTPS origin without credentials, path, query or fragment");
 return url.origin;
}

export async function runLiveIngressProbe({ingressUrl=DEFAULT_INGRESS,fetchImpl=globalThis.fetch,clock=()=>new Date().toISOString(),timeoutMs=TIMEOUT_MS}={}){
 const origin=safeOrigin(ingressUrl);
 if(typeof fetchImpl!=="function")throw new Error("fetch implementation is required");
 const checks={healthz:{attempted:false,http_status:null,passed:false,body:null},readyz:{attempted:false,http_status:null,passed:false,body:null}};
 let networkProbeAttempted=false;
 for(const endpoint of ["healthz","readyz"]){
  checks[endpoint].attempted=true;
  networkProbeAttempted=true;
  let response;
  try{
   response=await fetchImpl(origin+"/"+endpoint,{method:"GET",headers:{"accept":"application/json","cache-control":"no-store"},signal:AbortSignal.timeout(timeoutMs)});
  }catch(error){
   checks[endpoint].error_code=error?.name==="TimeoutError"?"timeout":"network_error";
   break;
  }
  checks[endpoint].http_status=response.status;
  let body=null;
  try{body=await response.json();}catch{}
  checks[endpoint].body=body;
  checks[endpoint].passed=endpoint==="healthz"
   ? response.status===200&&body?.status==="alive"
   : response.status===200&&body?.status==="alive"&&body?.readiness==="ready";
  if(!checks[endpoint].passed)break;
 }
 const passed=checks.healthz.passed&&checks.readyz.passed;
 const diagnostic=checks.readyz.http_status===404?{
  code:"readyz_route_not_found",
  meaning:"The deployed HTTP handler did not expose GET /readyz at the requested origin.",
  likely_causes:["The deployed Worker version predates the /readyz route in the repository source.","The workers.dev hostname is attached to a different Worker script or deployment.","A routing or path rewrite sends /readyz to a different handler."],
  excluded_by_current_source_contract:["In the current ingress handler, missing D1 or KING_RUNTIME bindings produce HTTP 503 with readiness=not_ready, not HTTP 404."],
  next_action:"Compare the active deployed Worker script/version and hostname with agent-bridge/worker.mjs and wrangler.ingress.toml. Do not deploy until the owner explicitly authorizes it."
 }:null;
 return {
  schema_version:"1.0",
  probe:"DR-DK live ingress health and readiness",
  execution_mode:"live_http_read_only",
  repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
  ingress_origin:origin,
  timestamp_utc:clock(),
  network_probe_attempted:networkProbeAttempted,
  production_service_reachable:checks.healthz.passed,
  production_ready:passed,
  model_runtime_invoked:false,
  checks,
  status:passed?"PASS":"FAIL",
  diagnostic,
  limitations:["GET-only probe; no task is queued or mutated","A ready ingress does not prove a full task-to-model-to-PR lifecycle","No secret values or response headers are recorded"]
 };
}

async function main(){
 const result=await runLiveIngressProbe({ingressUrl:process.env.KING_TRIGGER_INGRESS_URL||DEFAULT_INGRESS});
 const output=resolve(process.env.DK_LIVE_PROBE_RECEIPT_PATH||"artifacts/dk-live-ingress-smoke-receipt.json");
 await mkdir(resolve(output,".."),{recursive:true});
 await writeFile(output,JSON.stringify(result,null,2)+"\n");
 if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,"## DR-DK live ingress smoke test\n\n- Status: "+result.status+"\n- Endpoint: "+result.ingress_origin+"\n- Production ready: "+result.production_ready+"\n- Model runtime invoked: no\n",{flag:"a"});
 process.stdout.write(JSON.stringify(result,null,2)+"\n");
 if(!result.production_ready)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(error=>{process.stderr.write("Live ingress probe failed: "+error.message+"\n");process.exitCode=1;});
