'use strict';
// Pure temporal engine. Existing records remain the authoritative store.
(function(root){
 const rates=Object.freeze({Focar:25,Habituar:20,Fazer:15,'Lançar':10,Agendar:5});
 const stamp=n=>Number.isSafeInteger(n)&&n>=0;
 function validate(s){if(!s||typeof s.id!=='string'||!s.id||!Object.hasOwn(rates,s.action)||!stamp(s.start)||!stamp(s.end)||s.end<=s.start||!['manual','clock','confirmed'].includes(s.method))throw Error('Sessão temporal inválida.');return {...s};}
 function sessions(records,now=Date.now()){
 const out=new Map();
 function add(r,id,start,end,method){try{const s=validate({id:r.id+':'+id,recordId:r.id,action:r.page,link:r.link||'',tagIds:[...(r.tagIds||[])],start,end,method});if(end<=now&&!out.has(s.id))out.set(s.id,s);}catch{}}
 for(const r of records){if(!r||!Object.hasOwn(rates,r.page))continue;
 if(r.page==='Focar')add(r,'focus',r.finished-r.elapsed,r.finished,'clock');
 if(r.page==='Fazer')for(const [i,p] of (Array.isArray(r.gameIntervals)?r.gameIntervals:[]).entries())if(Array.isArray(p))add(r,'task:'+i,p[0],p[1],'clock');
 if(r.page==='Habituar'&&r.kind!=='negative'&&r.gameHabit)add(r,'habit:'+r.gameHabit.day,r.gameHabit.start,r.gameHabit.end,'manual');
 if(r.page==='Habituar'&&r.kind!=='negative')for(const x of (Array.isArray(r.habitSessions)?r.habitSessions:[]))add(r,'session:'+x.id,x.start,x.end,x.method);
 if(r.page==='Agendar'&&r.gameEvent)add(r,'event:'+r.gameEvent.start,r.gameEvent.start,r.gameEvent.end,'manual');
 if(r.page==='Lançar'&&r.minutes>0)add(r,'launch',r.when-Math.round(r.minutes*60000),r.when,'manual');
 }return [...out.values()];}
 function summarize(rows){const edges=new Map(),seen=new Set(),byAction={};for(const raw of rows){const s=validate(raw);if(seen.has(s.id))continue;seen.add(s.id);for(const [t,d] of [[s.start,1],[s.end,-1]]){if(!edges.has(t))edges.set(t,[]);edges.get(t).push([s.action,d]);}}let last=null,totalMs=0,xpUnits=0;const active={};for(const t of [...edges.keys()].sort((a,b)=>a-b)){const winner=Object.keys(rates).find(k=>active[k]>0);if(last!==null&&winner){const span=t-last;totalMs+=span;xpUnits+=span*rates[winner];byAction[winner]=(byAction[winner]||0)+span;}for(const [k,d] of edges.get(t))active[k]=(active[k]||0)+d;last=t;}return {totalMs,xpUnits,byAction};}
 function timer(action,id,plannedMs=0){if(!Object.hasOwn(rates,action)||!id||!stamp(plannedMs))throw Error('Atividade inválida.');return {action,id,plannedMs,started:null,intervals:[],status:'idle'};}
 function transition(t,event,now){if(!stamp(now))throw Error('Horário inválido.');if(['completed','cancelled'].includes(t.status))throw Error('Atividade encerrada.');if(event==='start'&&['idle','paused'].includes(t.status)){if(t.intervals.some(x=>x[1]>now))throw Error('Horário inválido.');return {...t,started:now,status:'running'};}if(['pause','complete','cancel'].includes(event)){if(t.started!==null&&now<t.started)throw Error('Horário inválido.');return {...t,started:null,intervals:[...t.intervals,...(t.started!==null&&now>t.started?[[t.started,now]]:[])],status:{pause:'paused',complete:'completed',cancel:'cancelled'}[event]};}throw Error('Transição inválida.');}
 function taskTime(r,linked=[],now=Date.now()){const rows=sessions([r,...linked],now);const own=rows.filter(x=>x.recordId===r.id);const known=own.reduce((n,x)=>n+x.end-x.start,0);return summarize(rows).totalMs+Math.max(0,(r.elapsed||0)-known);}
 function taskChange(r,event,now,minutes=0){if(!stamp(now))throw Error('Horário inválido.');if(event==='reopen'&&r.completedAt)return {...r,completedAt:null};if(r.completedAt)throw Error('Tarefa concluída.');const intervals=[...(r.gameIntervals||[])];let elapsed=r.elapsed||0;const append=(start,end)=>{if(!stamp(start)||end<=start)throw Error('Intervalo inválido.');intervals.push([start,end]);elapsed+=end-start;};if(event==='start'&&!r.started)return {...r,started:now};if(event==='discard'&&r.started)return {...r,started:null};if(event==='manual'&&!r.started){const ms=Math.round(minutes*60000);if(!Number.isFinite(ms)||ms<60000||ms>86400000)throw Error('Duração inválida.');if(intervals.some(([a,b])=>a<now&&b>now-ms))throw Error('Intervalo sobreposto a sessão existente.');append(now-ms,now);return {...r,gameIntervals:intervals,elapsed};}if(event==='complete'||(event==='pause'&&r.started)){if(r.started)append(r.started,now);return {...r,started:null,gameIntervals:intervals,elapsed,completedAt:event==='complete'?now:null};}throw Error('Transição inválida.');}
 const api={taskTime,taskChange,rates,validate,sessions,summarize,timer,transition};if(typeof module!=='undefined')module.exports=api;else root.OrbitarTemporal=api;
})(globalThis);
