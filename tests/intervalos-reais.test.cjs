const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('../temporal.js');
const app=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const cut=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)+1));
const ts=s=>+new Date(s),now=ts('2026-12-16T12:00:00');
test('intervalo real em dias diferentes: total e divisão no Meu Dia',()=>{
 const [start,end]=T.actualInterval('2026-12-14T23:40','2026-12-15T00:20',now);
 a.equal(end-start,2400000);
 const r=T.taskInterval({id:'t',page:'Fazer'},start,end,now);
 a.deepEqual(r.gameIntervals,[[start,end]]);
 a.equal(T.dailyData([r],'2026-12-14',now).totalMs,1200000);
 a.equal(T.dailyData([r],'2026-12-15',now).totalMs,1200000);
 a.equal(T.reportMetrics([r],7,now).totalMs,2400000);
});
test('entrada inválida, futuro, data inexistente, término igual ou anterior e segundos',()=>{
 for(const [start,end] of [['','2026-12-15T12:00'],['2026-02-30T11:00','2026-12-15T12:00'],['2026-12-15T12:00','2026-12-15T12:00'],['2026-12-15T12:01','2026-12-15T12:00'],['2026-12-16T11:00','2026-12-16T12:01']])a.throws(()=>T.actualInterval(start,end,now));
 a.deepEqual(T.actualInterval('','2026-12-15T12:00',now,true),[null,ts('2026-12-15T12:00')]);
 a.deepEqual(T.actualInterval('2026-12-15T12:00:01','2026-12-15T12:00:02',now),[ts('2026-12-15T12:00:01'),ts('2026-12-15T12:00:02')]);
});
test('registro manual de tarefa preserva histórico e não aceita duplicação ou timer aberto',()=>{
 let r=T.taskInterval({id:'t',page:'Fazer',elapsed:1000},10000,20000,now);
 r=T.taskInterval(r,1000,2000,now);a.equal(r.elapsed,12000);a.equal(r.gameIntervals.length,2);
 a.throws(()=>T.taskInterval(r,15000,21000,now));a.throws(()=>T.taskInterval({...r,started:30000},30000,40000,now));a.throws(()=>T.taskInterval({...r,completedAt:50000},30000,40000,now));
 a.equal(T.taskTime(r,[],now),12000);
});
test('hábitos: verificação de sobreposição e exclusão de hábito negativo',()=>{
 const r={id:'h',page:'Habituar',kind:'positive',habitSessions:[{id:'old',day:'2026-12-14',start:1000,end:2000,method:'confirmed'}]};
 a.throws(()=>T.checkHabitIntervals(r,[[1500,2500]],now));a.throws(()=>T.checkHabitIntervals(r,[[now-10,now+10]],now));
 T.checkHabitIntervals(r,[[2000,3000]],now);
 a.equal(T.sessions([r],now).length,1);a.equal(T.sessions([{...r,kind:'negative'}],now).length,0);
});
test('agenda mantém horário programado distinto do realizado e não recompensa previsão',()=>{
 let r={id:'e',page:'Agendar',when:ts('2026-12-15T10:00'),eventEnd:ts('2026-12-15T11:00'),repeat:'daily',eventPlanned:60};
 a.equal(T.sessions([r],now).length,0);
 r=T.eventComplete(r,r.when,[[ts('2026-12-15T09:55'),ts('2026-12-15T10:15')]],'manual',now);
 a.ok(T.validEvent(JSON.parse(JSON.stringify(r))));
 a.equal(T.summarize(T.sessions([r],now)).totalMs,1200000);
 a.throws(()=>T.eventComplete(r,r.when,[[r.when,r.when+1000]],'manual',now));
});
test('lançamento sem início não gera tempo; complemento retroativo mantém legado',()=>{
 const l={id:'l',page:'Lançar',when:60000,minutes:0,launchSessions:[]};
 a.equal(T.sessions([l],now).length,0);
 let old={id:'l',page:'Lançar',when:120000,minutes:1,launchPlanned:10};
 old=T.launchComplete(old,'extra',[[200000,230000]],'manual',now);a.equal(old.minutes,1.5);a.ok(T.validLaunch(JSON.parse(JSON.stringify(old))));a.equal(T.launchHistory(old)[0].id,'legacy');
 a.throws(()=>T.launchComplete(old,'overlap',[[220000,240000]],'manual',now));
});
test('Dados não calculam desempenho contra estimativa',()=>{
 const r={id:'t',page:'Fazer',completedAt:now,taskPlanned:1,gameIntervals:[[now-3600000,now]]};
 const x=T.indicators([r],7,now);a.equal(x.timedTasks,1);a.equal(x.totalMs,3600000);a.equal(Object.hasOwn(x,'withinEstimate'),false);
 a.doesNotMatch(app,/Previsão \(minutos\)|Tempo manual \(minutos\)|Duração realizada \(minutos\)|Tarefas dentro da estimativa/);
});
test('commit de intervalos reais integra as cinco ações e XP sem duplicação e preserva pontuação na edição',()=>{
 const c=vm.createContext({OrbitarTemporal:T,state:{records:[],gameProfile:{enabled:true}},save:()=>true,renderTags(){},render(){},current:'Fazer'});
 vm.runInContext(cut('function gameCatalog(','function gameSettingsWindow(')+cut('function commit(r)','// Preserve historical'),c);
 const records=[
 T.taskInterval({id:'t',page:'Fazer',name:'t'},1000,3601000,now),
 {id:'h',page:'Habituar',kind:'positive',habitSessions:[{id:'h1',day:'2026-12-14',start:3601000,end:7201000,method:'manual'}]},
 T.eventComplete({id:'e',page:'Agendar',when:7201000},7201000,[[7201000,10801000]],'manual',now),
 {id:'l',page:'Lançar',when:14401000,minutes:60,launchSessions:[{id:'l1',method:'manual',intervals:[[10801000,14401000]]}]}
 ];
 for(const r of records)a.equal(c.commit(r),true);
 const x=T.summarize(T.sessions(records,now));a.equal(c.state.gameProfile.activityMs,x.totalMs);a.equal(c.state.gameProfile.xpUnits,x.xpUnits);
 c.commit({...records[0],name:'Outro nome'});a.equal(c.state.gameProfile.xpUnits,x.xpUnits);
 c.creditGameAction('Focar',1000,3601000,'focus');a.equal(c.state.gameProfile.activityMs,x.totalMs);a.equal(c.state.gameProfile.xpUnits,x.xpUnits+3600000*10);
});
test('falha de salvamento reverte registro e XP',()=>{
 const c=vm.createContext({OrbitarTemporal:T,state:{records:[],gameProfile:{enabled:true}},save:()=>false,renderTags(){},render(){},current:'Fazer'});
 vm.runInContext(cut('function gameCatalog(','function gameSettingsWindow(')+cut('function commit(r)','// Preserve historical'),c);
 const prev=c.state.gameProfile;a.equal(c.commit(T.taskInterval({id:'t',page:'Fazer'},1000,2000,now)),false);a.equal(c.state.records.length,0);a.equal(c.state.gameProfile,prev);
});
test('backup valida campos novos e antigos e preserva ligação com Agendar e créditos',()=>{
 const c=vm.createContext({OrbitarTemporal:T});
 vm.runInContext(cut('const palettes=','const menus=')+cut('function orbitStatusOptions(','function orbitRowStatus(')+cut('function validateMapear(','function dailyBackupName('),c);
 const event={id:'e',page:'Agendar',name:'Evento',tagIds:[],repeat:'none',when:1000,eventEnd:2000,eventPlanned:20,eventSessions:[{occurrence:1000,intervals:[[900,2100]],method:'manual'}]};
 const launch={id:'l',page:'Lançar',name:'Lançamento',tagIds:[],when:2100,minutes:1/60,progress:1,link:'e',launchSessions:[{id:'s',method:'manual',intervals:[[1100,2100]]}]};
 const habit={id:'h',page:'Habituar',name:'Hábito',tagIds:[],kind:'positive',goal:1,days:[1],habitPlanned:30,habitMethod:'confirmed',habitSessions:[{id:'old',day:'2026-12-14',start:1000,end:2000,method:'confirmed'}]};
 const task={id:'t',page:'Fazer',name:'Tarefa',tagIds:[],sub:[],taskPlanned:10,elapsed:1000,gameIntervals:[[1000,2000]]};
 const original={version:1,theme:'Original',dark:false,grade:15,tags:[],records:[event,launch,habit,task],gameProfile:{enabled:true,xp:42,activityMs:7200000,credits:[]}};
 const result=c.validateBackup(JSON.parse(JSON.stringify(original)));a.deepEqual(JSON.parse(JSON.stringify(result.records)),original.records);a.equal(result.gameProfile.xp,42);a.equal(result.gameProfile.activityMs,7200000);
 a.throws(()=>c.validateBackup({...original,records:[{...event,eventEnd:500}]}));
});
test('formulários de Lançar e Complementar usam intervalos e cálculo automático, sem inventar duração',()=>{
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.value='';this.textContent='';this.style={};this.classList={add(){},toggle(){}}}
  append(n){n.parentElement=this;this.children.push(n)}
  replaceChildren(){this.children=[]}
  setAttribute(){}
  showModal(){this.open=true}
  close(){this.open=false}
  get all(){return this.children.flatMap(n=>[n,...n.all])}
 }
 const dialog=new Element('dialog'),errors=[];
 const c=vm.createContext({document:{createElement:t=>new Element(t),getElementById:()=>dialog},OrbitarTemporal:T,crypto:require('node:crypto').webcrypto,state:{records:[],tags:[],gameProfile:{enabled:true}},renderTags(){},save:()=>true,render(){},current:'Lançar',alert:x=>errors.push(x),tagPicker:()=>()=>[]});
 vm.runInContext('const $=()=>document.getElementById("dialog");'+cut('function el(tag','function nextPalette(')+cut('function commit(r)','// Preserve historical')+cut('function field(host','function editor(page')+cut('function localDateTimeExact(','// Recorrências ancoradas')+cut('function launchComplement(','function launchControls(')+cut('function gameCatalog(','function gameSettingsWindow('),c);
 const input=label=>dialog.all.find(n=>n.tagName==='label'&&n.textContent===label).children[0],submit=()=>dialog.all.find(n=>n.tagName==='form').onsubmit({preventDefault(){}});
 c.extendedEditor('Lançar');input('Nome').value='Lançamento';input('Início (opcional)').value='2026-12-14T23:30';input('Término').value='2026-12-15T00:30';input('Término').oninput();a.ok(dialog.all.some(n=>n.textContent==='Duração: 01:00:00'));submit();
 let r=c.state.records[0];a.equal(r.minutes,60);a.equal(r.launchSessions.length,1);
 c.launchComplement(r);input('Início').value='2026-12-15T01:00';input('Término').value='2026-12-15T01:30';submit();r=c.state.records[0];a.equal(r.minutes,90);a.equal(r.launchSessions.length,2);a.equal(c.state.gameProfile.activityMs,5400000);
 c.extendedEditor('Lançar');input('Nome').value='Sem tempo';input('Término').value='2026-12-15T12:00';submit();const no=c.state.records.find(x=>x.name==='Sem tempo');a.equal(no.minutes,0);a.equal(no.launchSessions.length,0);a.equal(c.state.gameProfile.activityMs,5400000);a.equal(errors.length,0);
});
