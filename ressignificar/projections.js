/* Projeções descartáveis do diário: somente a partir do cofre autenticado.
   Não persistir nem encaminhar a Orbit/telemetria. Nenhuma recompensa. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OrbitarRessignificarProjections=api;})(globalThis,function(){
 'use strict';
 const valid=(t,now)=>Number.isSafeInteger(t)&&t>=0&&t<=now;
 function project(domain,{now=Date.now(),tag='',showTitles=false}={}){
  const marks=[],sessions=[],intervals=[];
  if(!domain)return {marks,sessions,intervals};
  const titles=showTitles&&domain.preferences.showPrivateTitles===true;
  for(const c of domain.cards){
   if(tag&&(tag==='@untagged'?c.tagIds.length!==0:!c.tagIds.includes(tag)))continue;
   const base={page:'Ressignificar',cardId:c.id,name:titles?c.title:'',privateEntry:true};
   const mark=(id,at,label)=>{if(valid(at,now))marks.push({...base,id,at,label,durationMs:null,source:'Horário de registro'});};
   mark(c.id+':created',c.createdAt,'Crença registrada');
   for(const e of c.evidences)mark(e.id,e.recordedAt,'Evidência registrada');
   for(const e of c.interpretations)mark(e.id,e.recordedAt,'Reinterpretação registrada');
   for(const e of c.experiences){mark(e.id,e.recordedAt,'Experiência planejada');mark(e.id+':observation',e.observedAt,'Observação registrada');}
   // A revisão e a sessão que a representa são o mesmo evento.
   for(const s of c.sessions){
    if(s.status==='draft')continue;
    const label=s.type==='review'?'Revisão registrada':s.status==='completed'?'Sessão de reflexão concluída':s.status==='cancelled'?'Sessão de reflexão cancelada':s.status==='paused'?'Sessão de reflexão pausada':'Sessão de reflexão em andamento';
    const segments=[];
    for(const [i,x] of s.intervals.entries()){
     if(!valid(x.start,now)||!valid(x.end,now)||x.end<=x.start)continue;
     const segment={id:'private:'+s.id+':'+i,action:'Ressignificar',start:x.start,end:x.end};
     // Um cancelamento mantém o registro histórico, mas não entra no total.
     segments.push(segment);if(s.status!=='cancelled')intervals.push(segment);
    }
    const at=s.completedAt??s.cancelledAt??s.pausedAt??s.startedAt,finishedAt=s.completedAt??s.cancelledAt;
    sessions.push({...base,id:s.id,label,at:valid(at,now)?at:null,finishedAt:valid(finishedAt,now)?finishedAt:null,segments,outsideTotal:s.status==='cancelled'});
   }
  }
  return {marks,sessions,intervals};
 }
 function daySlice(projection,key,now=Date.now()){
  const start=+new Date(key+'T00:00:00'),finish=new Date(start);finish.setDate(finish.getDate()+1);const end=+finish;
  if(!Number.isFinite(start)||start>now)return {rows:[],entries:[]};
  const on=t=>valid(t,now)&&t>=start&&t<end;
  const clip=x=>({...x,start:Math.max(start,x.start),end:Math.min(end,x.end)});
  const crosses=x=>x.start<end&&x.end>start;
  const rows=projection.intervals.filter(crosses).map(clip),entries=projection.marks.filter(x=>on(x.at));
  for(const s of projection.sessions){
   const local=s.segments.filter(crosses).map(clip);
   // Uma fatia por sessão/dia. Pausas não são contadas; a linha do último
   // dia absorve a conclusão caso já haja tempo neste dia.
   const {segments,at,finishedAt,...base}=s;
   if(local.length)entries.push({...base,id:s.id+':'+key,at:local[0].start,durationMs:local.reduce((n,x)=>n+x.end-x.start,0),source:segments.some(x=>x.start<start&&x.end>start)?'Início da fatia diária':'Início do intervalo registrado',...(on(finishedAt)?{finishedAt}:{})});
   else if(on(at))entries.push({...base,id:s.id+':'+key,at,durationMs:null,source:'Horário de registro'});
  }
  return {rows,entries:entries.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))};
 }
 return Object.freeze({project,daySlice});
});
