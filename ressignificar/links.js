/* Leitura de registros existentes para vínculos privados. Sem persistência ou efeitos. */
(function(root,factory){'use strict';const node=typeof module==='object'&&module.exports;const api=factory(node?require('../temporal.js'):root.OrbitarTemporal);if(node)module.exports=api;else root.OrbitarRessignificarLinks=api;})(globalThis,function(Temporal){
 'use strict';
 const pages=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'];
 const id=v=>typeof v==='string'&&v.trim()&&v.length<=160;
 const stamp=(v,now)=>Number.isSafeInteger(v)&&v>0&&v<=now&&v<=8640000000000000;
 const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:null;
 const rows=v=>Array.isArray(v)?v:[];
 const taskInterval=(a,b)=>'task:interval:'+a+':'+b;
 const habitInterval=x=>'habit:session:'+x.id+':'+x.start+':'+x.end;
 const eventInterval=(occurrence,a,b)=>'event:interval:'+occurrence+':'+a+':'+b;
 const eventConfirmation=(occurrence,at)=>'event:confirmed:'+occurrence+':'+at;
 const launchInterval=(sessionId,a,b)=>'launch:interval:'+sessionId+':'+a+':'+b;
 function localDay(t){const d=new Date(t);return day([String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'));}
 function agendaHistory(r){
  // O legado gameEvent contém o início e o fim efetivamente salvos.
  // Reutiliza o histórico oficial, descartando formatos inválidos defensivamente.
  if(!Temporal)return [];
  try{return Temporal.eventHistory(r);}catch{return [];}
 }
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
   if(r.page==='Agendar')for(const x of agendaHistory(r)){
    if(!x||!stamp(x.occurrence,now))continue;
    const extra={day:localDay(x.occurrence),scheduledAt:x.occurrence,history:'event'};
    if(x.method==='confirmed'){
     if(Array.isArray(x.intervals)&&!x.intervals.length&&stamp(x.confirmedAt,now)&&x.confirmedAt>=x.occurrence)add(eventConfirmation(x.occurrence,x.confirmedAt),'Presença confirmada',x.confirmedAt,extra);
    }else if(['clock','manual'].includes(x.method))for(const p of rows(x.intervals))
     if(Array.isArray(p)&&stamp(p[0],now)&&stamp(p[1],now)&&p[0]<p[1])add(eventInterval(x.occurrence,p[0],p[1]),'Intervalo do compromisso',p[1],{...extra,start:p[0]});
   }
   if(r.page==='Lançar'){
    add('launch:record:'+r.when,r.minutes===0?'Lançamento sem duração':'Registro original',r.when);
    // Somente intervalos persistidos; valores derivados de minutos antigos
    // não são convertidos em ocorrências específicas.
    for(const x of rows(r.launchSessions)){
     if(!x||!id(x.id)||!['manual','clock'].includes(x.method))continue;
     for(const p of rows(x.intervals))if(Array.isArray(p)&&stamp(p[0],now)&&stamp(p[1],now)&&p[0]<p[1])
      add(launchInterval(x.id,p[0],p[1]),'Intervalo do lançamento',p[1],{start:p[0],history:'launch'});
    }
   }
   if(r.page==='Capturar')add('capture:record:'+r.capturedAt,'Ideia capturada',r.capturedAt);
   if(r.page==='Avaliar'&&day(r.date))add('review:record:'+r.reviewedAt+':'+r.date,'Avaliação registrada',r.reviewedAt,{day:r.date});
   occurrences.sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));
   out.push({page:r.page,recordId:r.id,name:String(r.name||r.title||'Sem título'),archived:!!r.archived||!!r.archivedAt,canOpen:true,occurrences});
  }
  return out;
 }
 function resolve(records,link,now=Date.now()){
  if(!link||!pages.includes(link.page))return null;
  const row=project(records,now).find(r=>r.page===link.page&&r.recordId===link.recordId);
  if(!row||row.archived)return null;
  const occurrence=link.occurrenceId===null?null:row.occurrences.find(x=>x.id===link.occurrenceId);
  if(link.occurrenceId!==null&&!occurrence)return null;
  return {row,occurrence};
 }
 return Object.freeze({project,resolve,taskInterval,habitInterval,eventInterval,eventConfirmation,launchInterval});
});
