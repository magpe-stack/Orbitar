const {test}=require('node:test'), a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require('../temporal.js'),app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
const h=(profile={enabled:true})=>{
 const c=vm.createContext({OrbitarTemporal:T,state:{records:[],gameProfile:profile},save:()=>true,refreshCommittedViews(){},showRecordSaveFailure(){}});
 vm.runInContext(cut('function gameCatalog(','function gameSettingsWindow(')+cut('function commit(r)','function recordActionConfirmation(')+'function recordActionConfirmation(){return ""}',c);
 return c;
};
const now=Date.now(),day=T.habitProgressDay({when:now}),task={id:'t',page:'Fazer',name:'T'};
test('tarefa sem tempo: XP único, reedição, reabertura e backup',()=>{
 const c=h();c.commit(task);a.equal(c.state.gameProfile.xp??0,0);
 c.commit({...task,completedAt:now});a.equal(c.state.gameProfile.xp,1);a.equal(c.state.gameProfile.activityMs,0);
 c.commit({...task,completedAt:now,name:'editada'});c.commit(task);c.state.gameProfile=c.validateGameProfile(JSON.parse(JSON.stringify(c.state.gameProfile)));
 c.commit({...task,completedAt:now+1});a.equal(c.state.gameProfile.xp,1);a.equal(c.gameProgress(c.state.gameProfile).earned,1);
});
test('lançamento, captura concluída e avaliação geram XP mas não horas',()=>{
 const c=h();c.commit({id:'l',page:'Lançar',when:now,minutes:0,launchSessions:[]});
 c.commit({id:'i',page:'Capturar',ideaStatus:'pending'});a.equal(c.state.gameProfile.xp,1);
 c.commit({id:'i',page:'Capturar',ideaStatus:'done'});c.commit({id:'i',page:'Capturar',ideaStatus:'inactive'});c.commit({id:'i',page:'Capturar',ideaStatus:'done'});
 c.commit({id:'a',page:'Avaliar',date:day});c.commit({id:'a',page:'Avaliar',date:day,energy:5});
 a.equal(c.state.gameProfile.xp,3);a.equal(c.state.gameProfile.activityMs,0);
});
test('hábitos sem tempo, negativos, sessões programadas e Dia sem meta',()=>{
 const c=h(),r={id:'h',page:'Habituar',kind:'negative',habitUntimed:true,goal:2,logs:{}};
 c.commit(r);let x=T.recordHabitMark(r,day,1,now,'m1');c.commit(x);a.equal(c.state.gameProfile.xp??0,0);
 x=T.recordHabitMark(x,day,2,now,'m2');c.commit(x);a.equal(c.state.gameProfile.xp,1);
 x=T.recordHabitMark(x,day,0,now,'m3');c.commit(x);x=T.recordHabitMark(x,day,2,now,'m4');c.commit(x);a.equal(c.state.gameProfile.xp,1);
 const free={id:'f',page:'Habituar',kind:'positive',habitPeriod:'Dia',habitUntimed:true,logs:{}};
 c.commit(free);let f=T.recordHabitMark(free,day,3,now,'f1');c.commit(f);f=T.recordHabitMark(f,day,5,now,'f2');c.commit(f);a.equal(c.state.gameProfile.xp,3);
 const scheduled={id:'s',page:'Habituar',kind:'positive',habitScheduleMode:'scheduled',habitUntimed:true,habitCompletions:[],logs:{}};
 c.commit(scheduled);const done={...scheduled,habitCompletions:[{key:day+':slot',day,slotId:'slot',completedAt:now}],logs:{[day]:1}};c.commit(done);c.commit(done);a.equal(c.state.gameProfile.xp,4);a.equal(c.state.gameProfile.activityMs,0);
});
test('Agendar sem duração confirma presença e não soma tempo',()=>{
 const c=h(),r={id:'e',page:'Agendar',name:'Evento',when:now-1000};c.commit(r);
 const completed=T.eventComplete(r,r.when,[],'confirmed',now);a.equal(T.validEvent(completed),true);c.commit(completed);c.commit(completed);
 a.equal(c.state.gameProfile.xp,1);a.equal(T.sessions([completed],now).length,0);a.equal(T.reportMetrics([completed],7,now).completedEvents,1);
 a.throws(()=>T.eventComplete(completed,r.when,[],'confirmed',now));a.throws(()=>T.eventComplete(r,r.when,[],'manual',now));a.throws(()=>T.eventComplete(r,now+1,[],'confirmed',now));
});
test('crédito temporal não ganha bônus desnecessário; duração curta completa 1 XP',()=>{
 const c=h();c.commit({...task,gameIntervals:[[now-3600000,now]],elapsed:3600000,completedAt:now});a.equal(c.state.gameProfile.xp,15);
 const short={id:'short',page:'Fazer',gameIntervals:[[now-3601000,now-3600000]],completedAt:now};c.commit(short);
 a.equal(c.state.gameProfile.xp,16);a.equal(c.state.gameProfile.activityMs,3601000);
});
test('jogo desativado e falha de persistência não concedem XP',()=>{
 const c=h({enabled:false});c.commit({...task,completedAt:now});a.equal(c.state.gameProfile.xp??0,0);
 const d=h();d.save=()=>false;const prev=d.state.gameProfile;a.equal(d.commit({...task,completedAt:now}),false);a.equal(d.state.gameProfile,prev);a.equal(d.state.records.length,0);
});
test('Focar concluído muito curto complementa XP, sem premiar pausa ou sessão vazia',()=>{
 const c=h();let count=0;c.crypto={randomUUID:()=>String(++count)};c.recoverFocus=()=>({next:{phase:'rest'}});c.ambient=()=>{};
 vm.runInContext(app.split('\n').find(x=>x.startsWith('function finishFocus(')),c);
 const focus={phase:'focus',name:'Foco',work:1,segmentStart:now-1000,end:now,intervals:[]};
 c.finishFocus(focus,true,now);a.equal(c.state.gameProfile.xp,1);a.equal(c.state.gameProfile.activityMs,1000);
 c.finishFocus({...focus,segmentStart:now},true,now);a.equal(c.state.gameProfile.xp,1);a.equal(c.state.records.length,1);
 c.finishFocus({phase:'rest',name:'Descanso',rest:1,segmentStart:now-1000,end:now,intervals:[]},true,now);a.equal(c.state.gameProfile.xp,1);
});
test('Meu Dia conserva horário da presença sem inventar duração',()=>{
 const r=T.eventComplete({id:'e',page:'Agendar',name:'Evento',when:now-1000},now-1000,[],'confirmed',now);
 const rows=T.dayTimeline([r],day,now);
 a.equal(rows.length,1);a.equal(rows[0].at,now);a.equal(rows[0].durationMs,null);
});
