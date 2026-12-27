/* Leitura de registros existentes para vínculos privados. Sem persistência ou efeitos. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OrbitarRessignificarLinks=api;})(globalThis,function(){
 'use strict';
 const pages=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'];
 const operational=['Fazer','Habituar','Focar'];
 const id=v=>typeof v==='string'&&v.trim()&&v.length<=160;
 const stamp=(v,now)=>Number.isSafeInteger(v)&&v>0&&v<=now&&v<=8640000000000000;
 const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:null;
 const rows=v=>Array.isArray(v)?v:[];
 const taskInterval=(a,b)=>'task:interval:'+a+':'+b;
 const habitInterval=x=>'habit:session:'+x.id+':'+x.start+':'+x.end;
 function project(records,now=Date.now()){
  const out=[],seen=new Set();
  for(const r of rows(records)){
   if(!r||!pages.includes(r.page)||!id(r.id)||seen.has(r.id))continue;
   seen.add(r.id);
   const occurrences=[],occSeen=new Set();
   const add=(key,kind,at,extra={})=>{
    if(!id(key)||!stamp(at,now)||occSeen.has(key))return;
    occSeen.add(key);occurrences.push({id:key,kind,at,...extra});
   };
   if(r.page==='Fazer'){
    for(const p of rows(r.gameIntervals))if(Array.isArray(p)&&stamp(p[0],now)&&stamp(p[1],now)&&p[0]<p[1])add(taskInterval(p[0],p[1]),'Intervalo de trabalho',p[1],{start:p[0]});
    add('task:completion:'+r.completedAt,'Conclusão',r.completedAt);
   }
   if(r.page==='Habituar'){
    const completions=rows(r.habitCompletions).filter(x=>x&&id(x.key)&&id(x.slotId)&&day(x.day)&&stamp(x.completedAt,now));
    for(const x of completions)add('habit:completion:'+x.key+':'+x.completedAt,'Sessão concluída',x.completedAt,{day:x.day,slotId:x.slotId});
    for(const x of rows(r.habitSessions)){
     if(!x||!id(x.id)||!day(x.day)||!stamp(x.start,now)||!stamp(x.end,now)||x.start>=x.end)continue;
     const c=completions.find(c=>c.day===x.day&&x.id.startsWith(c.key+':'));
     add(habitInterval(x),'Intervalo de hábito',x.end,{start:x.start,day:x.day,slotId:c?.slotId||null});
    }
    for(const x of rows(r.habitMarkings))if(x&&id(x.id)&&day(x.day)&&Number.isFinite(x.total)&&x.total>=0)add('habit:mark:'+x.id+':'+x.at,'Marcação (total '+x.total+')',x.at,{day:x.day});
    const h=r.gameHabit;
    if(h&&day(h.day)&&stamp(h.start,now)&&stamp(h.end,now)&&h.start<h.end)add('habit:legacy:'+h.start+':'+h.end,'Intervalo registrado',h.end,{day:h.day,start:h.start});
   }
   if(r.page==='Focar')add('focus:session:'+r.finished,'Sessão de foco',r.finished);
   occurrences.sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));
   out.push({page:r.page,recordId:r.id,name:String(r.name||r.title||'Sem título'),archived:!!r.archived||!!r.archivedAt,canOpen:operational.includes(r.page),occurrences});
  }
  return out;
 }
 function resolve(records,link,now=Date.now()){
  if(!link||!operational.includes(link.page))return null;
  const row=project(records,now).find(r=>r.page===link.page&&r.recordId===link.recordId);
  if(!row||row.archived)return null;
  const occurrence=link.occurrenceId===null?null:row.occurrences.find(x=>x.id===link.occurrenceId);
  if(link.occurrenceId!==null&&!occurrence)return null;
  return {row,occurrence};
 }
 return Object.freeze({project,resolve,taskInterval,habitInterval});
});
