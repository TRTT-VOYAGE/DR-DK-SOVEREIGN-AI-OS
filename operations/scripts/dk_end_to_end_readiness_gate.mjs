import {mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {createWorkerHandler} from "../../engine/agent-bridge/worker.mjs";
import {createPrivateRuntimeHandler} from "../../engine/agent-bridge/private-runtime-worker.mjs";
import {createAgentExecutorHandler} from "../../engine/agent-bridge/agent-executor-worker.mjs";

const REQUIRED_TABLES=Object.freeze(["tasks","events","execution_attempts","checkpoints","owner_approvals","audit_log"]);
const OUTPUT=resolve(process.env.DK_TRIGGER_RECEIPT_PATH||"artifacts/dk-trigger-006-end-to-end-readiness-receipt.json");
const FIXTURE_SECRETS=Object.freeze({
  KING_RUNTIME_INGRESS_SECRET:"1".repeat(64),
  KING_RUNTIME_CALLBACK_SECRET:"2".repeat(64),
  KING_AGENT_EXECUTOR_INGRESS_SECRET:"3".repeat(64)
});

function d1Fixture({missing=false}={}) {
  if(missing)return undefined;
  return {
    prepare(sql) {
      if(!sql.includes("sqlite_master"))throw new Error("unexpected metadata query");
      return {
        bind(...names) {
          return {
            async all() {
              return {results:REQUIRED_TABLES.filter(name=>names.includes(name)).map(name=>({name}))};
            }
          };
        }
      };
    },
    batch(){}
  };
}

function createStack({fault=null}={}) {
  const executor=createAgentExecutorHandler();
  const executorEnv={
    GITHUB_APP_ID:"6021380",
    GITHUB_APP_INSTALLATION_ID:"188165628",
    GITHUB_APP_PRIVATE_KEY:"-----BEGIN PRIVATE KEY-----fixture-only-----END PRIVATE KEY-----",
    KING_AGENT_EXECUTOR_INGRESS_SECRET:FIXTURE_SECRETS.KING_AGENT_EXECUTOR_INGRESS_SECRET
  };
  if(fault==="executor_credentials")executorEnv.GITHUB_APP_PRIVATE_KEY=undefined;
  const executorBinding={async fetch(request){return executor(request,executorEnv);}};

  const runtime=createPrivateRuntimeHandler();
  const runtimeEnv={
    ...FIXTURE_SECRETS,
    KING_INGRESS:{async fetch(){return new Response("{}",{status:200});}},
    KING_AGENT_EXECUTOR:executorBinding
  };
  if(fault==="ingress_binding")runtimeEnv.KING_INGRESS=undefined;
  if(fault==="runtime_callback_secret")runtimeEnv.KING_RUNTIME_CALLBACK_SECRET=undefined;

  const ingress=createWorkerHandler();
  const ingressEnv={
    TRTT_KING_DB:d1Fixture({missing:fault==="d1_binding"}),
    KING_RUNTIME:{async fetch(request){return runtime(request,runtimeEnv);}}
  };
  if(fault==="runtime_binding")ingressEnv.KING_RUNTIME=undefined;
  return {ingress,ingressEnv};
}

const CASES=[
  {name:"healthy_full_stack",fault:null,expected_http:200,expected_readiness:"ready",expected_components:{d1:"ready",private_runtime:"ready",agent_executor:"configured"}},
  {name:"missing_d1_binding",fault:"d1_binding",expected_http:503,expected_readiness:"not_ready",expected_components:{d1:"not_ready",private_runtime:"ready",agent_executor:"configured"}},
  {name:"missing_runtime_binding",fault:"runtime_binding",expected_http:503,expected_readiness:"not_ready",expected_components:{d1:"ready",private_runtime:"not_ready",agent_executor:"not_ready"}},
  {name:"missing_runtime_ingress_binding",fault:"ingress_binding",expected_http:503,expected_readiness:"not_ready",expected_components:{d1:"ready",private_runtime:"not_ready",agent_executor:"not_ready"}},
  {name:"missing_runtime_callback_secret",fault:"runtime_callback_secret",expected_http:503,expected_readiness:"not_ready",expected_components:{d1:"ready",private_runtime:"not_ready",agent_executor:"not_ready"}},
  {name:"missing_executor_credentials",fault:"executor_credentials",expected_http:503,expected_readiness:"not_ready",expected_components:{d1:"ready",private_runtime:"not_ready",agent_executor:"not_ready"}}
];

async function probe(handler,env,path) {
  try {
    const response=await handler(new Request("https://dk006.test"+path,{method:"GET",headers:{"cache-control":"no-store"}}),env);
    let body=null;
    try{body=await response.json();}catch{}
    return {http_status:response.status,body};
  } catch {
    return {http_status:0,body:null};
  }
}

export async function runEndToEndReadinessGate({clock=()=>new Date().toISOString()}={}) {
  const scenarios=[];
  for(const item of CASES) {
    const {ingress,ingressEnv}=createStack({fault:item.fault});
    const liveness=await probe(ingress,ingressEnv,"/healthz");
    const readiness=await probe(ingress,ingressEnv,"/readyz");
    const observedComponents=readiness.body?.components||{d1:"unknown",private_runtime:"unknown",agent_executor:"unknown"};
    const livenessPassed=liveness.http_status===200&&liveness.body?.status==="alive"&&liveness.body?.readiness==="not_checked";
    const readinessPassed=readiness.http_status===item.expected_http&&readiness.body?.status==="alive"&&
      readiness.body?.readiness===item.expected_readiness&&
      Object.entries(item.expected_components).every(([key,value])=>observedComponents[key]===value);
    scenarios.push({
      name:item.name,
      passed:livenessPassed&&readinessPassed,
      liveness:{http_status:liveness.http_status,status:liveness.body?.status||"unavailable",readiness:liveness.body?.readiness||"unavailable"},
      readiness:{http_status:readiness.http_status,status:readiness.body?.status||"unavailable",readiness:readiness.body?.readiness||"unavailable",components:observedComponents}
    });
  }
  const passed=scenarios.every(item=>item.passed);
  return {
    schema_version:"1.0",
    trigger_id:6,
    trigger_key:"end-to-end-readiness-gate",
    execution_mode:"deterministic_ci",
    execution_status:passed?"completed":"failed",
    readiness:passed?"contract_verified":"contract_failed",
    production_ingress_contacted:false,
    production_d1_contacted:false,
    production_runtime_contacted:false,
    production_executor_contacted:false,
    scenarios,
    limitations:[
      "This gate composes the actual ingress, private-runtime and Agent Executor health handlers in one in-process stack with isolated fixture bindings.",
      "The D1-compatible binding returns fixture schema metadata only; no task, customer or production rows are read.",
      "Fixture credentials are synthetic and are used only to exercise configuration checks; no GitHub App operation is invoked.",
      "This does not contact deployed Cloudflare Workers, production D1, production secrets or a production Agent Executor, and does not prove live service availability."
    ],
    completed_at:clock()
  };
}

async function main() {
  const receipt=await runEndToEndReadinessGate();
  await mkdir(dirname(OUTPUT),{recursive:true});
  await writeFile(OUTPUT,JSON.stringify(receipt,null,2)+"\n");
  if(process.env.GITHUB_STEP_SUMMARY) {
    const passed=receipt.scenarios.filter(item=>item.passed).length;
    const summary=[
      "## DR-DK Trigger 006 — End-to-End Readiness Gate","",
      "- Result: "+receipt.execution_status,
      "- Scenarios: "+passed+"/"+receipt.scenarios.length+" passed",
      "- Production ingress / D1 / runtime / executor contacted: no",
      "- Receipt: "+OUTPUT,""
    ].join("\n");
    await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:"a"});
  }
  process.stdout.write(JSON.stringify(receipt,null,2)+"\n");
  if(receipt.execution_status!=="completed")process.exitCode=1;
}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1]))main().catch(()=>{process.stderr.write("Trigger 006 failed closed.\n");process.exitCode=1;});
