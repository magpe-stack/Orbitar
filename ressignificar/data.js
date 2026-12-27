/* Dados > Ressignificações: leitura descritiva, exclusivamente do snapshot
   autenticado. Nenhum texto de crença, estado comum ou crédito de jogo. */
(function(root,factory){'use strict';const node=typeof module==='object'&&module.exports;const api=factory(node?require('./projections.js'):root.OrbitarRessignificarProjections,node?require('../temporal.js'):root.OrbitarTemporal);if(node)module.exports=api;else root.OrbitarRessignificarData=api;})(globalThis,function(P,T){
 'use strict';
 const PERIODS=Object.freeze([0,7,30,90,365]);
 function bounds(days,now=Date.now()){
  if(!PERIODS.includes(days)||!Number.isSafeInteger(now)||now<0)throw Error('Período inválido.');
  const start=new Date(now);start.setHours(0,0,0,0);if(days)start.setDate(start.getDate()-days+1);
  return {start:days?Math.max(0,+start):0,end:now,days};
 }
 const contains=(c,tag)=>!tag||(tag==='@untagged'?!c.tagIds.length:c.tagIds.includes(tag));
 const newest=(a,b)=>b.at-a.at||a.id.localeCompare(b.id);
 function report(domain,{status='all',tag='',days=0,now=Date.now(),showTitles=false,redact=false}={}){
  if(!domain||!Array.isArray(domain.cards)||!['all','active','archived'].includes(status))throw Error('Consulta privada indisponível.');
  const range=bounds(days,now),on=t=>Number.isSafeInteger(t)&&t>=range.start&&t<=range.end;
  const titleAllowed=!redact&&showTitles&&domain.preferences.showPrivateTitles===true;
  const ordered=[...domain.cards].sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id));
  const selected=[],cards=[],origins=[],evidences=[],experiences=[],reviews=[],versions=[];
  const counts={cards:0,active:0,archived:0,reflections:0,reviews:0,completed:0,evidences:0,versions:0,experiences:0,observations:0,scheduled:0,overdue:0,timeMs:0};
  for(const [i,c] of ordered.entries()){
   const archived=c.archivedAt!==null;
   if(status==='active'&&archived||status==='archived'&&!archived||!contains(c,tag))continue;
   selected.push(c);
   const name=titleAllowed?c.title:'Reflexão privada '+(i+1),cardId=c.id;
   const base={cardId,name};
   const recentSessions=c.sessions.filter(s=>s.status==='completed'&&on(s.completedAt));
   const reflections=recentSessions.filter(s=>s.type==='reflection').length,reviewCount=recentSessions.filter(s=>s.type==='review').length;
   const ev=c.evidences.filter(e=>on(e.recordedAt)),v=c.interpretations.filter(x=>on(x.recordedAt)),ex=c.experiences.filter(x=>on(x.recordedAt)),obs=c.experiences.filter(x=>on(x.observedAt));
   const latest=[...c.reviews].reverse().sort((a,b)=>b.recordedAt-a.recordedAt)[0];
   const nextAt=archived?null:latest?.nextAt??null;
   counts.cards++;counts[archived?'archived':'active']++;counts.reflections+=reflections;counts.reviews+=reviewCount;counts.completed+=recentSessions.length;counts.evidences+=ev.length;counts.versions+=v.length;counts.experiences+=ex.length;counts.observations+=obs.length;
   if(nextAt!==null)counts[nextAt<now?'overdue':'scheduled']++;
   cards.push({...base,createdAt:c.createdAt,archived,archivedAt:c.archivedAt,reflections,reviews:reviewCount,evidences:ev.length,versions:v.length,conviction:redact?null:c.conviction,nextAt:redact?null:nextAt});
   origins.push({...base,states:Object.fromEntries(['who','age','situation','intent'].map(k=>[k,c.origin[k].state]))});
   for(const e of ev)evidences.push({...base,id:e.id,at:e.recordedAt,factDate:redact?null:e.factDate,linked:e.link!==null});
   for(const e of c.experiences)if(on(e.recordedAt)||on(e.observedAt)){
    experiences.push({...base,id:e.id,at:on(e.observedAt)?e.observedAt:e.recordedAt,recordedAt:e.recordedAt,observedAt:e.observedAt,plannedInRange:on(e.recordedAt),observationInRange:on(e.observedAt),reviewDate:redact?null:e.reviewDate??null,linked:e.link!==null});
   }
   for(const e of c.reviews)if(on(e.recordedAt))reviews.push({...base,id:e.id,at:e.recordedAt,before:redact?null:e.before,after:redact?null:e.after,nextAt:redact||archived||latest?.id!==e.id?null:e.nextAt});
   for(const e of v)versions.push({...base,id:e.id,at:e.recordedAt});
  }
  const project=P.project({...domain,cards:selected},{now,showTitles:false});
  const rows=project.intervals.filter(x=>x.start<range.end&&x.end>range.start).map(x=>({...x,start:Math.max(x.start,range.start),end:Math.min(x.end,range.end)}));
  counts.timeMs=T.summarizeDiary([],rows).totalMs;
  // Generic identity stable across filters; chronology order deterministic.
  cards.sort((a,b)=>b.createdAt-a.createdAt||a.cardId.localeCompare(b.cardId));
  for(const rows of [evidences,experiences,reviews,versions])rows.sort(newest);
  return {range,counts,cards,origins,evidences,experiences,reviews,versions};
 }
 function evolution(data,cardId){
  const card=data.cards.find(x=>x.cardId===cardId)||null;
  if(!card)return {card:null,reviews:[],versions:[]};
  return {card,reviews:data.reviews.filter(x=>x.cardId===cardId).reverse(),versions:data.versions.filter(x=>x.cardId===cardId)};
 }
 return Object.freeze({PERIODS,bounds,report,evolution});
});
