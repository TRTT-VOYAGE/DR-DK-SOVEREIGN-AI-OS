import {createTaskRecord,addCheckpoint,createNextStepPrompt,createWorkflowDetails} from "./trigger-state.mjs";
const $=id=>document.getElementById(id);
let currentTask=null,nextPrompt="";
function setStatus(message){$("status").textContent=message;}
function render(){
 $("task-id").textContent=currentTask?.task_id||"—";
 $("task-status").textContent=currentTask?.status||"No task";
 $("checkpoint-count").textContent=String(currentTask?.completed_steps.length||0);
 $("output").textContent=currentTask?JSON.stringify(currentTask,null,2)+(nextPrompt?"\\n\\n--- NEXT STEP ---\\n"+nextPrompt:""):"No task record yet.";
 $("save-checkpoint").disabled=!currentTask;
 $("next-trigger").disabled=!currentTask||currentTask.completed_steps.length===0;
 $("copy-brief").disabled=!currentTask;
 $("copy-next").disabled=!nextPrompt;
}
function newTaskId(){
 const day=new Date().toISOString().slice(0,10).replaceAll("-","");
 const raw=typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
 const suffix=raw.replaceAll("-","").slice(0,12).toUpperCase();
 return "TRTT-"+day+"-KING-"+suffix;
}
async function copyText(value,success){
 try{await navigator.clipboard.writeText(value);setStatus(success);}
 catch{setStatus("Clipboard access unavailable. Select the output and copy it manually.");}
}
$("prepare").addEventListener("click",()=>{
 try{
  currentTask=createTaskRecord({title:$("title").value,ownerBrief:$("brief").value,macroStage:$("stage").value,triggerId:$("trigger").value},{taskId:newTaskId()});
  nextPrompt="";$("checkpoint").value="";$("next-step").value="";
  setStatus("One task draft prepared. It is local to this tab and has not been submitted to GitHub.");render();
 }catch(error){setStatus(error.message);}
});
$("save-checkpoint").addEventListener("click",()=>{
 try{currentTask=addCheckpoint(currentTask,$("checkpoint").value,$("next-step").value);nextPrompt="";
  setStatus("Checkpoint added to the in-memory task draft. It is not yet a GitHub record.");render();
 }catch(error){setStatus(error.message);}
});
$("next-trigger").addEventListener("click",()=>{
 try{nextPrompt=createNextStepPrompt(currentTask);$("output").textContent=JSON.stringify(currentTask,null,2)+"\n\n--- NEXT STEP ---\n"+nextPrompt;
  setStatus("NEXT STEP prompt created and linked to "+currentTask.task_id+".");render();
 }catch(error){setStatus(error.message);}
});
$("copy-brief").addEventListener("click",()=>{if(currentTask)copyText(createWorkflowDetails(currentTask),"GitHub task details copied. Open the Actions workflow and submit BUILD_ONE_TRTT_TASK.");});
$("copy-next").addEventListener("click",()=>{if(nextPrompt)copyText(nextPrompt,"NEXT STEP prompt copied for the current task.");});
$("reset").addEventListener("click",()=>{
 currentTask=null;nextPrompt="";
 ["title","brief","checkpoint","next-step"].forEach(id=>{$(id).value="";});
 $("stage").value="1";$("trigger").value="10";
 setStatus("Draft cleared from this tab. No GitHub records were changed.");render();
});
render();
