'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),P=require('../periodizadora.js'),T=require('../temporal.js'),fs=require('node:fs');
const k='2026-12-21',now=+new Date(k+'T07:00:00'),slot=(id,extra={})=>({id,name:id,start:'19:00',end:'19:40',kind:'activity',days:[1,3,5],tagIds:['tag'],alert:10,...extra});
const grade=(id,slots,extra={})=>({id,name:id,active:true,from:k,until:'',skip:[],slots,...extra});
const data=(grades,excluded=[])=>P.validate({grades,excluded},['tag']);
test('weekly days, date validity, midnight rollover, pause, vigency and exceptions',()=>{
 const s=slot('a',{start:'23:30',end:'00:30'}),g=grade('g',[s],{until:'2026-12-23',skip:['2026-12-23']});const v=data([g]);
 assert.equal(P.entries(v,k)[0].end-P.entries(v,k)[0].start,3600000);assert.equal(P.entries(v,'2026-12-23').length,0);assert.equal(P.entries(v,'2026-12-25').length,0);
 assert.equal(P.entries(data([{...g,active:false}]),k).length,0);assert.equal(P.entries(data([{...g,active:false}]),k,{includeInactive:true}).length,1);
 assert.deepEqual(P.week('2026-12-24'),['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27']);
 assert.throws(()=>data([grade('g',[slot('bad',{end:'19:00'})])]));assert.throws(()=>data([grade('g',[slot('bad',{days:[]})])]));assert.throws(()=>data([grade('g',[],{from:'2026-02-30'})]));
});
test('idempotent seven-day projection, normal events untouched, breaks never produce records',()=>{
 const v=data([grade('g',[slot('a'),slot('b',{kind:'break',start:'19:40',end:'19:50'})])]),manual={page:'Agendar',id:'manual',name:'manual',when:now,tagIds:[]};
 const rows=P.reconcile(v,[manual],now);assert.equal(rows.length,4);assert.equal(rows[0],manual);
 assert.deepEqual(P.reconcile(v,rows,now),rows);assert.ok(rows.slice(1).every(r=>r.repeat==='none'&&T.validEvent(r)&&!r.eventSessions&&r.eventEnd-r.when===2400000));
 const later=P.reconcile(v,rows,+new Date('2026-12-22T01:00:00'));assert.equal(later.length,5);assert.equal(later.filter(r=>r.id==='period:a:2026-12-21').length,1);
});
test('modifying or deleting a template never changes active or completed records',()=>{
 const v=data([grade('g',[slot('a')])]),rows=P.reconcile(v,[],now);
 const completed=T.eventComplete(rows[0],rows[0].when,[[rows[0].when,rows[0].when+60000]],'manual',rows[0].when+60000);
 const active={...rows[1],eventTimer:{status:'running'}},overridden={...rows[2],periodOverride:true};
 assert.deepEqual(P.reconcile(data([]),[completed,active,overridden],now),[completed,active,overridden]);
 const revised=P.reconcile(data([grade('g',[slot('a',{start:'20:00',end:'20:40'})])]),[completed,...rows.slice(1)],now);
 assert.equal(revised[0],completed);assert.equal(new Date(revised[1].when).getHours(),20);
});
test('excluded event never recreates and suspended grade removes pending future projections',()=>{
 const v=data([grade('g',[slot('a')])]),rows=P.reconcile(v,[],now),excluded=P.exclude(v,rows[0]);
 assert.ok(!P.reconcile(excluded,rows.slice(1),now).some(r=>r.id===rows[0].id));
 assert.deepEqual(P.reconcile(data([{...v.grades[0],active:false}]),rows,now),[]);
});
test('conflict overlap allows touching endpoints and catches cross-midnight and multiple grades',()=>{
 const a=grade('g',[slot('a',{days:[1],start:'23:30',end:'00:30'})]);
 const b=grade('g2',[slot('b',{days:[2],start:'00:10',end:'00:40'}),slot('c',{days:[2],start:'00:40',end:'01:00'})]);
 const bad=P.conflicts(data([a,b]),P.week(k));assert.deepEqual([...bad].sort(),['period:a:2026-12-21','period:b:2026-12-22']);
});
test('portable normalization and tag removal',()=>{
 const v=data([grade('g',[slot('a',{tagIds:['tag','unknown']})])]);assert.deepEqual(v.grades[0].slots[0].tagIds,['tag']);assert.deepEqual(P.stripTag(v,'tag').grades[0].slots[0].tagIds,[]);
 assert.deepEqual(P.validate(JSON.parse(JSON.stringify(v))),v);assert.throws(()=>data([grade('g',[slot('a')]),grade('g2',[slot('a')])]));
});
test('menu, backup, PWA, analytics, no artificial credits and daily refresh are wired',()=>{
 const s=fs.readFileSync(require.resolve('../app.js'),'utf8'),h=fs.readFileSync(require.resolve('../index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../service-worker.js'),'utf8');
 assert.match(s,/else if\(item==='Periodizadora'\)openPeriodizadora\(\)/);assert.match(s,/periodizadora:x.periodizadora==null/);assert.match(s,/setInterval\(syncPeriodizadora,30000\)/);assert.match(s,/OrbitarPeriodizadora\.exclude\(oldPeriod,r\)/);assert.match(s,/recordToolOpening\('Periodizadora'\)/);assert.match(h,/src="periodizadora.js"/);assert.match(sw,/'\.\/periodizadora.js'/);
 const commit=s.slice(s.indexOf('function periodCommit('),s.indexOf('var periodLastDay'));assert.doesNotMatch(commit,/creditGameAction|\.eventComplete\(/);
});
test('actual period summary unions overlapping completed intervals rather than crediting planned time',()=>{
 const rows=P.reconcile(data([grade('g',[slot('a'),slot('b',{start:'19:10',end:'19:50'})])]),[],now);
 const a=rows[0],b=rows[1],end=a.when+2400000;
 const saved=[T.eventComplete(a,a.when,[[a.when,a.when+1200000]],'manual',end),T.eventComplete(b,b.when,[[b.when,b.when+1200000]],'manual',end),...rows.slice(2)];
 const summary=P.summary(saved,k,k);
 assert.deepEqual(summary,{occurrences:2,completed:2,plannedMs:4800000,actualMs:1800000});
});
test('transaction rolls back grade, projected records and focus after a failed local save',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(require.resolve('../app.js'),'utf8');
 const old=data([]),records=[],focus={link:'a'},ctx=vm.createContext({OrbitarPeriodizadora:P,state:{periodizadora:old,records,focus,tags:[{id:'tag'}]},save:()=>false,actionFeedback:()=>{},refreshCommittedViews:()=>{}});
 vm.runInContext(src.slice(src.indexOf('function periodCommit('),src.indexOf('var periodLastDay')),ctx);
 assert.equal(ctx.periodCommit(data([grade('g',[slot('a')])]),{now}),false);
 assert.equal(ctx.state.periodizadora,old);assert.equal(ctx.state.records,records);assert.equal(ctx.state.focus,focus);
});
test('template displays Monday immediately even if vigency begins Thursday, with no retroactive creation',()=>{
 const g=grade('g',[slot('a',{days:[1]})],{from:'2026-12-24',until:'',skip:['2026-12-21']});
 const v=data([g],['period:a:2026-12-21']);
 assert.equal(P.templateEntries(v.grades[0],'2026-12-21').length,1);
 assert.equal(P.entries(v,'2026-12-21').length,0);
 assert.equal(P.reconcile(v,[],+new Date('2026-12-24T07:00:00')).length,1);
 assert.equal(P.reconcile(v,[],+new Date('2026-12-24T07:00:00'))[0].periodOrigin.date,'2026-12-28');
 assert.equal(P.templateEntries({...g,active:false},'2026-12-21').length,1);
 assert.equal(P.nominalDuration(P.templateEntries(g,'2026-12-21')[0]),2400000);
});
test('template has nominal overnight conflict detection independent of vigency, skips and active state',()=>{
 const g=grade('g',[slot('a',{days:[1],start:'23:30',end:'00:30'}),slot('b',{days:[2],start:'00:15',end:'00:45'}),slot('c',{days:[2],start:'00:45',end:'01:00'})],{active:false,from:'2027-01-01',skip:['2026-12-21']});
 assert.deepEqual([...P.templateConflicts(g,P.week(k))].sort(),['period:a:2026-12-21','period:b:2026-12-22']);
 assert.equal(P.nominalDuration(P.templateEntries(g,k)[0]),3600000);
});
test('the default template view is separated from week projection and saving reveals the new slot',()=>{
 const s=fs.readFileSync(require.resolve('../app.js'),'utf8');
 assert.match(s,/periodMode='grade'/);assert.match(s,/template\?P\.templateEntries\(g,k\):P\.entries\(data,k,\{gradeId\}\)/);
 assert.match(s,/modal\.close\(\);revealSlot\(slot.id\)/);
 assert.match(s,/periodMode==='grade'\?fullDays/);
});
