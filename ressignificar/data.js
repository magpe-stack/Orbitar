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
 // Indicadores opcionais: o consentimento vive dentro do próprio cofre.
 // Todas as janelas usam dias civis locais e o mesmo recorte atual de fichas.
 const dayNumber=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;};
 function localStart(n){const d=new Date(n*86400000),local=new Date(0);local.setFullYear(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());local.setHours(0,0,0,0);return +local;}
 function earlier(t,n){const d=new Date(t);d.setDate(d.getDate()-n);return +d;}
 function quantile(values,q){
  if(!values.length)return null;const a=[...values].sort((x,y)=>x-y),position=(a.length-1)*q,lo=Math.floor(position),hi=Math.ceil(position);
  return a[lo]+(a[hi]-a[lo])*(position-lo);
 }
 function indicators(domain,{status='all',tag='',days=0,now=Date.now()}={}){
  if(domain?.preferences?.localAnalytics!==true)return null;
  if(!Array.isArray(domain.cards)||!['all','active','archived'].includes(status))throw Error('Consulta privada indisponível.');
  const range=bounds(days,now);
  const cards=domain.cards.filter(c=>(status==='all'||(status==='archived')===(c.archivedAt!==null))&&contains(c,tag));
  const project=P.project({...domain,cards},{now,showTitles:false});
  const completed=cards.flatMap(c=>c.sessions.filter(s=>s.status==='completed').map(s=>({at:s.completedAt,type:s.type,timed:s.timed,intervals:s.intervals})));
  const makeWindow=(start,end)=>({start,end,calendarDays:Math.max(0,dayNumber(end)-dayNumber(start)+1)});
  const first=cards.reduce((n,c)=>Math.min(n,c.createdAt),now);
  const effective=days?makeWindow(range.start,now):cards.length?makeWindow(Math.max(0,localStart(dayNumber(first))),now):null;
  const inWindow=(t,w)=>Number.isSafeInteger(t)&&t>=w.start&&t<=w.end;
  function count(w){
   const out={reflections:0,reviews:0,completed:0,evidences:0,versions:0,planned:0,observed:0,timeMs:0};
   if(!w)return out;
   for(const s of completed)if(inWindow(s.at,w)){out.completed++;out[s.type==='review'?'reviews':'reflections']++;}
   for(const c of cards){
    for(const e of c.evidences)if(inWindow(e.recordedAt,w))out.evidences++;
    for(const v of c.interpretations)if(inWindow(v.recordedAt,w))out.versions++;
    for(const x of c.experiences){if(inWindow(x.recordedAt,w))out.planned++;if(inWindow(x.observedAt,w))out.observed++;}
   }
   const segments=project.intervals.filter(x=>x.start<w.end&&x.end>w.start).map(x=>({...x,start:Math.max(w.start,x.start),end:Math.min(w.end,x.end)}));
   out.timeMs=T.summarizeDiary([],segments).totalMs;return out;
  }
  const nowCounts=count(effective),samples=effective?completed.filter(s=>inWindow(s.at,effective)):[];
  const reflections=samples.filter(s=>s.type==='reflection');
  // Individual integral durations of completed reflections, independent of period clipping.
  // Untimed and zero-recorded-interval sessions are not imputed as zero.
  const lengths=reflections.filter(s=>s.timed&&s.intervals.length>0).map(s=>s.intervals.reduce((n,x)=>n+x.end-x.start,0));
  const activeDays=new Set(samples.map(s=>dayNumber(s.at))).size;
  const activity={completed:nowCounts.completed,reflections:nowCounts.reflections,reviews:nowCounts.reviews,distinctDays:activeDays,calendarDays:effective?.calendarDays??0,
   dayFraction:effective?.calendarDays?activeDays/effective.calendarDays:null,observedTimed:lengths.length,withoutMeasuredTime:reflections.length-lengths.length,
   medianMs:quantile(lengths,.5),q1Ms:quantile(lengths,.25),q3Ms:quantile(lengths,.75),timeMs:nowCounts.timeMs};
  const rhythm=[];
  if(effective){
   const firstDay=dayNumber(effective.start),lastDay=dayNumber(effective.end),step=Math.max(1,Math.ceil((lastDay-firstDay+1)/6));
   // At most six disjoint civil buckets, even for very old data; no per-day expansion.
   for(let x=firstDay;x<=lastDay;x+=step){
    const stop=Math.min(lastDay,x+step-1),start=Math.max(effective.start,localStart(x)),end=Math.min(effective.end,localStart(stop+1)-1);
    const n=samples.filter(s=>dayNumber(s.at)>=x&&dayNumber(s.at)<=stop);
    rhythm.push({start,end,reflections:n.filter(s=>s.type==='reflection').length,reviews:n.filter(s=>s.type==='review').length,completed:n.length});
   }
  }
  const coverage={denominator:cards.length,origins:{answered:0,unknown:0,unanswered:0},evidence:0,interpretation:0,experience:0,observation:0,review:0};
  for(const c of cards){
   for(const q of Object.values(c.origin))coverage.origins[q.state]++;
   if(effective){
    if(c.evidences.some(e=>inWindow(e.recordedAt,effective)))coverage.evidence++;
    if(c.interpretations.some(e=>inWindow(e.recordedAt,effective)))coverage.interpretation++;
    if(c.experiences.some(e=>inWindow(e.recordedAt,effective)))coverage.experience++;
    if(c.experiences.some(e=>inWindow(e.observedAt,effective)))coverage.observation++;
    if(c.sessions.some(e=>e.type==='review'&&e.status==='completed'&&inWindow(e.completedAt,effective)))coverage.review++;
   }
  }
  // A calendar-matched previous interval stops at the same local time of day.
  // No invented denominator for "all dates" or previous value of zero.
  let comparison=null;
  if(days&&effective&&earlier(effective.start,days)>=0){
   const previous=makeWindow(earlier(effective.start,days),earlier(now,days)),past=count(previous);
   comparison={current:effective,previous,metrics:Object.fromEntries(Object.keys(nowCounts).map(k=>[k,{current:nowCounts[k],previous:past[k],difference:nowCounts[k]-past[k],relative:past[k]===0?null:(nowCounts[k]-past[k])/past[k]}]))};
  }
  return {range:effective,activity,rhythm,coverage,comparison};
 }
 function reviewStatistics(domain,data,cardId){
  if(domain?.preferences?.localAnalytics!==true)return null;
  const series=evolution(data,cardId);if(!series.card)return null;
  const paired=series.reviews.filter(x=>x.before!==null&&x.after!==null).map(x=>x.after-x.before);
  return {total:series.reviews.length,paired:paired.length,missing:series.reviews.length-paired.length,lower:paired.filter(x=>x<0).length,equal:paired.filter(x=>x===0).length,higher:paired.filter(x=>x>0).length,
   median:paired.length>=3?quantile(paired,.5):null};
 }
 return Object.freeze({PERIODS,bounds,report,evolution,indicators,reviewStatistics});
});
