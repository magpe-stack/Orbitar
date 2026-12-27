'use strict';
// Pure temporal engine. Existing records remain the authoritative store.
(function(root){
 const rates=Object.freeze({Focar:25,Habituar:20,Fazer:15,'Lançar':10,Agendar:5});
 const stamp=n=>Number.isSafeInteger(n)&&n>=0;
 // Entradas locais com data e hora completas; nenhuma duração presumida.
 function localStamp(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(value))return NaN;
  const d=new Date(value),n=+d,p=x=>String(x).padStart(2,'0');
  const local=String(d.getFullYear()).padStart(4,'0')+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds());
  return stamp(n)&&local.slice(0,Math.min(19,value.length))===value.slice(0,19)?n:NaN;
 }
 function actualInterval(startValue,endValue,now=Date.now(),optional=false){
  const b=localStamp(endValue);
  if(!stamp(b)||!stamp(now)||b>now)throw Error('Informe um término válido, não posterior ao momento atual.');
  if(optional&&!startValue)return [null,b];
  const a=localStamp(startValue);
  if(!stamp(a)||a>=b)throw Error('Informe um início válido, anterior ao término.');
  return [a,b];
 }
 function assertActual(a,b,now){if(!stamp(a)||!stamp(b)||!stamp(now)||a>=b||b>now)throw Error('Intervalo inválido ou no futuro.');}
 function taskInterval(r,a,b,now=Date.now()){
  assertActual(a,b,now);
  if(r.completedAt||r.started)throw Error('Reabra a tarefa ou encerre o cronômetro primeiro.');
  const intervals=r.gameIntervals||[];
  if(intervals.some(([c,d])=>c<b&&d>a))throw Error('Intervalo sobreposto a sessão existente.');
  return {...r,gameIntervals:[...intervals,[a,b]],elapsed:(r.elapsed||0)+b-a};
 }
 // Uma contribuição de Lançar é independente do intervalo temporal.
 function isDayHabit(h){return h?.habitScheduleMode!=='scheduled'&&h?.habitPeriod==='Dia';}
 function habitGoal(h){return isDayHabit(h)?null:h.habitScheduleMode==='scheduled'?h.goal||h.habitSlots?.length||1:h.habitUntimed||h.kind==='numeric'?h.goal||1:1;}
 // Um dia livre não tem meta; a presença de realização identifica atividade, não obrigação diária.
 function habitDayReached(h,total){return isDayHabit(h)?total>0:total>=habitGoal(h);}
 function habitDayLog(h,k,amount){
  if(!isDayHabit(h))throw Error('O hábito não usa o período Dia.');
  if(!Number.isFinite(amount)||amount<=0||(h.kind!=='numeric'&&!Number.isSafeInteger(amount)))throw Error('Informe uma quantidade positiva válida.');
  const prior=Math.max(h.logs?.[k]||0,new Set((h.habitCompletions||[]).filter(x=>x.day===k).map(x=>x.slotId)).size);
  const total=prior+amount;if(!Number.isFinite(total)||(h.kind!=='numeric'&&!Number.isSafeInteger(total)))throw Error('Quantidade muito grande.');
  return total;
 }
 // Cada marcação sem cronômetro recebe seu próprio horário real e o dia ao qual se refere.
 function recordHabitMark(h,key,total,at,id){
  if(typeof key!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(key)||!Number.isFinite(Date.parse(key))||new Date(key).toISOString().slice(0,10)!==key||!stamp(at)||at>8640000000000000||!Number.isFinite(total)||total<0||typeof id!=='string'||!id||(h.habitMarkings||[]).some(x=>x.id===id))throw Error('Marcação de hábito inválida.');
  return {...h,logs:{...h.logs,[key]:total},habitMarkings:[...(h.habitMarkings||[]),{id,day:key,at,total}]};
 }
 function habitDay(t){const d=new Date(t);return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
 function habitProgressDay(x){return x.habitProgressDay||habitDay(x.when);}
 function habitProgress(records,h,k,now=Date.now(),excludeId=null){
  const direct=new Set((h.habitCompletions||[]).filter(x=>x.day===k).map(x=>x.slotId));
  const slots=new Set(direct);let extra=0,recorded=Object.hasOwn(h.logs||{},k)||direct.size>0;
  for(const x of records){
   if(!h.id||x.page!=='Lançar'||x.link!==h.id||(excludeId!=null&&x.id===excludeId)||!stamp(x.when)||x.when>now||habitProgressDay(x)!==k||x.habitProgressMode==='none')continue;
   const n=Number.isFinite(x.progress)&&x.progress>=0?x.progress:0;
   if(x.habitProgressMode==='scheduled'){
    if(typeof x.habitProgressSlotId==='string'&&n===1){slots.add(x.habitProgressSlotId);recorded=true;}
    continue;
   }
   recorded=true;extra+=n;
  }
  const own=Math.max(0,h.logs?.[k]||0),scheduled=h.habitScheduleMode==='scheduled';
  const total=Math.max(own,direct.size)+slots.size-direct.size+extra;
  return {total:scheduled?Math.min(habitGoal(h),total):total,recorded,slots:[...slots]};
 }
 function checkHabitIntervals(r,intervals,now=Date.now()){
  if(!validFocusIntervals(intervals))throw Error('Intervalos inválidos ou sobrepostos.');
  const known=[...(r.habitSessions||[]).map(x=>[x.start,x.end]),...(r.gameHabit?[[r.gameHabit.start,r.gameHabit.end]]:[])];
  for(const [a,b] of intervals){assertActual(a,b,now);if(known.some(([c,d])=>c<b&&d>a))throw Error('Intervalo sobreposto a sessão existente.');}
 }

 function validate(s){if(!s||typeof s.id!=='string'||!s.id||!Object.hasOwn(rates,s.action)||!stamp(s.start)||!stamp(s.end)||s.end<=s.start||!['manual','clock','confirmed'].includes(s.method))throw Error('Sessão temporal inválida.');return {...s};}
 function sessions(records,now=Date.now()){
 const out=new Map();
 function add(r,id,start,end,method){try{const s=validate({id:r.id+':'+id,recordId:r.id,action:r.page,link:r.link||'',tagIds:[...(r.tagIds||[])],start,end,method});if(end<=now&&!out.has(s.id))out.set(s.id,s);}catch{}}
 for(const r of records){if(!r||!Object.hasOwn(rates,r.page))continue;
 if(r.page==='Focar'){if(Array.isArray(r.focusIntervals))for(const [i,[a,b]] of r.focusIntervals.entries())add(r,'focus:'+i,a,b,'clock');else add(r,'focus',r.finished-r.elapsed,r.finished,'clock');}
 if(r.page==='Fazer')for(const [i,p] of (Array.isArray(r.gameIntervals)?r.gameIntervals:[]).entries())if(Array.isArray(p))add(r,'task:'+i,p[0],p[1],'clock');
 if(r.page==='Habituar'&&r.kind!=='negative'&&r.gameHabit)add(r,'habit:'+r.gameHabit.day,r.gameHabit.start,r.gameHabit.end,'manual');
 if(r.page==='Habituar'&&r.kind!=='negative')for(const x of (Array.isArray(r.habitSessions)?r.habitSessions:[]))add(r,'session:'+x.id,x.start,x.end,x.method);
 if(r.page==='Agendar')for(const x of eventHistory(r))for(const [i,[a,b]] of x.intervals.entries())add(r,'event:'+x.occurrence+':'+i,a,b,x.method);
 if(r.page==='Lançar'&&records.find(x=>x.id===r.link)?.kind!=='negative')for(const x of launchHistory(r))for(const [i,[a,b]] of x.intervals.entries())add(r,'launch:'+x.id+':'+i,a,b,x.method);
 }return [...out.values()];}
 function validatePrivateInterval(s){if(!s||typeof s.id!=='string'||!s.id.startsWith('private:')||!stamp(s.start)||!stamp(s.end)||s.end<=s.start)throw Error('Intervalo privado inválido.');return s;}
 function summarize(rows){return summarizeSweep(rows,false);}
 function summarizeDiary(rows,privateRows=[]){return summarizeSweep([...rows,...privateRows],true);}
 function summarizeSweep(rows,diary){const edges=new Map(),seen=new Set(),byAction={};for(const raw of rows){const s=diary&&raw?.action==='Ressignificar'?validatePrivateInterval(raw):validate(raw);if(seen.has(s.id))continue;seen.add(s.id);for(const [t,d] of [[s.start,1],[s.end,-1]]){if(!edges.has(t))edges.set(t,[]);edges.get(t).push([s.action,d]);}}let last=null,totalMs=0,xpUnits=0;const active={};for(const t of [...edges.keys()].sort((a,b)=>a-b)){const winner=Object.keys(rates).find(k=>active[k]>0)||(diary&&active.Ressignificar>0?'Ressignificar':null);if(last!==null&&winner){const span=t-last;totalMs+=span;xpUnits+=span*(rates[winner]||0);byAction[winner]=(byAction[winner]||0)+span;}for(const [k,d] of edges.get(t))active[k]=(active[k]||0)+d;last=t;}return {totalMs,xpUnits,byAction};}
 function restStats(records,start,end,now=Date.now()){
 const rows=[];for(const r of records){if(r.page!=='Focar'||!validFocusIntervals(r.restIntervals))continue;for(const [a,b] of r.restIntervals){const x=Math.max(a,start),y=Math.min(b,end,now);if(y>x&&b<=now)rows.push([x,y]);}}
 rows.sort((a,b)=>a[0]-b[0]);let ms=0,last=-Infinity;for(const [a,b] of rows){ms+=Math.max(0,b-Math.max(a,last));last=Math.max(last,b);}return {ms};
 }
 function dailyData(records,key,now=Date.now()){
 const start=new Date(key+'T00:00:00'),end=new Date(start);end.setDate(end.getDate()+1);
 const rows=sessions(records,now).filter(x=>x.start<+end&&x.end>+start).map(x=>({...x,start:Math.max(x.start,+start),end:Math.min(x.end,+end)})).sort((a,b)=>a.start-b.start);
 return {rows,...summarize(rows)};
 }
 // The diary includes point-in-time markings as well as real intervals.
 // Markings never participate in the productive-time or XP calculation.
 function dayTimeline(records,key,now=Date.now(),events=[],tagIds=[],timeRows=null){
  const dayStart=+new Date(key+'T00:00:00'),finish=new Date(dayStart);finish.setDate(finish.getDate()+1);const dayEnd=+finish;
  const validAt=t=>stamp(t)&&t<=now&&t<=8640000000000000;
  const on=t=>validAt(t)&&habitDay(t)===key;
  const matches=r=>!tagIds.length||(r.tagIds||[]).some(t=>tagIds.includes(t));
  const byId=new Map(records.map(r=>[r.id,r])),out=[],linkedById=new Map();
  for(const x of records)if(x.page==='Lançar'&&x.link){if(!linkedById.has(x.link))linkedById.set(x.link,[]);linkedById.get(x.link).push(x);}
  const selectedEvents=events.filter(e=>on(e.at)&&matches(e));
  const mark=(r,at,label,extra={})=>out.push({id:r.id,page:r.page,name:r.name||r.page,at:validAt(at)?at:null,label,durationMs:null,...extra});
  const interval=(r,a,b,outsideTotal=false,extra={})=>{
   if(!validAt(b)||!stamp(a)||a>=b||a>=dayEnd||b<=dayStart)return;
   const start=Math.max(a,dayStart),end=Math.min(b,dayEnd);
   mark(r,start,'',{durationMs:end-start,source:'Início registrado',outsideTotal,...extra});
  };
  for(const x of timeRows||dailyData(records,key,now).rows){if(matches(x)){const r=byId.get(x.recordId)||{id:x.recordId,page:x.action,name:x.action};interval(r,x.start,x.end);}}
  // Negative habits and their linked launches have real times, but remain outside productive totals.
  for(const r of records.filter(matches)){
   if(r.page==='Habituar'&&r.kind==='negative'){
    if(r.gameHabit)interval(r,r.gameHabit.start,r.gameHabit.end,true);
    for(const x of r.habitSessions||[])interval(r,x.start,x.end,true);
   }
   if(r.page==='Lançar'&&byId.get(r.link)?.kind==='negative')for(const x of launchHistory(r))for(const [a,b] of x.intervals)interval(r,a,b,true);
  }
  // The timestamps stored for actual activities take precedence over optional analytics.
  for(const r of records.filter(matches)){
   const hasInterval=out.some(x=>x.id===r.id&&x.durationMs!==null);
   if(r.page==='Fazer'&&on(r.completedAt)&&!hasInterval&&!selectedEvents.some(e=>e.recordId===r.id&&e.kind==='completed'))mark(r,r.completedAt,'Tarefa concluída',{source:'Conclusão'});
   if(r.page==='Focar'&&on(r.finished)&&!hasInterval&&!selectedEvents.some(e=>e.recordId===r.id&&e.kind==='focus-finished'))mark(r,r.finished,'Sessão concluída',{source:'Conclusão'});
   if(r.page==='Agendar')for(const x of eventHistory(r))if(x.method==='confirmed'&&on(x.confirmedAt))mark(r,x.confirmedAt,'Presença confirmada sem duração',{source:'Confirmação',occurrence:x.occurrence});
   if(r.page==='Lançar'&&on(r.when)&&!hasInterval)mark(r,r.when,'Lançamento sem duração neste dia',{source:'Horário registrado'});
   if(r.page==='Capturar'&&on(r.capturedAt))mark(r,r.capturedAt,'Ideia capturada',{source:'Captura'});
   if(r.page==='Avaliar'&&r.date===key&&dayStart<=now){
    const created=events.find(e=>e.recordId===r.id&&e.kind==='created'&&validAt(e.at));
    mark(r,validAt(r.reviewedAt)?r.reviewedAt:created?.at,'Revisão · energia '+r.energy+'/5 · humor '+r.mood+'/5',{source:'Revisão salva'});
   }
   if(r.page!=='Habituar'||dayStart>now)continue;
   const marks=(r.habitMarkings||[]).filter(x=>x.day===key&&validAt(x.at));
   for(const x of marks)mark(r,x.at,'Progresso registrado · total '+x.total,{source:'Marcação',markId:x.id});
   const completions=(r.habitCompletions||[]).filter(x=>x.day===key),directSlots=new Set(completions.map(x=>x.slotId));
   for(const x of completions){
    const timed=(r.habitSessions||[]).some(y=>y.id.startsWith(x.key+':'));
    if(!timed)mark(r,x.completedAt,'Sessão concluída sem duração',{source:'Conclusão',slotId:x.slotId});
   }
   // A launch's actual timestamp is also evidence of its linked habit marking.
   const linkedSlots=new Set(directSlots);
   for(const x of linkedById.get(r.id)||[]){
    if(x.habitProgressMode==='none'||!validAt(x.when)||habitProgressDay(x)!==key||!Number.isFinite(x.progress)||x.progress<0||(!x.habitProgressMode&&x.progress===0))continue;
    if(x.habitProgressMode==='scheduled'){
     if(x.progress!==1||!x.habitProgressSlotId||linkedSlots.has(x.habitProgressSlotId))continue;
     linkedSlots.add(x.habitProgressSlotId);
    }
    mark(r,x.when,'Progresso via Lançar · '+x.progress,{source:'Horário registrado',slotId:x.habitProgressSlotId||null});
   }
   const hasEvent=selectedEvents.some(e=>e.recordId===r.id&&e.kind==='habit-progress');
   const directTime=(r.habitSessions||[]).some(x=>x.day===key&&validAt(x.end))||(r.gameHabit&&(r.gameHabit.day===key||on(r.gameHabit.start))&&validAt(r.gameHabit.end));
   // A known linked launch or interval from the previous day must not hide a direct legacy marking.
   if(Object.hasOwn(r.logs||{},key)&&!marks.length&&!completions.length&&!directTime&&!hasEvent)
    mark(r,null,'Progresso registrado · '+r.logs[key],{source:'Registro antigo sem horário'});
  }
  const labels={created:'Criação',deleted:'Exclusão',completed:'Conclusão',reopened:'Reabertura','habit-progress':'Alteração de progresso','focus-finished':'Foco encerrado'};
  for(const e of selectedEvents){
   // Avoid adding an analytics event for precisely the same action already displayed.
   const duplicate=out.some(x=>x.id===e.recordId&&x.at!==null&&Math.abs(x.at-e.at)<1000&&((e.kind==='habit-progress'&&['Marcação','Conclusão'].includes(x.source))||(e.kind==='created'&&['Captura','Revisão salva'].includes(x.source))));
   if(duplicate)continue;
   const r=byId.get(e.recordId);
   mark({id:e.recordId,page:e.page,name:e.name||r?.name||e.page},e.at,labels[e.kind]||e.kind,{source:'Registro de análise'});
  }
  return out.sort((a,b)=>(a.at??Infinity)-(b.at??Infinity));
 }
 function dayComparison(records,key,period='week',tagIds=[],now=Date.now(),privateRows=[]){
 const selected=new Date(key+'T12:00:00');if(!Number.isFinite(+selected)||!['week','fortnight','month','year'].includes(period))throw Error('Período inválido.');
 const end=new Date(selected);end.setHours(0,0,0,0);end.setDate(end.getDate()+1);
 const start=new Date(end);if(period==='week')start.setDate(start.getDate()-7);else if(period==='fortnight')start.setDate(start.getDate()-15);else if(period==='month')start.setDate(start.getDate()-30);else start.setDate(start.getDate()-365);
 const rows=sessions(records,now).filter(x=>!tagIds.length||x.tagIds.some(t=>tagIds.includes(t))),extra=tagIds.length?[]:privateRows.filter(x=>x.end<=now),daily=[];
 for(let d=new Date(start);d<end&&+d<=now;){const a=+d;d.setDate(d.getDate()+1);const b=+d;const clip=xs=>xs.filter(x=>x.start<b&&x.end>a).map(x=>({...x,start:Math.max(a,x.start),end:Math.min(b,x.end)}));const ms=summarizeDiary(clip(rows),clip(extra)).totalMs;daily.push({start:a,ms});}
 const active=daily.filter(x=>x.ms>0).length,totalMs=daily.reduce((n,x)=>n+x.ms,0),groups=[];
 for(const x of daily){const d=new Date(x.start),label=period==='year'?d.toLocaleDateString('pt-BR',{month:'short',year:'numeric'}):d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});const last=groups.at(-1);if(period==='year'&&last?.label===label)last.ms+=x.ms;else groups.push({label,start:x.start,ms:x.ms});}
 return {daily,groups,active,totalMs,meanActive:active?totalMs/active:null};
 }
 // Compare equal numbers of completed local calendar days, excluding today.
 function dayTrend(records,key,period='week',tagIds=[],now=Date.now(),privateRows=[]){
 const n={week:7,fortnight:15,month:30,year:365}[period];if(!n)throw Error('Período inválido.');
 const end=new Date(key+'T12:00:00');end.setHours(0,0,0,0);end.setDate(end.getDate()+1);
 const today=new Date(now);today.setHours(0,0,0,0);if(end>today)end.setTime(+today);
 const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const last=new Date(end);last.setDate(last.getDate()-1);const prior=new Date(last);prior.setDate(prior.getDate()-n);
 const current=dayComparison(records,dateKey(last),period,tagIds,now,privateRows),previous=dayComparison(records,dateKey(prior),period,tagIds,now,privateRows);
 return {days:n,currentMs:current.totalMs,previousMs:previous.totalMs,currentActive:current.active,previousActive:previous.active,change:previous.totalMs?(current.totalMs-previous.totalMs)/previous.totalMs:null};
 }
 function timer(action,id,plannedMs=0){if(!Object.hasOwn(rates,action)||!id||!stamp(plannedMs))throw Error('Atividade inválida.');return {action,id,plannedMs,started:null,intervals:[],status:'idle'};}
 function transition(t,event,now){if(!stamp(now))throw Error('Horário inválido.');if(['completed','cancelled'].includes(t.status))throw Error('Atividade encerrada.');if(event==='start'&&['idle','paused'].includes(t.status)){if(t.intervals.some(x=>x[1]>now))throw Error('Horário inválido.');return {...t,started:now,status:'running'};}if(['pause','complete','cancel'].includes(event)){if(t.started!==null&&now<t.started)throw Error('Horário inválido.');return {...t,started:null,intervals:[...t.intervals,...(t.started!==null&&now>t.started?[[t.started,now]]:[])],status:{pause:'paused',complete:'completed',cancel:'cancelled'}[event]};}throw Error('Transição inválida.');}
 function taskTime(r,linked=[],now=Date.now()){const rows=sessions([r,...linked],now);const own=rows.filter(x=>x.recordId===r.id);const known=own.reduce((n,x)=>n+x.end-x.start,0);return summarize(rows).totalMs+Math.max(0,(r.elapsed||0)-known);}
 function taskChange(r,event,now,minutes=0){if(!stamp(now))throw Error('Horário inválido.');if(event==='reopen'&&r.completedAt)return {...r,completedAt:null};if(r.completedAt)throw Error('Tarefa concluída.');const intervals=[...(r.gameIntervals||[])];let elapsed=r.elapsed||0;const append=(start,end)=>{if(!stamp(start)||end<=start)throw Error('Intervalo inválido.');intervals.push([start,end]);elapsed+=end-start;};if(event==='start'&&!r.started)return {...r,started:now,taskPaused:false};if(event==='discard'&&r.started)return {...r,started:null,taskPaused:false};if(event==='manual'&&!r.started){const ms=Math.round(minutes*60000);if(!Number.isFinite(ms)||ms<60000||ms>86400000)throw Error('Duração inválida.');return taskInterval(r,now-ms,now,now);}if(event==='complete'||(event==='pause'&&r.started)){if(r.started)append(r.started,now);return {...r,started:null,gameIntervals:intervals,elapsed,taskPaused:event==='pause',completedAt:event==='complete'?now:null};}throw Error('Transição inválida.');}
 function validFocusIntervals(xs){return Array.isArray(xs)&&xs.every((x,i)=>Array.isArray(x)&&x.length===2&&stamp(x[0])&&stamp(x[1])&&x[1]>x[0]&&(!i||xs[i-1][1]<=x[0]));}
 function focusIntervals(f,now){const start=f.segmentStart??f.end-(f.phase==='focus'?f.work:f.rest)*60000,end=Math.min(now,f.end);return [...(f.intervals||[]),...(!f.paused&&end>start?[[start,end]]:[])];}
 function focusPause(f,now){if(f.paused)return {...f,paused:false,segmentStart:now,end:now+f.remaining};return {...f,paused:true,segmentStart:f.segmentStart??f.end-(f.phase==='focus'?f.work:f.rest)*60000,remaining:Math.max(0,f.end-now),intervals:focusIntervals(f,now)};}
 function eventHistory(r){return [...(r.eventSessions||[]),...(r.gameEvent&&!(r.eventSessions||[]).some(x=>x.occurrence===r.gameEvent.start)?[{occurrence:r.gameEvent.start,intervals:[[r.gameEvent.start,r.gameEvent.end]],method:'manual'}]:[])];}
 function eventComplete(r,occurrence,intervals,method,now){if(!stamp(occurrence)||!stamp(now)||!validFocusIntervals(intervals)||occurrence>now||(method==='confirmed'?intervals.length!==0:!intervals.length||intervals.at(-1)[1]>now||!['clock','manual'].includes(method))||eventHistory(r).some(x=>x.occurrence===occurrence))throw Error('Ocorrência inválida ou já cumprida.');return {...r,eventTimer:null,eventSessions:[...eventHistory(r),{occurrence,intervals,method,...(method==='confirmed'?{confirmedAt:now}:{})}]};}
 function validEvent(r){const xs=r.eventSessions??[],t=r.eventTimer;return (r.eventPlanned==null||Number.isInteger(r.eventPlanned)&&r.eventPlanned>=0&&r.eventPlanned<=1440)&&Array.isArray(xs)&&xs.every(x=>x&&stamp(x.occurrence)&&validFocusIntervals(x.intervals)&&(x.method==='confirmed'?x.intervals.length===0&&stamp(x.confirmedAt)&&x.confirmedAt>=x.occurrence:x.intervals.length&&['clock','manual'].includes(x.method)))&&new Set(xs.map(x=>x.occurrence)).size===xs.length&&(!t||t.id===r.id&&t.action==='Agendar'&&stamp(t.occurrence)&&validFocusIntervals(t.intervals)&&['running','paused'].includes(t.status)&&(t.status==='running'?stamp(t.started):t.started===null));}
 function launchHistory(r){return r.launchSessions??(r.minutes>0?[{id:'legacy',method:'manual',intervals:[[r.when-Math.round(r.minutes*60000),r.when]]}]:[]);}
 function launchComplete(r,id,intervals,method,now){const history=launchHistory(r);if(!id||history.some(x=>x.id===id)||!validFocusIntervals(intervals)||!intervals.length||intervals.at(-1)[1]>now||!['manual','clock'].includes(method)||history.some(x=>x.intervals.some(([a,b])=>intervals.some(([c,d])=>a<d&&b>c))))throw Error('Sessão inválida ou sobreposta.');const launchSessions=[...history,{id,intervals,method}];return {...r,launchTimer:null,launchSessions,minutes:launchSessions.reduce((n,x)=>n+x.intervals.reduce((m,[a,b])=>m+b-a,0),0)/60000};}
 function validLaunch(r){const xs=r.launchSessions,t=r.launchTimer;return (r.launchPlanned==null||Number.isInteger(r.launchPlanned)&&r.launchPlanned>=0&&r.launchPlanned<=1440)&& (xs==null||Array.isArray(xs)&&xs.every(x=>x&&typeof x.id==='string'&&x.id&&validFocusIntervals(x.intervals)&&x.intervals.length&&['manual','clock'].includes(x.method))&&new Set(xs.map(x=>x.id)).size===xs.length&&Math.abs(xs.reduce((n,x)=>n+x.intervals.reduce((m,[a,b])=>m+b-a,0),0)/60000-r.minutes)<1e-8)&&(!t||t.id===r.id&&t.action==='Lançar'&&validFocusIntervals(t.intervals)&&['running','paused'].includes(t.status)&&(t.status==='running'?stamp(t.started):t.started===null));}
 // Period views are derived from authoritative records, never from XP balances.
 function periodData(records,days,now=Date.now()){
 if(![7,30,90].includes(days)||!stamp(now))throw Error('Período inválido.');
 const start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-days+1);
 const prior=new Date(start);prior.setDate(prior.getDate()-days);
 const all=sessions(records,now),clip=(a,b)=>all.filter(x=>x.start<b&&x.end>a).map(x=>({...x,start:Math.max(a,x.start),end:Math.min(b,x.end)}));
 const rows=clip(+start,now),previous=clip(+prior,+start),summary=summarize(rows);
 const perspective=Object.fromEntries(Object.keys(rates).map(k=>[k,summarize(rows.filter(x=>x.action===k)).totalMs]));
 return {start:+start,end:now,rows,previousMs:summarize(previous).totalMs,perspective,...summary};
 }
 // Daily indicators use local calendar boundaries, including daylight-saving changes.
 function indicators(records,days,now=Date.now()){
 const r=periodData(records,days,now), daily=[];
 for(let d=new Date(r.start);+d<now;){const a=+d;d.setDate(d.getDate()+1);const b=Math.min(+d,now);const rows=r.rows.filter(x=>x.start<b&&x.end>a).map(x=>({...x,start:Math.max(a,x.start),end:Math.min(b,x.end)}));daily.push({start:a,ms:summarize(rows).totalMs});}
 const active=daily.filter(x=>x.ms>0).length, sorted=daily.filter(x=>x.ms>0).map(x=>x.ms).sort((a,b)=>a-b), mid=Math.floor(sorted.length/2);
 const timedTasks=records.filter(x=>x.page==='Fazer'&&x.completedAt>=r.start&&x.completedAt<=now&&taskTime(x,records.filter(y=>y.link===x.id),now)>0).length;
 return {...r,daily,active,meanActive:active?r.totalMs/active:null,medianActive:active?(sorted[mid]+sorted[Math.floor((sorted.length-1)/2)])/2:null,change:r.previousMs?(r.totalMs-r.previousMs)/r.previousMs:null,focusShare:r.totalMs?(r.perspective.Focar||0)/r.totalMs:null,timedTasks};
 }
 // Descriptive findings from completed local days only.
 function discoveries(records,days,now=Date.now()){
 const end=new Date(now);end.setHours(0,0,0,0);const start=new Date(end);start.setDate(start.getDate()-days);
 if(![7,30,90].includes(days))throw Error('Período inválido.');
 const all=sessions(records,now), daily=[];
 for(let d=new Date(start);d<end;){const a=+d;d.setDate(d.getDate()+1);const b=+d;const rows=all.filter(x=>x.start<b&&x.end>a).map(x=>({...x,start:Math.max(a,x.start),end:Math.min(b,x.end)}));const total=summarize(rows).totalMs;const focus=summarize(rows.filter(x=>x.action==='Focar')).totalMs;const habits=summarize(rows.filter(x=>x.action==='Habituar')).totalMs;daily.push({start:a,total,focus,habits});}
 const active=daily.filter(x=>x.total>0), findings=[];
 const half=Math.floor(days/2), early=daily.slice(0,half).filter(x=>x.total>0),late=daily.slice(-half).filter(x=>x.total>0),mean=xs=>xs.reduce((n,x)=>n+x.total,0)/xs.length;
 if(early.length>=3&&late.length>=3){const a=mean(early),b=mean(late);findings.push({kind:'trend',early:a,late:b,nEarly:early.length,nLate:late.length,change:(b-a)/a});}
 const pairs=active.filter(x=>x.focus>0&&x.habits>0);let correlation=null;
 if(pairs.length>=5){const a=pairs.reduce((n,x)=>n+x.focus,0)/pairs.length,b=pairs.reduce((n,x)=>n+x.habits,0)/pairs.length;let xx=0,yy=0,xy=0;for(const x of pairs){const u=x.focus-a,v=x.habits-b;xx+=u*u;yy+=v*v;xy+=u*v;}if(xx>0&&yy>0)correlation=Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy)));}
 return {days,active:active.length,findings,paired:pairs.length,correlation};
 }
 // Report totals use the same interval union as the temporal dashboard.
 function reportMetrics(records,days,now=Date.now()){
 const v=indicators(records,days,now), tags=new Map();
 for(const row of v.rows)for(const id of new Set(row.tagIds||[])){if(!tags.has(id))tags.set(id,[]);tags.get(id).push(row);}
 const tagTimes=[...tags].map(([id,rows])=>({id,ms:summarize(rows).totalMs})).sort((a,b)=>b.ms-a.ms);
 const untaggedMs=summarize(v.rows.filter(x=>!x.tagIds?.length)).totalMs;
 const completedEvents=records.filter(x=>x.page==='Agendar').reduce((n,x)=>n+eventHistory(x).filter(y=>{const end=y.intervals.at(-1)?.[1]??y.confirmedAt;return end>=v.start&&end<=now;}).length,0);
 return {...v,tagTimes,untaggedMs,completedEvents,findings:discoveries(records,days,now)};
 }
 const api={isDayHabit,habitGoal,habitDayReached,habitDayLog,recordHabitMark,habitProgress,habitProgressDay,actualInterval,taskInterval,checkHabitIntervals,restStats,dayTrend,dayComparison,dailyData,dayTimeline,reportMetrics,discoveries,indicators,periodData,launchHistory,launchComplete,validLaunch,eventHistory,eventComplete,validEvent,validFocusIntervals,focusIntervals,focusPause,taskTime,taskChange,rates,validate,sessions,summarize,summarizeDiary,timer,transition};if(typeof module!=='undefined')module.exports=api;else root.OrbitarTemporal=api;
})(globalThis);
