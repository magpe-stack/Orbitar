/* Periodizadora — grades semanais locais e ocorrências idempotentes de Agendar. */
(function(root){
'use strict';
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const clock=v=>typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
const id=v=>typeof v==='string'&&/^[\w-]{1,80}$/.test(v);
const civil=t=>{const d=new Date(t);return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const move=(k,n)=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+n);return civil(d)};
const weekday=k=>new Date(k+'T12:00:00').getDay();
const unique=a=>[...new Set(a)];
const name=v=>typeof v==='string'&&v.trim()&&v.trim().length<=100;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
function validate(v,tagIds){
 if(v==null)return {grades:[],excluded:[]};
 const fail=()=>{throw Error('Grade ou atividade da Periodizadora inválida.')};
 if(!obj(v)||!Array.isArray(v.grades)||v.grades.length>40||!Array.isArray(v.excluded)||v.excluded.length>20000)return fail();
 const grades=new Set(),slots=new Set(),allowed=tagIds&&new Set(tagIds);
 return {grades:v.grades.map(g=>{
  if(!obj(g)||!id(g.id)||grades.has(g.id)||!name(g.name)||typeof g.active!=='boolean'||!date(g.from)||(g.until!==''&&(!date(g.until)||g.until<g.from))||!Array.isArray(g.skip)||g.skip.length>1000||g.skip.some(k=>!date(k))||!Array.isArray(g.slots)||g.slots.length>150)return fail();
  grades.add(g.id);
  return {id:g.id,name:g.name.trim(),active:g.active,from:g.from,until:g.until,skip:unique(g.skip).sort(),slots:g.slots.map(s=>{
   if(!obj(s)||!id(s.id)||slots.has(s.id)||!name(s.name)||!['activity','break'].includes(s.kind)||!clock(s.start)||!clock(s.end)||s.start===s.end||!Array.isArray(s.days)||!s.days.length||s.days.some(d=>!Number.isInteger(d)||d<0||d>6)||!Array.isArray(s.tagIds)||s.tagIds.some(t=>typeof t!=='string')||!(s.alert===null||[0,5,10,15,30,60].includes(s.alert)))return fail();
   slots.add(s.id);
   return {id:s.id,name:s.name.trim(),kind:s.kind,start:s.start,end:s.end,days:unique(s.days).sort(),tagIds:unique(s.tagIds).filter(t=>!allowed||allowed.has(t)),alert:s.alert};
  })};
 }),excluded:unique(v.excluded.map(k=>{if(typeof k!=='string'||!/^period:[\w-]{1,80}:\d{4}-\d{2}-\d{2}$/.test(k)||!date(k.slice(-10)))return fail();return k})).sort()};
}
function week(k,first=1){return Array.from({length:7},(_,i)=>move(k,i-((weekday(k)-first+7)%7)))}
const key=(s,k)=>'period:'+s.id+':'+k;
function interval(s,k){
 const start=+new Date(k+'T'+s.start+':00'),end=+new Date((s.end<s.start?move(k,1):k)+'T'+s.end+':00');
 return {start,end};
}
function entries(v,k,{gradeId=null,includeInactive=false}={}){
 const excluded=new Set(v.excluded);
 return v.grades.flatMap(g=>{
  if((gradeId&&g.id!==gradeId)||(!g.active&&!includeInactive)||k<g.from||g.until&&k>g.until||g.skip.includes(k))return [];
  return g.slots.filter(s=>s.days.includes(weekday(k))&&!excluded.has(key(s,k))).map(s=>({...s,...interval(s,k),id:key(s,k),slotId:s.id,gradeId:g.id,gradeName:g.name,date:k,startClock:s.start,endClock:s.end,active:g.active}));
 }).filter(x=>Number.isFinite(x.start)&&x.end>x.start).sort((a,b)=>a.start-b.start||a.end-b.end||a.name.localeCompare(b.name,'pt-BR'));
}
// Template projection is visual only: no vigency, exceptions or dates govern the recurring model.
function templateEntries(g,k){
 if(!g)return [];
 return g.slots.filter(s=>s.days.includes(weekday(k))).map(s=>({...s,...interval(s,k),id:key(s,k),slotId:s.id,gradeId:g.id,gradeName:g.name,date:k,startClock:s.start,endClock:s.end,active:g.active})).sort((a,b)=>a.startClock.localeCompare(b.startClock)||a.endClock.localeCompare(b.endClock)||a.name.localeCompare(b.name,'pt-BR'));
}
function nominalDuration(s){
 const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
 return ((mins(s.endClock)-mins(s.startClock)+1440)%1440)*60000;
}
function templateConflicts(g,dates){
 if(!g||!dates.length)return new Set();
 // Use nominal weekly offsets so DST cannot alter structural conflicts.
 const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
 const all=[move(dates[0],-1),...dates,move(dates.at(-1),1)].flatMap((k,i)=>templateEntries(g,k).map(e=>({...e,start:i*1440+mins(e.startClock),end:i*1440+mins(e.startClock)+nominalDuration(e)/60000}))).sort((a,b)=>a.start-b.start);
 const bad=new Set();
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length&&all[j].start<all[i].end;j++){bad.add(all[i].id);bad.add(all[j].id)}
 return bad;
}
function conflicts(v,dates){
 if(!dates.length)return new Set();
 const all=[move(dates[0],-1),...dates,move(dates.at(-1),1)].flatMap(k=>entries(v,k)).sort((a,b)=>a.start-b.start);
 const bad=new Set();
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length&&all[j].start<all[i].end;j++)if(all[i].id!==all[j].id){bad.add(all[i].id);bad.add(all[j].id)}
 return bad;
}
const generated=r=>r.page==='Agendar'&&obj(r.periodOrigin)&&r.id==='period:'+r.periodOrigin.slotId+':'+r.periodOrigin.date;
const protectedRecord=r=>!!(r.eventTimer||r.gameEvent||r.eventSessions?.length||r.periodOverride);
function reconcile(v,records,now){
 const today=civil(now),desired=new Map();
 for(let i=0;i<7;i++)for(const e of entries(v,move(today,i)))if(e.kind==='activity')desired.set(e.id,{id:e.id,page:'Agendar',name:e.name,tagIds:e.tagIds,when:e.start,eventEnd:e.end,repeat:'none',alert:e.alert,periodOrigin:{gradeId:e.gradeId,slotId:e.slotId,date:e.date}});
 // Preserve history, user-edited occurrences, active sessions, and normal appointments.
 const removed=new Set(),seen=new Set(),next=[];
 for(const r of records){
  if(!generated(r)){next.push(r);continue}
  seen.add(r.id);
  if(r.periodOrigin.date<today||protectedRecord(r)||records.some(x=>x.link===r.id)){next.push(r);continue}
  const target=desired.get(r.id);
  if(!target){removed.add(r.id);continue}
  const updated={...r,...target};
  if(r.when!==target.when||r.alert!==target.alert)updated.notified=null;
  next.push(updated);
 }
 for(const [k,r] of desired)if(!seen.has(k)&&!records.some(x=>x.id===k))next.push(r);
 return next.map(r=>removed.has(r.link)?{...r,link:''}:r);
}
function exclude(v,r){return generated(r)?{...v,excluded:unique([...v.excluded,r.id]).sort()}:v}
function stripTag(v,id){return {...v,grades:v.grades.map(g=>({...g,slots:g.slots.map(s=>({...s,tagIds:s.tagIds.filter(t=>t!==id)}))}))}}
function summary(records,from,to,gradeId=null){
 const rows=records.filter(r=>generated(r)&&r.periodOrigin.date>=from&&r.periodOrigin.date<=to&&(!gradeId||r.periodOrigin.gradeId===gradeId));
 const intervals=[],completed=rows.filter(r=>{const history=[...(r.eventSessions||[])];if(r.gameEvent&&!history.some(x=>x.occurrence===r.gameEvent.start))history.push({intervals:[[r.gameEvent.start,r.gameEvent.end]]});for(const h of history)for(const i of h.intervals||[])if(Number.isFinite(i[0])&&Number.isFinite(i[1])&&i[1]>i[0])intervals.push(i);return history.length>0}).length;
 intervals.sort((a,b)=>a[0]-b[0]);let actualMs=0,end=-Infinity;
 for(const [a,b] of intervals){actualMs+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b);}
 return {occurrences:rows.length,completed,plannedMs:rows.reduce((n,r)=>n+Math.max(0,(r.eventEnd??r.when)-r.when),0),actualMs};
}
const api={validate,date,clock,civil,move,weekday,week,key,interval,entries,templateEntries,templateConflicts,nominalDuration,conflicts,generated,protectedRecord,reconcile,exclude,stripTag,summary};
if(typeof module!=='undefined')module.exports=api;else root.OrbitarPeriodizadora=api;
})(typeof globalThis!=='undefined'?globalThis:this);
