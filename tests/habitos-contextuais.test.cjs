const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('../temporal.js');
const app=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const cut=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)+1));
const k='2026-12-14',when=+new Date(k+'T20:00'),now=+new Date('2026-12-16T12:00');
const base={page:'Habituar',name:'Hábito',days:[0,1,2,3,4,5,6],goal:1};
const positive={...base,id:'p',kind:'positive'},negative={...base,id:'n',kind:'negative'},numeric={...base,id:'q',kind:'numeric',goal:5};
const scheduled={...base,id:'s',kind:'positive',goal:2,habitScheduleMode:'scheduled',habitSlots:[{id:'am',time:'08:00',period:'Manhã'},{id:'pm',time:'18:00',period:'Noite'}]};
const launch=(id,link,mode,progress,slot)=>({id,page:'Lançar',name:id,link,when,minutes:0,progress,habitProgressMode:mode,habitProgressDay:k,habitProgressSlotId:slot});
test('agregação distingue não informado, zero registrado e dados legados',()=>{
 const none=launch('none','q','none',0),zero=launch('zero','q','numeric',0),legacy={id:'old',page:'Lançar',link:'q',when,progress:2};
 a.equal(T.habitProgress([none],numeric,k,now).recorded,false);
 a.deepEqual(T.habitProgress([zero,none],numeric,k,now),{total:0,recorded:true,slots:[]});
 a.equal(T.habitProgress([zero,none,legacy,launch('n','q','numeric',3)],numeric,k,now).total,5);
});
test('sessão programada direta e por lançamento não duplica progresso; dia real prevalece',()=>{
 const h={...scheduled,habitCompletions:[{day:k,slotId:'am'}],logs:{[k]:1}};
 const records=[launch('a','s','scheduled',1,'am'),launch('b','s','scheduled',1,'pm'),launch('c','s','scheduled',1,'pm')];
 const p=T.habitProgress(records,h,k,now);
 a.equal(p.total,2);a.deepEqual(p.slots,['am','pm']);a.equal(T.habitProgress(records,h,'2026-12-15',now).recorded,false);
 a.equal(T.habitProgress([records[1]],h,k,now,'b').total,1);
 const cross={...records[1],when:+new Date('2026-12-15T00:30')};
 a.equal(T.habitProgress([cross],h,k,now).total,2);
});
test('Dados e Hábitos aplicam a mesma contribuição, sem dar presença a registros vazios',()=>{
 const c=vm.createContext({OrbitarTemporal:T});
 vm.runInContext(cut('function indexHabitLaunches(','function analyticsDiscoveries('),c);
 const result=c.analyticsHabits([scheduled,numeric,launch('a','s','scheduled',1,'am'),launch('b','s','scheduled',1,'am'),launch('c','q','none',0)],7,now);
 a.equal(result.current.recorded,1);a.equal(result.current.reached,0);
 const full=c.analyticsHabits([scheduled,numeric,launch('a','s','scheduled',1,'am'),launch('b','s','scheduled',1,'pm'),launch('c','q','numeric',5)],7,now);
 a.equal(full.current.recorded,2);a.equal(full.current.reached,2);
});
test('editor de Lançar apresenta controles por tipo e salva somente contribuição escolhida',()=>{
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
 const c=vm.createContext({document:{createElement:t=>new Element(t),getElementById:()=>dialog},OrbitarTemporal:T,crypto:require('node:crypto').webcrypto,state:{records:[positive,negative,numeric,scheduled],tags:[],gameProfile:{enabled:true}},renderTags(){},save:()=>true,render(){},current:'Lançar',alert:x=>errors.push(x),tagPicker:()=>()=>[]});
 vm.runInContext('const $=()=>document.getElementById("dialog");'+cut('function validatePreferences(','function preferencesSettings(')+cut('function el(tag','function nextPalette(')+cut('function commit(r)','// Preserve historical')+cut('function field(host','function editor(page')+cut('function localDateTimeExact(','// Recorrências ancoradas')+cut('function gameCatalog(','function gameSettingsWindow('),c);
 const input=label=>dialog.all.find(n=>n.tagName==='label'&&n.textContent===label)?.children[0];
 const submit=()=>dialog.all.find(n=>n.tagName==='form').onsubmit({preventDefault(){}});
 const pick=id=>{const link=input('Vincular');link.value=id;link.onchange()};
 const begin=(name='Registro')=>{c.extendedEditor('Lançar');input('Nome').value=name;input('Início (opcional)').value=k+'T23:30';input('Término').value='2026-12-15T00:30';input('Término').oninput()};
 const last=()=>c.state.records.find(r=>r.name==='Registro');
 begin();a.equal(dialog.all.find(x=>x.className==='launch-habit-control').hidden,true);
 pick('p');a.equal(input('Hábito realizado?').value,'');pick('n');a.ok(input('Comportamento evitado?'));pick('q');a.equal(input('Quantidade realizada').value,'');
 input('Quantidade realizada').value='0';submit();a.equal(last().habitProgressMode,'numeric');a.equal(last().progress,0);a.equal(last().habitProgressDay,k);
 begin('Sem contribuição');pick('p');submit();a.equal(c.state.records.find(r=>r.name==='Sem contribuição').habitProgressMode,'none');
 begin('Sessão');pick('s');a.ok(input('Sessão realizada').children.some(o=>o.value==='am'));input('Sessão realizada').value='am';submit();
 const saved=c.state.records.find(r=>r.name==='Sessão');a.equal(saved.habitProgressSlotId,'am');a.equal(saved.habitProgressDay,k);
 begin('Outra sessão');pick('s');a.ok(!input('Sessão realizada').children.some(o=>o.value==='am'));a.ok(input('Sessão realizada').children.some(o=>o.value==='pm'));
 c.extendedEditor('Lançar',saved);a.equal(input('Sessão realizada').value,'am');submit();a.equal(errors.length,0);
});
test('validação de backup preserva metadados contextuais e rejeita sessão sem identificador',()=>{
 const c=vm.createContext({OrbitarTemporal:T});
 vm.runInContext(cut('const palettes=','const menus=')+cut('function orbitStatusOptions(','function orbitRowStatus(')+cut('function validateMapear(','function dailyBackupName('),c);
 const r={...launch('l','s','scheduled',1,'am'),tagIds:[],launchSessions:[]};
 const h={...scheduled,tagIds:[]};
 const original={version:1,theme:'Original',dark:false,grade:15,tags:[],records:[h,r]};
 a.deepEqual(JSON.parse(JSON.stringify(c.validateBackup(original).records)),[h,r]);
 a.throws(()=>c.validateBackup({...original,records:[h,{...r,habitProgressSlotId:''}]}));
});
