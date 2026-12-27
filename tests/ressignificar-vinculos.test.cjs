'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const L=require('../ressignificar/links.js'),M=require('../ressignificar/model.js');
const records=[
 {id:'t',page:'Fazer',name:'Tarefa',gameIntervals:[[100,200],[300,400],[100,200],[700,800],[0,1]],completedAt:401},
 {id:'h',page:'Habituar',name:'Hábito',habitCompletions:[{day:'2026-12-26',key:'2026-12-26:s',slotId:'s',completedAt:350}],habitSessions:[{id:'2026-12-26:s:0',day:'2026-12-26',start:100,end:300}],habitMarkings:[{id:'mark',day:'2026-12-26',at:500,total:2},{id:'bad',day:'2026-02-31',at:200,total:3}],logs:{'2026-12-25':2}},
 {id:'f',page:'Focar',name:'Foco',finished:777},
 {id:'a',page:'Agendar',name:'Evento',finished:710},
 {id:'absent',page:'Fazer',archived:true,completedAt:600},
 {id:'priv',page:'Ressignificar',name:'PRIVATE'},
];
test('projection uses only persisted and valid occurrence identifiers, never modifies source or fabricates old markings',()=>{
 const original=JSON.stringify(records),p=L.project(records,777);
 assert.equal(JSON.stringify(records),original);
 assert.deepEqual(p.map(x=>x.page),['Fazer','Habituar','Focar','Agendar','Fazer']);
 assert.deepEqual(p[0].occurrences.map(x=>x.id),['task:completion:401','task:interval:300:400','task:interval:100:200']);
 assert.equal(p[1].occurrences.length,3);assert.equal(p[1].occurrences[0].id,'habit:mark:mark:500');
 assert.equal(p[1].occurrences[2].slotId,'s');assert.equal(p[1].occurrences[2].day,'2026-12-26');
 assert.equal(p[2].occurrences[0].id,'focus:session:777');assert.equal(p[3].occurrences.length,0);
});
test('resolve is exact and fail-closed when historical occurrence is changed or deleted',()=>{
 const link={page:'Fazer',recordId:'t',occurrenceId:'task:interval:100:200'};
 assert.equal(L.resolve(records,link,900).occurrence.at,200);
 const removed=records.map(r=>r.id==='t'?{...r,gameIntervals:[[101,200]]}:r);
 assert.equal(L.resolve(removed,link,900),null);assert.equal(L.resolve(records,{...link,page:'Habituar'},900),null);
 assert.equal(L.resolve(records,{page:'Fazer',recordId:'absent',occurrenceId:null},900),null);
 assert.ok(L.resolve(records,{page:'Agendar',recordId:'a',occurrenceId:null},900));
 assert.ok(L.resolve(records,{...link,occurrenceId:null},900));
});
test('private domain keeps references even without source and strips all extra metadata',()=>{
 const d=M.empty(),c=M.createCard(100);c.title='Crença';d.cards.push(c);const e=M.createEvidence(101);e.fact='Fato';e.link=M.actionLink({page:'Habituar',recordId:'h',occurrenceId:'habit:mark:mark:500'});c.evidences.push(e);c.updatedAt=101;
 assert.deepEqual(M.validate(d,{now:900}).cards[0].evidences[0].link,e.link);
 assert.throws(()=>M.actionLink({...e.link,name:'não copiar'}));
 assert.equal(L.resolve([],e.link,900),null);assert.equal(M.validate(d,{now:900}).cards[0].evidences[0].link.recordId,'h');
});
test('application uses projection, exact navigation and offline asset',()=>{
 const app=fs.readFileSync(require.resolve('../app.js'),'utf8'),sw=fs.readFileSync(require.resolve('../service-worker.js'),'utf8'),index=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.match(app,/listActions:\(\)=>globalThis\.OrbitarRessignificarLinks\?\.project\(state\.records\)/);
 assert.match(app,/\.resolve\(state\.records,link\)/);assert.match(app,/finally\{privateOccurrenceTarget=null;\}/);
 assert.match(sw,/ressignificar\/links\.js/);assert.match(index,/ressignificar\/links\.js/);
});

test('all four extended actions expose only authentic recorded points and intervals, not planned or inferred data',()=>{
 const source=[
  {page:'Agendar',id:'event',name:'Aula',when:10,eventSessions:[
   {occurrence:100,method:'confirmed',confirmedAt:140,intervals:[]},
   {occurrence:200,method:'manual',intervals:[[205,215],[225,240]]},
   {occurrence:300,method:'confirmed',confirmedAt:270,intervals:[]},
   {occurrence:800,method:'confirmed',confirmedAt:801,intervals:[]}],gameEvent:{start:310,end:320}},
  {page:'Lançar',id:'launch',name:'Leitura',when:400,minutes:0,launchSessions:[{id:'x',method:'manual',intervals:[[410,430],[440,450],[550,650]]},{id:'y',method:'clock',intervals:[[460,480]]}]},
  {page:'Lançar',id:'legacy',name:'Antigo',when:350,minutes:2},
  {page:'Capturar',id:'capture',name:'Ideia',capturedAt:500},
  {page:'Avaliar',id:'review',name:'Avaliação',date:'2026-12-25',reviewedAt:510},
  {page:'Avaliar',id:'old-review',name:'Antiga',date:'2026-12-24'},
  {page:'Agendar',id:'upcoming',name:'Futuro',when:1000},
  {page:'Capturar',id:'archived',name:'Arquivada',capturedAt:200,archived:true},
  {page:'Capturar',id:'old-capture',name:'Sem horário'},
 ];
 const original=JSON.stringify(source),p=L.project(source,600),get=id=>p.find(x=>x.recordId===id);
 assert.equal(JSON.stringify(source),original);
 assert.deepEqual(get('event').occurrences.map(x=>x.id),['event:interval:310:310:320','event:interval:200:225:240','event:interval:200:205:215','event:confirmed:100:140']);
 const presence=get('event').occurrences.at(-1);assert.equal(presence.scheduledAt,100);assert.equal(presence.at,140);assert.equal(presence.history,'event');assert.equal('start' in presence,false);
 assert.deepEqual(get('launch').occurrences.map(x=>x.id),['launch:interval:y:460:480','launch:interval:x:440:450','launch:interval:x:410:430','launch:record:400']);
 assert.equal(get('launch').occurrences[0].history,'launch');assert.deepEqual(get('legacy').occurrences.map(x=>x.id),['launch:record:350']);
 assert.deepEqual(get('capture').occurrences.map(x=>x.id),['capture:record:500']);
 assert.deepEqual(get('review').occurrences.map(x=>x.id),['review:record:510:2026-12-25']);assert.equal(get('review').occurrences[0].day,'2026-12-25');
 for(const key of ['old-review','old-capture','upcoming'])assert.equal(get(key).occurrences.length,0);
 for(const r of p.filter(r=>!r.archived))assert.ok(L.resolve(source,{page:r.page,recordId:r.recordId,occurrenceId:null},600));
 assert.equal(L.resolve(source,{page:'Capturar',recordId:'archived',occurrenceId:null},600),null);
});
test('extended occurrence references are exact and cannot silently resolve edited or deleted records',()=>{
 const event={page:'Agendar',id:'e',eventSessions:[{occurrence:100,method:'confirmed',confirmedAt:200,intervals:[]}]};
 const launch={page:'Lançar',id:'l',when:300,minutes:1,launchSessions:[{id:'x',method:'manual',intervals:[[200,300]]}]};
 const capture={page:'Capturar',id:'c',capturedAt:400};
 const review={page:'Avaliar',id:'r',date:'2026-12-26',reviewedAt:500};
 const all=[event,launch,capture,review],p=L.project(all,600);
 const links=p.map(x=>({page:x.page,recordId:x.recordId,occurrenceId:(x.occurrences.find(o=>o.history)||x.occurrences[0]).id}));
 for(const link of links)assert.ok(L.resolve(all,link,600));
 const changed=[{...event,eventSessions:[{...event.eventSessions[0],confirmedAt:201}]},{...launch,launchSessions:[{...launch.launchSessions[0],intervals:[[201,300]]}]},{...capture,archived:true},{...review,date:'2026-12-25'}];
 for(const link of links){assert.equal(L.resolve(changed,link,600),null);assert.equal(L.resolve([],link,600),null);}
});

test('histories open on the exact saved occurrence page and preserve ordinary browsing',()=>{
 const vm=require('node:vm'),app=fs.readFileSync(require.resolve('../app.js'),'utf8'),T=require('../temporal.js');
 class Node{
  constructor(tag,text=''){this.tag=tag;this.text=text||'';this.children=[];this.attrs={};}
  appendChild(n){this.children.push(n);return n;}
  replaceChildren(){this.children=[];}
  setAttribute(k,v){this.attrs[k]=v;}
  showModal(){this.open=true;}
  close(){this.open=false;}
 }
 const dialog=new Node('dialog'),el=(tag,t,p)=>p.appendChild(new Node(tag,t)),btn=(label,p,fn)=>{const b=el('button',label,p);b.click=fn;return b;};
 const c=vm.createContext({$:()=>dialog,el,btn,regionalStamp:v=>String(v),duration:v=>String(v),OrbitarTemporal:T,OrbitarRessignificarLinks:L});
 vm.runInContext(app.slice(app.indexOf('function launchHistoryView('),app.indexOf('function extendedPage(')),c);
 const get=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(x=>get(x,p))],selected=()=>get(dialog,n=>n.attrs['aria-current']==='true');
 const event={page:'Agendar',id:'e',eventSessions:[{occurrence:100,method:'confirmed',confirmedAt:120,intervals:[]},{occurrence:200,method:'manual',intervals:[[201,220],[230,240]]},{occurrence:300,method:'confirmed',confirmedAt:330,intervals:[]}]};
 const launch={page:'Lançar',id:'l',when:100,minutes:2,launchSessions:[{id:'first',method:'manual',intervals:[[100,120]]},{id:'second',method:'clock',intervals:[[200,220],[230,240],[300,330]]}]};
 const before=JSON.stringify([event,launch]);
 assert.ok(c.eventHistoryView(event,L.eventConfirmation(100,120)));assert.equal(dialog.open,true);assert.equal(selected().length,1);assert.match(selected()[0].text,/confirmada em 120/);
 assert.equal(get(dialog,n=>n.text==='Anterior')[0].disabled,false);assert.equal(get(dialog,n=>n.text==='Próximo')[0].disabled,true);
 dialog.close();assert.ok(c.launchHistoryView(launch,L.launchInterval('first',100,120)));assert.equal(selected().length,1);assert.match(selected()[0].text,/100 → 120/);
 dialog.close();assert.equal(c.launchHistoryView(launch,'missing'),false);assert.equal(dialog.open,false);
 assert.ok(c.launchHistoryView(launch));assert.equal(selected().length,0);assert.equal(get(dialog,n=>n.text==='Anterior')[0].disabled,true);
 assert.equal(JSON.stringify([event,launch]),before);
});
test('Ir para revalidates links, rejects dirty and expired occurrences and dispatches history without mutating the source',()=>{
 const vm=require('node:vm'),app=fs.readFileSync(require.resolve('../app.js'),'utf8');
 const state={records:[{page:'Agendar',id:'e',eventSessions:[{occurrence:100,method:'confirmed',confirmedAt:200,intervals:[]}]},{page:'Lançar',id:'l',when:300,minutes:1,launchSessions:[{id:'s',method:'manual',intervals:[[200,300]]}]},{page:'Capturar',id:'c',capturedAt:400},{page:'Avaliar',id:'a',date:'2026-12-26',reviewedAt:500}]};
 const original=JSON.stringify(state),calls=[];let dirty=false;
 const c=vm.createContext({state,OrbitarRessignificarLinks:L,ressignificarMounted:{isDirty:()=>dirty,isBusy:()=>false},day:()=> '2026-12-26',current:'Ressignificar'});
 c.openOrbitalControl=(r,d,slot)=>{calls.push(['card',r.id,d,slot]);c.current=r.page;};
 c.eventHistoryView=(r,id)=>calls.push(['event',r.id,id]);c.launchHistoryView=(r,id)=>calls.push(['launch',r.id,id]);
 vm.runInContext(app.slice(app.indexOf('let privateOccurrenceTarget='),app.indexOf('function openOrbitalControl(')),c);
 const event={page:'Agendar',recordId:'e',occurrenceId:L.eventConfirmation(100,200)},launch={page:'Lançar',recordId:'l',occurrenceId:L.launchInterval('s',200,300)};
 dirty=true;assert.equal(c.openRessignificarAction(event),false);assert.equal(calls.length,0);dirty=false;
 assert.equal(c.openRessignificarAction({...event,occurrenceId:'removed'}),false);assert.equal(calls.length,0);
 assert.equal(c.openRessignificarAction(event),true);assert.deepEqual(calls[1],['event','e',event.occurrenceId]);
 assert.equal(c.openRessignificarAction(launch),true);assert.deepEqual(calls[3],['launch','l',launch.occurrenceId]);
 assert.equal(c.openRessignificarAction({page:'Capturar',recordId:'c',occurrenceId:'capture:record:400'}),true);assert.equal(c.openRessignificarAction({page:'Avaliar',recordId:'a',occurrenceId:'review:record:500:2026-12-26'}),true);assert.equal(calls.length,6);
 assert.equal(vm.runInContext('privateOccurrenceTarget',c),null);assert.equal(JSON.stringify(state),original);
});
