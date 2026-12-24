import {mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {createAgentExecutorHandler} from "../../engine/agent-bridge/agent-executor-worker.mjs";
const OUTPUT=resolve(process.env.DK_TRIGGER_RECEIPT_PATH||"artifacts/dk-trigger-005-agent-executor-health-receipt.json");
const valid={GITHUB_APP_ID:"6021380",GITHUB_APP_INSTALLATION_ID:"188165628",GITHUB_APP_PRIVATE_KEY:"-----BEGIN PRIVATE KEY-----fixture-----END PRIVATE KEY-----",KING_AGENT_EXECUTOR_INGRESS_SECRET:"a".repeat(64)};
const scenarios=[
{name:"healthy_configuration",env:valid,expected:"configured"},
{name:"missing_app_id",env:{...valid,GITHUB_APP_ID:undefined},expected:"not_configured"},
{name:"malformed_app_id",env:{...valid,GITHUB_APP_ID:"app-id"},expected:"not_configured"},
{name:"missing_installation_id",env:{...valid,GITHUB_APP_INSTALLATION_ID:undefined},expected:"not_configured"},
{name:"malformed_installation_id",env:{...valid,GITHUB_APP_INSTALLATION_ID:"installation"},expected:"not_configured"},
{name:"missing_private_key",env:{...valid,GITHUB_APP_PRIVATE_KEY:undefined},expected:"not_configured"},
{name:"malformed_private_key",env:{...valid,GITHUB_APP_PRIVATE_KEY:"fixture-key"},expected:"not_configured"},
{name:"missing_ingress_secret",env:{...valid,KING_AGENT_EXECUTOR_INGRESS_SECRET:undefined},expected:"not_configured"},
{name:"malformed_ingress_secret",env:{...valid,KING_AGENT_EXECUTOR_INGRESS_SECRET:"short"},expected:"not_configured"}];
export async function runAgentExecutorHealthProbe({clock=()=>new Date().toISOString()}={}){
const handler=createAgentExecutorHandler(),results=[];
for(const item of scenarios){let observed=null,errorCode=null;try{const response=await handler(new Request("https://executor.test/healthz",{method:"GET"}),item.env);let body;try{body=await response.json()}catch{body=null}observed={http_status:response.status,status:body?.status,readiness:body?.readiness,body_keys:body&&typeof body==="object"?Object.keys(body).sort():[]};}catch{errorCode="handler_failed"}const passed=!errorCode&&observed?.http_status===200&&observed.status==="alive"&&observed.readiness===item.expected;results.push({name:item.name,passed,expected_readiness:item.expected,observed,error_code:errorCode});}
const passed=results.every(x=>x.passed);return {schema_version:"1.0",trigger_id:5,trigger_key:"agent-executor-health-probe",execution_mode:"deterministic_ci",execution_status:passed?"completed":"failed",readiness:passed?"contract_verified":"contract_failed",production_executor_contacted:false,scenarios:results,limitations:["The existing Agent Executor /healthz handler is exercised in-process with isolated fixture configuration.","This does not contact a deployed Worker, validate real GitHub App credentials or establish production executor availability."],completed_at:clock()};}
async function main(){const receipt=await runAgentExecutorHealthProbe();await mkdir(dirname(OUTPUT),{recursive:true});await writeFile(OUTPUT,JSON.stringify(receipt,null,2)+"\n");if(process.env.GITHUB_STEP_SUMMARY){const summary=["## DR-DK Trigger 005 — Agent Executor Health Probe","","- Result: "+receipt.execution_status,"- Scenarios: "+receipt.scenarios.filter(x=>x.passed).length+"/"+receipt.scenarios.length+" passed","- Production executor contacted: no","- Receipt: "+OUTPUT,""].join("\n");await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:"a"});}process.stdout.write(JSON.stringify(receipt,null,2)+"\n");if(receipt.execution_status!=="completed")process.exitCode=1;}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1]))main().catch(()=>{process.stderr.write("Trigger 005 failed closed.\n");process.exitCode=1;});
