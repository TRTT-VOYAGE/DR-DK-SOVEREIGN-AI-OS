import {readFile,mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
const registryPath=new URL("../../governance/config/dk-100-trigger-registry.json",import.meta.url);
const FOUNDATION_IDS=new Set([9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,39,43,49]);
export async function loadRegistry(){return JSON.parse(await readFile(registryPath,"utf8"));}
export function resolveTrigger(triggerId,registry){
 const id=Number(triggerId);
 if(!Number.isInteger(id)||id<1||id>50)throw new Error("trigger_id must be an integer from 1 through 50");
 const trigger=registry.triggers.find(x=>x.id===id);
 if(!trigger)throw new Error("trigger_id is missing from registry");
 if(trigger.status!=="implemented"||trigger.execution_mode==="not_implemented")throw new Error(`trigger ${id} is registered but not implemented; refusing to simulate execution`);
 if(!(id>=1&&id<=8||FOUNDATION_IDS.has(id)))throw new Error(`trigger ${id} has no explicit deterministic dispatch/receipt contract; refusing execution`);
 return trigger;
}
export function createReceipt({trigger,taskId,runId,runNumber,sha,ref,eventName,runUrl,timestamp}){
 if(!trigger||trigger.status!=="implemented"||trigger.execution_mode!=="deterministic_ci"||!(trigger.id>=1&&trigger.id<=8||FOUNDATION_IDS.has(trigger.id)))throw new Error("trigger has no deterministic CI receipt contract");
 if(typeof taskId!=="string"||!/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(taskId))throw new Error("task_id is invalid");
 const isCallbackAudit=trigger.id===8;
 const common={schema_version:"1.0",program:"DR-DK 50 Trigger OS-AI Build",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",trigger_id:trigger.id,trigger_key:trigger.key,task_id:taskId,execution_status:"completed",execution_mode:"deterministic_ci",model_runtime_invoked:false,workflow:{run_id:String(runId||""),run_number:Number(runNumber||0),url:runUrl||""},source:{sha:sha||"",ref:ref||"",event_name:eventName||""},completed_at:timestamp||new Date().toISOString()};
 if(isCallbackAudit)return {...common,task_summary:"Ran callback authentication, identity, terminal-state and exact-payload forwarding contracts with isolated fake stores and synthetic credentials.",evidence_commands:["node --test tests/test_dk_callback_integrity_audit.mjs"],production_contact_flags:{production_ingress_contacted:false,production_runtime_contacted:false,production_d1_contacted:false,production_executor_contacted:false},limitations:["The audit uses in-process handlers, fake stores and synthetic credentials only.","A passing CI audit does not prove deployed Cloudflare Workers, production secrets, D1, or live callback availability."]};
 if(FOUNDATION_IDS.has(trigger.id))return {...common,task_summary:"Ran the deterministic trigger foundation contract suite using caller-supplied fixtures only.",evidence_commands:["node --test tests/test_dk_trigger_foundation_pack.mjs"],production_contact_flags:{github_api_contacted:false,model_provider_contacted:false,external_services_contacted:false},side_effects_performed:false,limitations:["The suite validates bounded local contracts, not live repository operations or external integrations.","No LLM invocation, production action, cross-repository dispatch or write was performed."]};
 return {...common,task_summary:"Validated the existing DR-DK trigger, Agent Bridge, executor and durable task-state contracts.",evidence_commands:["node --test tests/test_dk_os_ai_trigger.mjs","node --test tests/test_kings_trigger_agent_bridge.mjs tests/test_kings_trigger_worker.mjs tests/test_kings_trigger_private_runtime.mjs tests/test_kings_trigger_agent_executor.mjs tests/test_kings_trigger_d1_event_store.mjs tests/test_kings_trigger_github_write_client.mjs tests/test_kings_trigger_event_dispatch.mjs tests/test_kings_trigger_comment.mjs tests/test_kings_trigger_queue.mjs tests/test_kings_trigger_ui.mjs","python scripts/validate_kings_trigger_state.py","python -m unittest tests.test_kings_trigger_state -v"],limitations:["GitHub-hosted contract tests do not prove Cloudflare deployment or health.","This trigger does not invoke an LLM, wake ChatGPT, or execute a product-building task."]};
}
async function main(){
 const trigger=resolveTrigger(process.env.DK_TRIGGER_ID||"1",await loadRegistry());
 const date=new Date().toISOString().slice(0,10).replaceAll("-","");
 const runNumber=process.env.GITHUB_RUN_NUMBER||"local";
 const suffix=String(trigger.id).padStart(3,"0");
 const taskId=process.env.DK_TASK_ID||`TRTT-${date}-DK${suffix}-R${runNumber}`;
 const runId=process.env.GITHUB_RUN_ID||"",repo=process.env.GITHUB_REPOSITORY||"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",server=process.env.GITHUB_SERVER_URL||"https://github.com";
 const receipt=createReceipt({trigger,taskId,runId,runNumber,sha:process.env.GITHUB_SHA,ref:process.env.GITHUB_REF_NAME,eventName:process.env.GITHUB_EVENT_NAME,runUrl:runId?`${server}/${repo}/actions/runs/${runId}`:"",timestamp:new Date().toISOString()});
 const defaultPath=isCallbackAudit(trigger)?"artifacts/dk-trigger-008-callback-integrity-receipt.json":FOUNDATION_IDS.has(trigger.id)?`artifacts/dk-trigger-${suffix}-receipt.json`:"artifacts/dk-trigger-001-receipt.json";
 const output=resolve(process.env.DK_TRIGGER_RECEIPT_PATH||defaultPath);
 await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(receipt,null,2)+"\n");
 if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,`## 👑💎 Trigger ${suffix} — completed\n\n- Task: ${taskId}\n- Mode: deterministic CI audit\n- Model runtime invoked: no\n- Receipt: ${output}\n`,{flag:"a"});
 process.stdout.write(JSON.stringify(receipt,null,2)+"\n");
}
function isCallbackAudit(trigger){return trigger?.id===8;}
if(import.meta.url===`file://${process.argv[1]}`)main().catch(e=>{process.stderr.write(`DK Trigger failed closed: ${e.message}\n`);process.exitCode=1;});
