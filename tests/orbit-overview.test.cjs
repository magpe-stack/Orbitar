'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),T=require('../temporal.js');
const c=vm.createContext({OrbitarTemporal:T,duration:String});
vm.runInContext(src.slice(src.indexOf('function orbitHistory('),src.indexOf('let orbitPosition='))+'\n'+src.slice(src.indexOf('function captureStatus('),src.indexOf('function orbitHabitProgress('))+'\n'+src.match(/function day\(.*\}/)[0]+'\n'+src.slice(src.indexOf('function occurrence('),src.indexOf('function agendaTick'))+'\n'+src.slice(src.indexOf('function validatePreferences('),src.indexOf('function preferencesSettings(')),c);
const now=+new Date(2026,11,23,15),past=+new Date(2026,11,20,9),today='2026-12-23',types=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'];
const row=(page,id,extra={})=>({page,id,name:id,tagIds:[],...extra});
const overview=(records,focus=null,tag='',statuses=undefined,only=types)=>Array.from(c.orbitOverviewRows(records,tag,only,now,focus,statuses));
const status=(r,records)=>c.orbitRowStatus(r,records,now);
const bucket=(date)=>({from:date,to:date});
test('tarefa em andamento aparece mesmo sem data, vencida ou futura, sem duplicar',()=>{
 const records=[row('Fazer','a',{started:past}),row('Fazer','b',{started:past,date:'2026-12-20'}),row('Fazer','c',{started:past,date:'2027-01-20'}),row('Fazer','d',{started:past,date:today})];
 const rows=overview(records);assert.equal(rows.length,4);assert.ok(rows.every(r=>status(r,records)==='running'));
 const dayRows=Array.from(c.orbitBucketRows(records,bucket(today),'',types,now));assert.equal(dayRows.length,4);assert.ok(dayRows.every(r=>status(r,records)==='running'&&!r.planned));
 assert.equal(c.orbitBucketRows(records,bucket('2026-12-19'),'',types,now).length,0);
});
test('visão inclui todas as sete ações, antigas e futuras, inclusive captura sem data',()=>{
 const records=[row('Fazer','t',{date:'2027-05-01'}),row('Habituar','h',{days:[1],goal:1}),row('Focar','f',{finished:past}),row('Agendar','a',{when:+new Date(2027,4,1)}),row('Lançar','l',{when:past}),row('Capturar','c',{ideaStatus:'pending'}),row('Avaliar','v',{date:'2025-01-01'})];
 const rows=overview(records);assert.equal(rows.length,7);assert.equal(new Set(rows.map(r=>r.page)).size,7);
 const by=Object.fromEntries(rows.map(r=>[r.id,status(r,records)]));assert.deepEqual(by,{t:'pending',h:'inactive',f:'done',a:'pending',l:'done',c:'pending',v:'done'});
});
test('pendentes e vencidas, pausas e conclusões são classificados e ordenados',()=>{
 const records=[row('Fazer','done',{completedAt:past}),row('Fazer','pending'),row('Fazer','late',{date:'2026-12-02'}),row('Fazer','paused',{taskPaused:true,date:'2027-01-01'}),row('Fazer','run',{started:past})];
 assert.deepEqual(overview(records).map(r=>r.id),['run','paused','late','pending','done']);
 assert.deepEqual(overview(records,null,'',['running','paused']).map(r=>r.id),['run','paused']);
});
test('hábito ativo prevalece sobre meta atingida e mostra ocorrência de outro dia',()=>{
 const records=[row('Habituar','h',{habitScheduleMode:'scheduled',goal:1,logs:{[today]:1},habitSlotTimers:{'2026-12-22:s1':{status:'running'}}}),row('Habituar','h2',{goal:1,logs:{[today]:1},habitTimer:{status:'paused'}})];
 const rows=overview(records);assert.equal(rows[0].date,'2026-12-22');assert.equal(rows[0].slotId,'s1');assert.equal(status(rows[0],records),'running');assert.equal(status(rows[1],records),'paused');
});
test('compromisso e lançamento ativos de outro dia são classificados corretamente',()=>{
 const records=[row('Agendar','a',{when:past,eventTimer:{status:'running',occurrence:past}}),row('Lançar','l',{when:past,launchTimer:{status:'paused'}})];
 const rows=overview(records);assert.deepEqual(rows.map(r=>status(r,records)),['running','paused']);assert.equal(rows[0].date,'2026-12-20');
 const dayRows=Array.from(c.orbitBucketRows(records,bucket(today),'',types,now));assert.equal(dayRows.length,2);
});
test('foco livre atual, pausa e descanso não duplicam sessões salvas',()=>{
 const records=[row('Focar','old',{finished:past})];
 for(const [focus,expected] of [[{phase:'focus'},'running'],[{phase:'focus',paused:true},'paused'],[{phase:'rest'},'resting']]){
  const rows=overview(records,focus);assert.equal(rows.length,2);assert.equal(rows[0].id,'@live-focus');assert.equal(status(rows[0],records),expected);
 }
});
test('etiquetas, tipos, estados e ideia arquivada',()=>{
 const records=[row('Capturar','c',{tagIds:['a'],ideaStatus:'running'}),row('Capturar','arc',{tagIds:['a'],archived:true,ideaStatus:'running'}),row('Fazer','t',{tagIds:['b'],started:past})];
 assert.deepEqual(overview(records,null,'a',['inactive']).map(r=>r.id),['arc']);assert.deepEqual(overview(records,null,'a',['running']).map(r=>r.id),['c']);assert.deepEqual(overview(records,null,'a',undefined,['Fazer']),[]);assert.deepEqual(overview(records,null,'',[]),[]);
});
test('mudança de estado altera assinatura sem modificar registros, e exclusão remove a ficha',()=>{
 const r=row('Fazer','a',{started:past});const before=JSON.stringify(r),rows=overview([r]);const a=c.orbitRowsSignature(rows,[r],now);
 assert.equal(JSON.stringify(r),before);const paused={...r,started:null,taskPaused:true};const b=c.orbitRowsSignature(overview([paused]),[paused],now);assert.notEqual(a,b);assert.equal(overview([]).length,0);
});
test('visão inicial e controles do navegador mantêm filtros e navegação temporal',()=>{
 assert.match(src,/orbitOverview=true;\}pendingRecordRefresh/);assert.match(src,/btn\('Todas',dateButtons,\(\)=>\{orbitOverview=true;showOverview\(\)\}/);
 assert.match(src,/if\(!keepOverview\)orbitOverview=false/);assert.match(src,/if\(orbitOverview\)\{const next=orbitOverviewRows/);
 assert.match(src,/openOrbitalControl\(record,r.date,r.slotId\)/);
});
