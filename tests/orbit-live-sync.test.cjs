'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),T=require('../temporal.js');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
const now=Date.now(),task={id:'task',page:'Fazer',name:'Trabalho',tagIds:[],sub:[],date:''};
function boot(input){
 const status={textContent:''};let raw=JSON.stringify(input);
 const c=vm.createContext({$:()=>status,localStorage:{getItem:()=>raw,setItem:(k,v)=>raw=v},OrbitarTemporal:T,OrbitarCronografadora:require('../cronografadora.js'),OrbitarOrcadora:require('../orcadora.js'),OrbitarMemorizadora:require('../memorizadora.js'),OrbitarConversora:require('../conversora.js'),OrbitarPeriodizadora:require('../periodizadora.js'),TextEncoder,TextDecoder,atob,btoa});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../orbit/vault.js'),'utf8'),c);
 // Deliberately evaluate initialization BEFORE the later lexical declarations, as app.js does.
 vm.runInContext(cut('const palettes=','// Same-origin bridge')+'\n'+cut('function orbitStatusOptions(','function orbitRowStatus(')+'\n'+cut('function validateMapear(','function dailyBackupName(')+'\n'+cut('function save(','function el(tag')+'\nglobalThis.getState=()=>state;globalThis.isInvalid=()=>storageInvalid;',c);
 return {c,status,get raw(){return raw}};
}
const base=()=>({version:1,theme:'Original',dark:false,grade:15,tags:[],records:[{...task,started:now-1000}],gameProfile:{enabled:true,credits:[{key:'previous',start:now-10000,end:now-5000,rate:15}],activityMs:5000,xpUnits:75000}});
test('abertura depois de atualização preserva registros e XP mesmo com créditos existentes',()=>{
 const input=base(),h=boot(input);assert.equal(h.c.isInvalid(),false);assert.equal(h.c.getState().records[0].started,input.records[0].started);assert.equal(h.c.getState().gameProfile.credits[0].rate,15);assert.equal(h.status.textContent,'');assert.equal(h.c.save(),true);
 const again=boot(JSON.parse(h.raw));assert.equal(again.c.isInvalid(),false);assert.equal(again.c.getState().records.length,1);assert.equal(again.c.getState().gameProfile.xpUnits,75000);
});
test('preferência de velocidade orbital: backup e reinício preservam zero e 100; backup anterior recebe padrão',()=>{
 const legacy=boot(base());assert.equal(legacy.c.isInvalid(),false);assert.equal(legacy.c.getState().preferences.gravitySpeed,5);
 for(const gravitySpeed of [0,5,25,100,47]){
  const data=base();data.preferences={gravitySpeed};
  const h=boot(data);assert.equal(h.c.isInvalid(),false);assert.equal(h.c.getState().preferences.gravitySpeed,gravitySpeed);assert.equal(h.c.save(),true);
  const restored=boot(JSON.parse(h.raw));assert.equal(restored.c.isInvalid(),false);assert.equal(restored.c.getState().preferences.gravitySpeed,gravitySpeed);
  assert.equal(restored.c.getState().gameProfile.xpUnits,data.gameProfile.xpUnits);
 }
});
test('cofre armazenado continua intacto, sem exigir importação de arquivo',()=>{
 const input=base();input.orbitVault={version:1,iterations:600000,salt:btoa('s'.repeat(16)),iv:btoa('i'.repeat(12)),data:btoa('d'.repeat(32))};
 const h=boot(input);assert.equal(h.c.isInvalid(),false);assert.deepEqual(JSON.parse(JSON.stringify(h.c.getState().orbitVault)),input.orbitVault);assert.equal(h.c.getState().records.length,1);
});
test('dados realmente inválidos permanecem protegidos contra sobrescrita',()=>{
 const input=base();input.records[0].sub='inválido';const h=boot(input);assert.equal(h.c.isInvalid(),true);assert.equal(h.c.save(),false);assert.deepEqual(JSON.parse(h.raw),input);
});
class Node{
 constructor(tag,text=''){this.tagName=tag;this.textContent=text;this.children=[];this.dataset={};this.attributes={};this.style={};this.hidden=false;this.value='';this.selectedIndex=0;this.className='';this.isConnected=true;this.listeners={};this.open=false;
 this.classList={contains:k=>this.className.split(/\s+/).includes(k),toggle:(k,on)=>{const names=new Set(this.className.split(/\s+/).filter(Boolean));if(on)names.add(k);else names.delete(k);this.className=[...names].join(' ');},add:k=>this.classList.toggle(k,true)}}
 append(n){if(typeof n==='string')return;n.parentElement=this;this.children.push(n)}
 replaceChildren(){this.children=[]}
 setAttribute(k,v){this.attributes[k]=String(v)}
 removeAttribute(k){delete this.attributes[k]}
 addEventListener(k,fn){this.listeners[k]=fn}
 showModal(){this.open=true}
 close(){this.open=false;this.listeners.close?.()}
 getBoundingClientRect(){return {width:100,height:100}}
 getComputedTextLength(){return 20}
 get descendants(){return this.children.flatMap(n=>[n,...n.descendants])}
 querySelectorAll(s){if(s==='#orbit-core stop')return this.descendants.filter(n=>n.tagName==='stop');if(s==='.orbit-signal i')return this.descendants.filter(n=>n.tagName==='i'&&n.parentElement.classList.contains('orbit-signal'));if(s.startsWith('.'))return this.descendants.filter(n=>n.classList.contains(s.slice(1)));return this.descendants.filter(n=>n.tagName===s)}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 set innerHTML(v){if(this.tagName!=='svg')return;
 const add=(tag,cls,parent=this)=>{const n=new Node(tag);n.className=cls;parent.append(n);return n};
 for(let i=0;i<3;i++)add('stop','');for(const cls of ['orbit-marks','orbit-arm','orbit-trail'])add('g',cls);
 const id=add('g','orbit-identity');add('image','',id);add('text','orbit-id-initial',id);add('text','orbit-you',id);
 }
}
function liveHarness(){
 const host=new Node('main'),jobs=[];let raw=null,writeCount=0,clock=now;
 class Clock extends Date{constructor(...args){super(...(args.length?args:[clock]))}static now(){return clock}}
 const ctx=vm.createContext({Date:Clock,document:{createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t)},$:()=>({textContent:''}),queueMicrotask:fn=>jobs.push(fn),localStorage:{getItem:()=>raw,setItem:(k,v)=>{raw=v;writeCount++}},state:{records:[],tags:[],preferences:{},gameProfile:{enabled:false}},storageBaseline:null,storageInvalid:false,current:'Orbitar',pages:['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'],OrbitarTemporal:T,regionalNativeInput(){},regionalDate:t=>typeof t==='string'?t:new Date(t).toISOString().slice(0,10),regionalTime:t=>new Date(t).toISOString().slice(11,16),duration:String,setupOrbitWindow(){},orbitClick(){},orbitDisplayName:v=>v||'Você',orbitCoreColor:()=>({label:'Tema',color:''}),refreshCommittedViews(){},showRecordSaveFailure(){},creditGameAction(){},openOrbitalControl(){},crypto:require('node:crypto').webcrypto});
 vm.runInContext(cut('function save(','function nextPalette(')+cut('function orbitClamp(','function orbitClick(')+cut('function captureStatus(','// Estado exclusivamente visual,')+cut('function renderOrbit(','// Módulos operacionais')+cut('function commit(r)','// Refresh is a presentation')+cut('function occurrence(','function agendaTick')+'\n'+src.match(/function day\(.*\}/)[0],ctx);
 ctx.renderOrbit(host);
 const cards=()=>host.descendants.filter(n=>n.classList.contains('orbit-entry'));
 const statuses=()=>Object.fromEntries(cards().map(n=>[n.dataset.orbitId,n.querySelector('.orbit-status-dot').dataset.state]));
 const flush=()=>{while(jobs.length)jobs.shift()()};
 const filterDialog=()=>host.descendants.find(n=>n.classList.contains('orbit-filter-dialog'));
 const openFilters=()=>host.descendants.find(n=>n.classList.contains('orbit-filter-launch')).onclick();
 const filterButton=(name,group=null)=>{const box=group?filterDialog().descendants.find(n=>n.dataset.filterStep===group):filterDialog();return box.descendants.find(n=>n.tagName==='button'&&n.textContent===name)};
 const applyFilters=()=>filterButton('Aplicar filtros').onclick();
 const closeFilters=()=>filterDialog().descendants.find(n=>n.classList.contains('orbit-filter-close')).onclick();
 const filterChecks=group=>filterDialog().descendants.find(n=>n.dataset.filterStep===group).descendants.filter(n=>n.tagName==='input');
 return {ctx,host,statuses,flush,filterDialog,openFilters,filterButton,applyFilters,closeFilters,filterChecks,advance:ms=>clock+=ms,get writes(){return writeCount},get raw(){return raw}};
}
test('criar, iniciar, pausar, retomar, concluir e reabrir uma tarefa atualiza o cartão real, sem recarga nem importação',()=>{
 const h=liveHarness(),c=h.ctx;
 assert.deepEqual(h.statuses(),{});assert.equal(c.commit(task),true);h.flush();assert.deepEqual(h.statuses(),{task:'pending'});
 for(const [event,expected] of [['start','running'],['pause','paused'],['start','running'],['complete','done'],['reopen','pending']]){
  h.advance(1000);const r=T.taskChange(c.state.records[0],event,c.Date.now());assert.equal(c.commit(r),true);h.flush();assert.deepEqual(h.statuses(),{task:expected});
 }
 assert.equal(h.writes,6);assert.equal(JSON.parse(h.raw).records.length,1);
});
test('todas as sete áreas surgem no mesmo painel e status manuais/cronômetros são sincronizados',()=>{
 const h=liveHarness(),c=h.ctx,day=c.day();
 for(const r of [task,{id:'h',page:'Habituar',name:'Hábito',tagIds:[],days:[0,1,2,3,4,5,6],goal:1,kind:'positive'},{id:'f',page:'Focar',name:'Foco',tagIds:[],finished:now,elapsed:1000},{id:'a',page:'Agendar',name:'Agenda',tagIds:[],when:now+60000,repeat:'none'},{id:'l',page:'Lançar',name:'Lançamento',tagIds:[],when:now,minutes:0,progress:0},{id:'c',page:'Capturar',name:'Ideia',tagIds:[],ideaStatus:'pending'},{id:'v',page:'Avaliar',name:'Avaliação',tagIds:[],date:day,energy:3,mood:3}]){
  assert.equal(c.commit(r),true);
 }
 h.flush();assert.equal(Object.keys(h.statuses()).length,7);
 const capture=c.state.records.find(r=>r.id==='c');c.commit({...capture,ideaStatus:'running'});h.flush();assert.equal(h.statuses().c,'running');
 const habit=c.state.records.find(r=>r.id==='h');c.commit({...habit,habitTimer:{status:'running'}});h.flush();assert.equal(h.statuses().h,'running');
 c.state.focus={name:'Foco ativo',phase:'focus'};c.save();h.flush();assert.equal(h.statuses()['@live-focus'],'running');
 c.state.focus={...c.state.focus,paused:true};c.save();h.flush();assert.equal(h.statuses()['@live-focus'],'paused');
 c.state.focus=null;c.save();h.flush();assert.equal(h.statuses()['@live-focus'],undefined);
 c.state.records=c.state.records.filter(r=>r.id!=='c');c.save();h.flush();assert.equal(h.statuses().c,undefined);
});
test('visão temporal também atualiza com todos os estados habilitados e respeita conflitos de gravação',()=>{
 const h=liveHarness(),c=h.ctx;
 h.host.descendants.find(n=>n.tagName==='button'&&n.textContent==='Hoje').onclick();
 assert.equal(c.commit(task),true);h.flush();assert.equal(h.statuses().task,'pending');
 c.commit({...task,started:now});h.flush();assert.equal(h.statuses().task,'running');
 c.localStorage.setItem=()=>{throw Error('quota')};assert.equal(c.commit({...task,completedAt:now}),false);h.flush();assert.equal(h.statuses().task,'running');
});
test('Limpar restaura a visão geral sem filtros ocultando ações',()=>{
 const h=liveHarness(),c=h.ctx;c.commit(task);h.flush();
 h.openFilters();h.filterButton('Limpar seleção','statuses').onclick();assert.equal(h.statuses().task,'pending');h.applyFilters();h.flush();assert.deepEqual(h.statuses(),{});
 h.openFilters();h.filterButton('Limpar filtros').onclick();assert.deepEqual(h.statuses(),{});h.applyFilters();h.flush();assert.equal(h.statuses().task,'pending');
});

test('Abrir todos e Fechar todos atuam só nos cartões filtrados, preservando semáforos e expansão no redesenho',()=>{
 const h=liveHarness(),c=h.ctx,card=id=>h.host.descendants.find(n=>n.classList.contains('orbit-entry')&&n.dataset.orbitId===id);
 const button=name=>h.host.descendants.find(n=>n.tagName==='button'&&n.textContent===name);
 assert.equal(button('Abrir todos').disabled,true);
 c.commit(task);c.commit({id:'capture',page:'Capturar',name:'Ideia',tagIds:[],ideaStatus:'done',capturedAt:now});h.flush();
 const writes=h.writes;
 assert.equal(button('Abrir todos').disabled,false);
 button('Abrir todos').onclick();assert.equal(card('task').dataset.expanded,'true');assert.equal(card('capture').dataset.expanded,'true');
 assert.equal(h.statuses().task,'pending');assert.equal(h.statuses().capture,'done');assert.equal(h.writes,writes);
 // Deseleciona Capturar via o filtro de ações.
 h.openFilters();const checks=h.filterChecks('actions'),check=checks[c.pages.indexOf('Capturar')];
 assert.ok(check);check.checked=false;assert.ok(card('capture'));h.applyFilters();
 assert.ok(card('task'));assert.equal(card('capture'),undefined);assert.equal(card('task').dataset.expanded,'true');
 button('Fechar todos').onclick();assert.equal(card('task').dataset.expanded,'false');
 h.openFilters();check.checked=true;h.applyFilters();
 assert.equal(card('task').dataset.expanded,'false');assert.equal(card('capture').dataset.expanded,'true');
 button('Fechar todos').onclick();assert.equal(card('capture').dataset.expanded,'false');
});

test('ficha privada salva entra imediatamente no painel, muda o semáforo e respeita filtro sem recarregar',async()=>{
 const h=liveHarness(),c=h.ctx,M=require('../ressignificar/model.js'),V=require('../ressignificar/vault.js');
 c.OrbitarRessignificarModel=M;c.OrbitarRessignificarVault=V;
 const d=M.empty(),card=M.createCard(now);card.title='Privado não exibido';card.phrase='Texto secreto';d.cards.push(card);
 const opened=await V.create(d,'1234');
 let e=opened.envelope;
 async function persist(){c.state.ressignificarVault=e;c.state.ressignificarOrbital=M.orbitalIndex(d,e);assert.equal(c.save(true),true);h.flush();}
 await persist();assert.equal(h.statuses()[card.id],'pending');assert.doesNotMatch(h.host.descendants.map(n=>n.textContent).join(' '),/Privado não exibido|Texto secreto/);
 for(const [kind,status] of [['start','running'],['pause','paused'],['start','running'],['complete','done']]){
  // Use the real domain transition and a newly sealed envelope each time.
  M.changeReflection(d,card.id,kind,{now:Date.now()});e=await V.seal(d,opened.token);await persist();assert.equal(h.statuses()[card.id],status);
 }
 h.openFilters();const checks=h.filterChecks('actions');
 checks.at(-1).checked=false;assert.equal(h.statuses()[card.id],'done');h.applyFilters();assert.equal(h.statuses()[card.id],undefined);
 h.openFilters();checks.at(-1).checked=true;h.applyFilters();assert.equal(h.statuses()[card.id],'done');
 d.cards=[];e=await V.seal(d,opened.token);await persist();assert.equal(h.statuses()[card.id],undefined);V.close(opened.token);
});

test('rascunho modal sobrevive à atualização ao vivo, descarta ao fechar, aplica uma vez e preserva os filtros em falha de gravação',()=>{
 const h=liveHarness(),c=h.ctx;c.commit(task);h.flush();
 h.openFilters();assert.equal(h.filterDialog().open,true);
 const checks=h.filterChecks('actions'),statuses=h.filterChecks('statuses');assert.equal(checks.length,8);assert.equal(statuses.length,7);
 const writes=h.writes;checks[0].checked=false;h.filterButton('Limpar seleção','statuses').onclick();
 c.commit({...task,name:'Trabalho atualizado'});h.flush();
 assert.equal(checks[0].checked,false);assert.equal(statuses.every(x=>!x.checked),true);assert.equal(h.statuses().task,'pending');
 h.closeFilters();assert.equal(h.filterDialog().open,false);h.openFilters();assert.ok(checks.every(x=>x.checked));assert.ok(statuses.every(x=>x.checked));
 h.filterButton('Limpar seleção','statuses').onclick();const stored=h.raw;
 c.localStorage.setItem=()=>{throw Error('quota')};h.applyFilters();assert.equal(h.filterDialog().open,true);assert.equal(h.raw,stored);assert.equal(h.statuses().task,'pending');assert.match(h.filterDialog().descendants.find(n=>n.classList.contains('orbit-filter-error')).textContent,/Não foi possível/);
 h.closeFilters();h.openFilters();assert.ok(statuses.every(x=>x.checked));assert.equal(h.writes,writes+1);
});
test('período personalizado, etiqueta e contadores integram o mesmo rascunho; erro não fecha a janela',()=>{
 const h=liveHarness(),c=h.ctx;c.state.tags=[{id:'t',name:'Trabalho'}];c.commit({...task,tagIds:['t']});h.flush();
 c.commit({...task,id:'other',tagIds:[]});h.flush();
 const bar=h.host.descendants.find(n=>n.classList.contains('orbit-filter-summary'));assert.equal(bar.textContent,'30 dias · 8 ações · 7 status');
 h.openFilters();
 const dlg=h.filterDialog(),opts=dlg.descendants.find(n=>n.classList.contains('orbit-filter-fields')),period=opts.descendants.filter(n=>n.tagName==='select')[0],dates=opts.descendants.filter(n=>n.tagName==='input');
 period.value='custom';period.onchange();assert.ok(dates.every(n=>!n.parentElement.hidden));dates[0].value='2030-12-01';dates[1].value='2030-01-01';h.applyFilters();assert.equal(dlg.open,true);assert.equal(bar.textContent,'30 dias · 8 ações · 7 status');
 c.openTagSelector=(current,done,single)=>{assert.equal(single,true);assert.deepEqual(Array.from(current),[]);done(['t'])};
 dlg.descendants.find(n=>n.classList.contains('orbit-tag-filter')).onclick();
 period.value='30';period.onchange();h.applyFilters();assert.equal(dlg.open,false);assert.equal(bar.textContent,'30 dias · 8 ações · 7 status · Trabalho');assert.deepEqual(h.statuses(),{task:'pending'});
 h.openFilters();h.filterButton('Limpar filtros').onclick();h.applyFilters();assert.equal(bar.textContent,'30 dias · 8 ações · 7 status');assert.equal(h.statuses().other,'pending');
});

test('painel orbital recolhe controles e lista, mantém contagem viva e preserva expansão dos cartões',()=>{
 const h=liveHarness(),c=h.ctx;
 const panel=()=>h.host.descendants.find(n=>n.classList.contains('orbit-history'));
 const body=()=>panel().querySelector('.orbit-history-body');
 const toggle=()=>panel().querySelector('.orbit-history-toggle');
 const count=()=>panel().querySelector('.orbit-history-count');
 const card=id=>h.host.descendants.find(n=>n.classList.contains('orbit-entry')&&n.dataset.orbitId===id);
 c.commit(task);h.flush();assert.equal(body().hidden,false);assert.equal(toggle().attributes['aria-expanded'],'true');assert.equal(count().hidden,true);
 panel().descendants.find(n=>n.tagName==='button'&&n.textContent==='Abrir todos').onclick();assert.equal(card('task').dataset.expanded,'true');
 const writes=h.writes,raw=h.raw;
 toggle().onclick();assert.equal(body().hidden,true);assert.equal(toggle().attributes['aria-expanded'],'false');assert.equal(count().hidden,false);assert.equal(count().textContent,'1 de 1 ação');assert.equal(h.writes,writes);assert.equal(h.raw,raw);
 c.commit({...task,id:'second',name:'Outra tarefa'});h.flush();assert.equal(body().hidden,true);assert.equal(count().textContent,'2 de 2 ações');assert.equal(card('task').dataset.expanded,'true');assert.equal(h.statuses().second,'pending');
 h.openFilters();h.filterButton('Limpar seleção','statuses').onclick();h.applyFilters();h.flush();assert.equal(body().hidden,true);assert.equal(count().textContent,'0 de 2 ações');
 h.openFilters();h.filterButton('Limpar filtros').onclick();h.applyFilters();h.flush();assert.equal(count().textContent,'2 de 2 ações');assert.equal(body().hidden,true);
 // O redesenho da página conserva o recolhimento, sem persistir preferências novas.
 h.host.replaceChildren();c.renderOrbit(h.host);assert.equal(body().hidden,true);assert.equal(toggle().attributes['aria-expanded'],'false');
 toggle().onclick();assert.equal(body().hidden,false);assert.equal(count().hidden,true);assert.equal(card('task').dataset.expanded,'true');assert.equal(h.statuses().second,'pending');
});
test('selecionar datas e voltar para Todas atualiza o título do painel mesmo recolhido',()=>{
 const h=liveHarness(),c=h.ctx;c.commit(task);h.flush();
 const panel=h.host.descendants.find(n=>n.classList.contains('orbit-history')),toggle=panel.querySelector('.orbit-history-toggle'),title=panel.querySelector('.orbit-history-name'),count=panel.querySelector('.orbit-history-count'),body=panel.querySelector('.orbit-history-body');
 assert.equal(title.textContent,'Todas as ações');
 toggle.onclick();assert.equal(body.hidden,true);
 h.host.descendants.find(n=>n.tagName==='button'&&n.textContent==='Hoje').onclick();assert.equal(title.textContent,'Hoje');assert.match(count.textContent,/registro/);assert.equal(body.hidden,true);
 h.host.descendants.find(n=>n.tagName==='button'&&n.textContent==='Todas'&&n.parentElement.classList.contains('orbit-controls')).onclick();assert.equal(title.textContent,'Todas as ações');assert.equal(count.textContent,'1 de 1 ação');assert.equal(body.hidden,true);
});
