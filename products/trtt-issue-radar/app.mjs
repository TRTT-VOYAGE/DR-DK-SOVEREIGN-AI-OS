import {normalizeExport,summarize,filterRecords} from "./issue-radar.mjs";
const $=id=>document.getElementById(id);
let records=[];
function setStatus(message,error=false){$("status").textContent=message;$("status").setAttribute("aria-invalid",String(error));}
function render(){
  const stats=summarize(records);
  $("total").textContent=stats.total;$("openIssues").textContent=stats.openIssues;$("openPrs").textContent=stats.openPrs;$("closed").textContent=stats.closed;
  $("untriaged").textContent=stats.untriaged;
  const visible=filterRecords(records,{query:$("search").value,kind:$("kind").value,state:$("state").value,priority:$("priority").value});
  $("rows").replaceChildren();$("empty").hidden=visible.length>0;
  $("empty").textContent=records.length?"No records match these filters.":"Load an export to see records.";
  for(const record of visible){
    const tr=document.createElement("tr"),title=document.createElement("td");
    const label=(record.number===null?"—":"#"+record.number)+" "+record.title;
    if(record.url){const a=document.createElement("a");a.href=record.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label;title.append(a);}else title.textContent=label;
    const type=document.createElement("td");type.textContent=record.type==="pr"?"Pull request":"Issue";
    const priority=document.createElement("td"),priorityBadge=document.createElement("span");priorityBadge.className="pill priority-"+record.triage.priority.toLowerCase();priorityBadge.textContent=record.triage.priority;priority.append(priorityBadge);
    const category=document.createElement("td");category.textContent=record.triage.category;
    const state=document.createElement("td"),badge=document.createElement("span");badge.className="pill "+record.state;badge.textContent=record.state;state.append(badge);
    const labels=document.createElement("td"),wrap=document.createElement("div");wrap.className="labels";
    for(const name of record.labels){const item=document.createElement("span");item.textContent=name;wrap.append(item);}labels.append(wrap);
    const updated=document.createElement("td");updated.textContent=record.updatedAt?new Date(record.updatedAt).toLocaleDateString():"—";
    tr.append(title,type,priority,category,state,labels,updated);$("rows").append(tr);
  }
  $("count").textContent="Showing "+visible.length+" of "+records.length+" records. Priority suggestions are heuristic; maintainer review is required.";
}
$("file").addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
    if(file.size>5*1024*1024)throw new Error("File is larger than the 5 MB safety limit.");
    records=normalizeExport(JSON.parse(await file.text()));
    for(const id of ["search","kind","state","priority"])$(id).disabled=false;
    setStatus("Loaded "+records.length+" records from "+file.name+". File was processed locally.");render();
  }catch(error){records=[];render();setStatus(error.message||"Could not read this JSON export.",true);}
});
for(const id of ["search","kind","state","priority"])$(id).addEventListener("input",render);
