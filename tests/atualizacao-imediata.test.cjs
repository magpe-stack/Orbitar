'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('../temporal.js');
const app=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const cut=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)+1));
const now=+new Date('2026-12-15T12:00:00');
const start=now-3600000;
const task={id:'t',page:'Fazer',name:'Tarefa',tagIds:['x'],sub:[]};
const task2={id:'t2',page:'Fazer',name:'Segunda tarefa',tagIds:[],sub:[]};
function setup({records=[task,task2],saveOK=true,page='Fazer',tag='',modal=false,focused=false,liveView=false,renderError=false}={}){
 let saves=0,renders=0,refreshes=0,tagRefreshes=0,persisted=null;
 const ui={modal,focused,renderError};
 const status={textContent:''};
 const workspace={contains:()=>true,querySelector:q=>q==='.data-panel'&&liveView?{refreshRecords(){refreshes++}}:null,querySelectorAll:()=>[]};
 const c=vm.createContext({OrbitarTemporal:T,crypto:require('node:crypto').webcrypto,state:{records:structuredClone(records),gameProfile:{enabled:true}},current:page,activeTag:tag,document:{querySelector:q=>q==='dialog[open]'&&ui.modal?{}:null,getElementById:id=>id==='workspace'?workspace:null,get activeElement(){return {matches:()=>ui.focused}}},$:id=>id==='status'?status:null,save(){saves++;if(!saveOK)return false;persisted=JSON.parse(JSON.stringify(c.state));return true;},renderTags(){tagRefreshes++},render(){renders++;if(ui.renderError)throw Error('render failure')},ambient(){},validateActionPrefs:()=>({showDone:true})});
 vm.runInContext(cut('function commit(r)','// Preserve historical')+cut('function gameCatalog(','function gameSettingsWindow(')+cut('function recoverFocus(','// Descanso automático'),c);
 return {c,ui,status,get saves(){return saves},get renders(){return renders},get refreshes(){return refreshes},get persisted(){return persisted},get tagRefreshes(){return tagRefreshes}};
}
test('salvamento direto atualiza a ficha no mesmo evento, preserva sua posição e sincroniza o estado persistido',()=>{
 const h=setup(),r={...task,name:'Alterada'};
 a.equal(h.c.commit(r),true);a.equal(h.saves,1);a.equal(h.renders,1);a.equal(h.tagRefreshes,1);
 a.equal(h.persisted.records[0].name,'Alterada');a.deepEqual(Array.from(h.c.state.records,r=>r.id),['t','t2']);a.equal(h.status.textContent,'Registro salvo.');
});
test('registro salvo não desaparece sob filtro de etiquetas incompatível',()=>{
 const h=setup({tag:'x'});a.equal(h.c.commit({...task,tagIds:['y']}),true);
 a.equal(h.c.activeTag,'');a.equal(h.renders,1);a.match(h.status.textContent,/Filtro de etiquetas removido/);a.deepEqual(h.persisted.records[0].tagIds,['y']);
});
test('falha real de gravação reverte alteração e XP sem anunciar salvamento',()=>{
 const h=setup({saveOK:false});const before=JSON.stringify(h.c.state);
 a.equal(h.c.commit(T.taskInterval(task,start,now,now)),false);a.equal(JSON.stringify(h.c.state),before);a.equal(h.renders,0);a.equal(h.persisted,null);a.doesNotMatch(h.status.textContent,/Registro salvo/);
});
test('falha de desenho após gravação não repete transação nem crédito de XP',()=>{
 const h=setup({renderError:true});const r=T.taskInterval(task,start,now,now);
 a.equal(h.c.commit(r),true);a.equal(h.saves,1);const xp=h.c.state.gameProfile.xpUnits;a.ok(xp>0);a.equal(h.c.pendingRecordRefresh,true);
 h.ui.renderError=false;h.c.flushRecordRefresh();a.equal(h.c.pendingRecordRefresh,false);a.equal(h.saves,1);a.equal(h.c.state.gameProfile.xpUnits,xp);a.equal(h.renders,2);
});
test('Focar encerrado em segundo plano atualiza Fazer e os dados temporais sem recarregar',()=>{
 const h=setup({page:'Fazer'}),f={phase:'focus',name:'Foco associado',link:'t',work:60,rest:5,end:now,segmentStart:start,intervals:[],paused:false};h.c.state.focus=f;
 h.c.finishFocus(f,false,now);a.equal(h.renders,1);a.equal(h.saves,1);a.equal(h.persisted.records.length,3);
 a.equal(T.taskTime(task,h.c.state.records.filter(r=>r.link==='t'),now),3600000);a.equal(h.c.state.gameProfile.activityMs,3600000);
});
test('foco concluído durante edição não destrói formulário nem repete o crédito; atualiza ao fechar',()=>{
 const h=setup({page:'Fazer',modal:true}),f={phase:'focus',name:'Foco',link:'t',work:60,rest:5,end:now,segmentStart:start,intervals:[],paused:false};h.c.state.focus=f;
 h.c.finishFocus(f,false,now);a.equal(h.saves,1);a.equal(h.renders,0);a.equal(h.c.pendingRecordRefresh,true);h.c.flushRecordRefresh();a.equal(h.renders,0);
 h.ui.modal=false;h.ui.focused=true;h.c.flushRecordRefresh();a.equal(h.renders,0);
 h.ui.focused=false;h.c.flushRecordRefresh();a.equal(h.renders,1);a.equal(h.saves,1);a.equal(h.c.state.gameProfile.activityMs,3600000);
});
test('Dados utiliza atualizador do painel já aberto, não reinicia seu filtro ou a página',()=>{
 const h=setup({page:'Meu Dia',liveView:true});h.c.refreshCommittedViews({background:true});
 a.equal(h.refreshes,1);a.equal(h.renders,0);a.equal(h.saves,0);
});
test('dia e ocorrência selecionados sobrevivem à recriação da ficha; timer prevalece',()=>{
 const h=setup();function date(value){return {value,max:'2026-12-15',addEventListener(name,fn){this[name]=fn}}}
 const first=date('2026-12-15');h.c.trackRecordView(first,'habit-free:h');first.value='2026-12-12';first.change();
 const redraw=date('2026-12-15');h.c.trackRecordView(redraw,'habit-free:h');a.equal(redraw.value,'2026-12-12');
 const locked=date('2026-12-13');h.c.trackRecordView(locked,'habit-free:h',true);a.equal(locked.value,'2026-12-13');
 first.value='2026-12-16';first.change();const invalid=date('2026-12-15');h.c.trackRecordView(invalid,'habit-free:h');a.equal(invalid.value,'2026-12-15');
});
test('sincronização entre janelas adota registro salvo somente sem conflitos, sem regravar ou duplicar XP',()=>{
 const h=setup();const old={version:1,theme:'Original',records:[task],gameProfile:{xp:1},analytics:{}};
 const next={...old,records:[{...task,name:'Salva externamente'}],gameProfile:{xp:2}};
 h.c.state=structuredClone(old);h.c.storageBaseline=JSON.stringify(old);h.c.storageInvalid=false;
 h.c.validateBackup=x=>structuredClone(x);h.c.validateAnalytics=x=>x;h.c.validateGameProfile=x=>x;
 let raw=JSON.stringify(next);h.c.localStorage={getItem:()=>raw};
 a.equal(h.c.syncExternalRecords(raw),true);a.equal(h.c.state.records[0].name,'Salva externamente');a.equal(h.c.state.gameProfile.xp,2);a.equal(h.saves,0);a.equal(h.c.storageBaseline,raw);a.equal(h.renders,1);
 const conflicting={...next,records:[{...task,name:'Outra'}]};raw=JSON.stringify(conflicting);h.c.state.records[0].name='Rascunho divergente';
 a.equal(h.c.syncExternalRecords(raw),false);a.equal(h.c.state.records[0].name,'Rascunho divergente');
 h.c.state=structuredClone(next);raw=JSON.stringify({...conflicting,theme:'Jade'});a.equal(h.c.syncExternalRecords(raw),false);a.equal(h.c.state.theme,'Original');
 raw=JSON.stringify(conflicting);h.ui.modal=true;a.equal(h.c.syncExternalRecords(raw),false);a.equal(h.c.pendingExternalRecords,raw);h.ui.modal=false;h.c.flushExternalRecords();a.equal(h.c.state.records[0].name,'Outra');a.equal(h.saves,0);
});
test('Meu Dia recalcula a tabela real mantendo o dia selecionado e o intervalo consolidado',()=>{
 class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.value='';this.textContent='';this.classList={add(){},toggle(){}}}
  append(n){n.parentElement=this;this.children.push(n)}
  replaceChildren(){this.children=[]}
  setAttribute(){}
  addEventListener(){}
  get all(){return this.children.flatMap(n=>[n,...n.all])}
 }
 const panel=new Node('section'),k='2026-12-15';
 const c=vm.createContext({document:{createElement:t=>new Node(t)},OrbitarTemporal:T,state:{records:[],analytics:{enabled:false}},orbitHistory:()=>[],openOrbitalControl(){},openTagSelector(){}});
 vm.runInContext(cut('function validatePreferences(','function preferencesSettings(')+cut('function el(tag','function nextPalette(')+cut('function day(t=','function actualRange(')+cut('function duration(','function editor(page')+cut('function renderMyDay(','function printDataReport('),c);
 c.renderMyDay(panel);
 const input=panel.all.find(n=>n.type==='date');input.value=k;input.onchange();
 a.ok(panel.all.some(n=>n.textContent==='Nenhuma atividade registrada neste dia.'));
 c.state.records=[{id:'f',page:'Focar',name:'Foco novo',tagIds:[],finished:now,elapsed:3600000,focusIntervals:[[start,now]]}];
 panel.refreshRecords();a.equal(input.value,k);a.equal(panel.all.find(n=>n.type==='date'),input);
 a.ok(panel.all.some(n=>n.textContent==='Focar · Foco novo'));a.ok(panel.all.some(n=>n.className==='myday-total'&&n.textContent==='01:00:00'));
});
test('Habituar confirma sessão em página posterior sem voltar às duas primeiras sessões',()=>{
 class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.value='';this.textContent='';this.style={};this.classList={add(){},toggle(){}}}
  append(n){this.children.push(n);n.parentElement=this}
  replaceChildren(){this.children=[]}
  setAttribute(){}
  get all(){return this.children.flatMap(n=>[n,...n.all])}
 }
 const root=new Node('article'),status={textContent:''},k='2026-12-15';
 const habit={id:'habit',page:'Habituar',name:'Hábito',kind:'positive',habitScheduleMode:'scheduled',habitUntimed:true,goal:3,days:[0,1,2,3,4,5,6],habitSlots:[{id:'a',time:'06:00',period:'Manhã'},{id:'b',time:'12:00',period:'Tarde'},{id:'c',time:'18:00',period:'Noite'}],tagIds:[]};
 const errors=[];
 const c=vm.createContext({document:{createElement:t=>new Node(t)},OrbitarTemporal:T,state:{records:[habit],gameProfile:{enabled:false}},current:'Habituar',save:()=>true,renderTags(){},$:id=>id==='status'?status:null,alert:msg=>errors.push(msg),render(){root.replaceChildren();c.renderScheduledHabit(root,c.state.records[0],k)}});
 vm.runInContext(cut('function validatePreferences(','function preferencesSettings(')+cut('function el(tag','function nextPalette(')+cut('function commit(r)','// Preserve historical')+cut('function gameCatalog(','function gameSettingsWindow(')+cut('function renderScheduledHabit(','function renderHabitTime('),c);
 c.renderScheduledHabit(root,habit,k);
 root.all.find(n=>n.tagName==='button'&&n.textContent==='Próximo').onclick();
 a.ok(root.all.some(n=>n.textContent==='18:00 · Noite · Pendente'));
 root.all.find(n=>n.tagName==='button'&&n.textContent==='Concluir').onclick();
 a.equal(errors.length,0);a.ok(root.all.some(n=>n.textContent==='18:00 · Noite · Concluído'));a.ok(root.all.some(n=>n.textContent==='2 / 2'));
 a.equal(c.state.records[0].habitCompletions[0].slotId,'c');
});
