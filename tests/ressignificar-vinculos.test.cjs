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
 assert.equal(L.resolve(records,{page:'Agendar',recordId:'a',occurrenceId:null},900),null);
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
