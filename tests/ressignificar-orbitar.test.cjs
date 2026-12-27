'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const M=require('../ressignificar/model.js'),V=require('../ressignificar/vault.js'),B=require('../ressignificar/bridge.js'),G=require('../gravidade-zero.js'),T=require('../temporal.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),src=read('app.js');
const origin=+new Date(2026,11,26,10),later=origin+3600000,iv={iv:'envelope-A'};
const day=t=>{const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
function fixture(){const d=M.empty(),c=M.createCard(origin);c.title='Título confidencial';c.phrase='Crença privada';c.context='Contexto íntimo';c.tagIds=['private-tag'];c.conviction=98;d.cards.push(c);return {d,c};}
const rows=(d,now=origin)=>M.orbitalRows(M.orbitalIndex(d,iv),now);
test('new belief appears pending; status follows session lifecycle and measures only actual intervals',()=>{
 const {d,c}=fixture();assert.equal(rows(d)[0].privateStatus,'pending');
 M.changeReflection(d,c.id,'start',{timed:true,now:origin+1000});assert.equal(rows(d)[0].privateStatus,'running');
 M.changeReflection(d,c.id,'pause',{now:origin+61000});assert.equal(rows(d)[0].privateStatus,'paused');
 M.changeReflection(d,c.id,'start',{now:origin+121000});assert.equal(rows(d)[0].privateStatus,'running');
 M.changeReflection(d,c.id,'complete',{now:origin+151000});assert.equal(rows(d)[0].privateStatus,'done');
 assert.equal(c.sessions.length,1);assert.equal(c.sessions[0].intervals.reduce((a,b)=>a+b.end-b.start,0),90000);
 M.changeReflection(d,c.id,'start',{timed:false,now:origin+152000});M.changeReflection(d,c.id,'cancel',{now:origin+153000});assert.equal(rows(d)[0].privateStatus,'pending');assert.equal(c.sessions[1].completedAt,null);assert.deepEqual(c.sessions[1].intervals,[]);
 assert.throws(()=>M.changeReflection(d,c.id,'complete',{now:origin+154000}),/Não há/);assert.deepEqual(M.validate(d,{now:later}),d);
});
test('projection is minimal, strictly associated with envelope and hides all private fields',()=>{
 const {d,c}=fixture();const idx=M.orbitalIndex(d,iv);assert.deepEqual(M.validateOrbitalIndex(idx,iv),idx);
 assert.deepEqual(Object.keys(idx.items[0]),['id','status','day','due']);assert.doesNotMatch(JSON.stringify(idx),/Título confidencial|Crença privada|Contexto íntimo|private-tag|conviction|xpToken|intervals/);
 assert.equal(rows(d)[0].name,'Reflexão privada 1');assert.equal(rows(d)[0].tagIds.length,0);
 assert.equal(M.validateOrbitalIndex(idx,{iv:'other'}),null);
 assert.equal(M.validateOrbitalIndex({...idx,items:[{...idx.items[0],title:'injected'}]},iv),null);
 assert.equal(M.validateOrbitalIndex({...idx,items:[idx.items[0],idx.items[0]]},iv),null);
 c.archivedAt=origin+1;c.updatedAt=origin+1;assert.equal(rows(d)[0].privateStatus,'inactive');
});
test('future review is pending until due; overdue is late; active supersedes due and next review supersedes prior plan',()=>{
 const {d,c}=fixture();
 M.saveReview(d,c.id,null,{description:'Revisão privada',nextAt:later},origin+1);
 assert.equal(rows(d,origin)[0].privateStatus,'pending');assert.equal(rows(d,later+1)[0].privateStatus,'late');
 M.changeReflection(d,c.id,'start',{now:later+10});assert.equal(rows(d,later+10)[0].privateStatus,'running');
 M.changeReflection(d,c.id,'complete',{now:later+11});assert.equal(rows(d,later+11)[0].privateStatus,'late');
 M.saveReview(d,c.id,null,{description:'Nova revisão'},later+20);assert.equal(rows(d,later+20)[0].privateStatus,'done');
});
test('state keeps encrypted index and vault in one commit, rollback preserves both, legacy unlock repairs and import recomputes',async()=>{
 let state={records:[],gameProfile:{enabled:true}},raw=JSON.stringify(state),baseline=raw,fail=false,writes=0;
 const options={getState:()=>state,getBaseline:()=>baseline,readRaw:()=>raw,blocked:()=>false,canOperate:()=>true,save(){if(fail)return false;raw=JSON.stringify(state);baseline=raw;writes++;return true;}};
 let b=B.create(options);await b.initialize('1234');let id;
 await b.update(d=>{const c=M.createCard();c.title='Texto que não pode sair';c.phrase='Crença escondida';d.cards.push(c);id=c.id;});
 const before=raw;assert.equal(state.ressignificarOrbital.items[0].status,'pending');
 fail=true;await assert.rejects(b.update(d=>{M.changeReflection(d,id,'start');}),/gravar/);assert.equal(raw,before);assert.equal(state.ressignificarOrbital.items[0].status,'pending');fail=false;
 await b.update(d=>{M.changeReflection(d,id,'start');});assert.equal(state.ressignificarOrbital.items[0].status,'running');assert.equal(state.ressignificarOrbital.iv,state.ressignificarVault.iv);assert.doesNotMatch(raw,/Texto que não pode sair|Crença escondida/);
 assert.deepEqual(state.records,[]);assert.deepEqual(state.gameProfile,{enabled:true});b.lock();
 // Simulate an existing pre-index backup, and update only when authentication succeeds.
 delete state.ressignificarOrbital;raw=JSON.stringify(state);baseline=raw;b=B.create(options);
 await assert.rejects(b.unlock('9999'));assert.equal(Object.hasOwn(state,'ressignificarOrbital'),false);
 const n=writes;await b.unlock('1234');assert.equal(writes,n+1);assert.equal(state.ressignificarOrbital.items[0].status,'running');b.lock();
 await b.unlock('1234');assert.equal(writes,n+1);b.lock();
 const verified=await B.authenticateImportProjection(state.ressignificarVault,'1234');assert.deepEqual(verified.index,state.ressignificarOrbital);
});
test('public consumers share generic rows, date/type/status filters, active guard and Gravity Zero placement',()=>{
 const {d,c}=fixture();const idx=M.orbitalIndex(d,iv),ctx=vm.createContext({OrbitarRessignificarModel:M,OrbitarTemporal:T,day,regionalDate:String,regionalTime:String,duration:String});
 const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
 vm.runInContext(cut('function orbitHistory(','let orbitPosition=')+'\n'+cut('function captureStatus(','function orbitHabitProgress(')+'\n'+cut('function activeActionEntries(','var exitGuardAttached')+'\n'+cut('function dailyReminderRows(','function dailyReminderTitle('),ctx);
 const types=['Ressignificar'],bucket={from:day(origin),to:day(origin)},get=(index,statuses)=>Array.from(ctx.orbitOverviewRows([], '',types,origin,null,statuses,index));
 assert.equal(get(idx).length,1);assert.equal(get(idx,['done']).length,0);assert.equal(ctx.orbitOverviewRows([],'private-tag',types,origin,null,undefined,idx).length,0);assert.equal(ctx.orbitOverviewRows([],'',['Fazer'],origin,null,undefined,idx).length,0);
 assert.equal(ctx.orbitBucketRows([],bucket,'',types,origin,null,undefined,idx).length,1);assert.equal(ctx.orbitBucketRows([],{from:'2026-12-25',to:'2026-12-25'},'',types,origin,null,undefined,idx).length,0);
 // running >= intermediate, overdue >= center; no conviction/urgent input.
 M.changeReflection(d,c.id,'start',{now:origin+1});let active=M.orbitalIndex(d,iv);
 assert.equal(ctx.activeActionEntries({records:[],ressignificarOrbital:active,ressignificarVault:iv})[0].status,'running');
 let p=rows(d,origin+1)[0];assert.equal(G.project([{...p,key:p.id,status:p.privateStatus}],day(origin),'2026-12-27')[0].tier,1);
 M.changeReflection(d,c.id,'complete',{now:origin+2});p=rows(d,origin+3)[0];assert.equal(G.project([{...p,key:p.id,status:p.privateStatus}],day(origin),'2026-12-27').length,0);
 assert.equal(ctx.activeActionEntries({records:[],ressignificarOrbital:M.orbitalIndex(d,iv),ressignificarVault:iv}).length,0);
 M.saveReview(d,c.id,null,{description:'Teste',nextAt:later},origin+3);
 assert.equal(ctx.dailyReminderRows([],later+1,M.orbitalIndex(d,iv)).length,0);d.preferences.reminders=true;
 const reminders=ctx.dailyReminderRows([],later+1,M.orbitalIndex(d,iv));assert.equal(reminders.length,1);assert.equal(reminders[0].name,'Reflexão privada 1');assert.equal(reminders[0].due,true);assert.equal(reminders[0].late,true);
});
