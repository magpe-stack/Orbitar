const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const s=fs.readFileSync('app.js','utf8'),c=vm.createContext({OrbitarTemporal:require("../temporal.js"),day:t=>new Date(t).toISOString().slice(0,10),duration:String});
vm.runInContext(s.slice(s.indexOf('function orbitHistory('),s.indexOf('let orbitPosition='))+'\n'+s.slice(s.indexOf('function orbitCardStatus('),s.indexOf('function orbitHabitProgress(')),c);
const now=Date.parse('2026-12-14T12:00:00Z'),k='2026-12-14',bucket={from:k,to:k},records=[{id:'a',page:'Fazer',date:k,tagIds:['x']},{id:'b',page:'Fazer',date:k,taskPaused:true,tagIds:['y']},{id:'c',page:'Fazer',completedAt:now,tagIds:['x']}];
const rows=(statuses,tag='',types=['Fazer','Focar'],focus=null)=>Array.from(c.orbitBucketRows(records,bucket,tag,types,now,focus,statuses),r=>r.id);
test('defaults and empty selection',()=>{assert.equal(c.normalizeOrbitStatuses().length,7);assert.deepEqual(rows([]),[]);assert.equal(rows(undefined).length,3)});
test('multiple statuses combine with tags and actions',()=>{assert.deepEqual(rows(['pending','paused']),['a','b']);assert.deepEqual(rows(['pending','paused'],'x'),['a']);assert.deepEqual(rows(['done'],'x'),['c']);assert.deepEqual(rows(['done'],'',['Focar']),[])});
test('live focus transitions match the selected state',()=>{assert.deepEqual(rows(['resting'],'',['Focar'],{phase:'rest'}),['@live-focus']);assert.deepEqual(rows(['resting'],'',['Focar'],{phase:'focus'}),[]);assert.deepEqual(rows(['paused'],'',['Focar'],{paused:true}),['@live-focus'])});
test('normalization removes unknown and repeated values',()=>assert.deepEqual(Array.from(c.normalizeOrbitStatuses(['done','done','bad'])),['done']));
