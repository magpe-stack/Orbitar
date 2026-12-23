const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('../temporal.js'),app=fs.readFileSync('app.js','utf8');
const key='2026-12-23',prior='2026-12-22',at=t=>+new Date(key+'T'+t+':00'),now=at('23:00');
const habit={page:'Habituar',id:'h',name:'Água',tagIds:[],kind:'positive',habitPeriod:'Dia',habitUntimed:true,logs:{},days:[0,1,2,3,4,5,6],goal:1};
test('marcações livres preservam cada horário mesmo sem análise opcional e não geram tempo ou XP',()=>{
 const a=T.recordHabitMark(habit,key,1,at('08:00'),'m1'),b=T.recordHabitMark(a,key,3,at('14:37'),'m2');
 assert.deepEqual(b.habitMarkings.map(x=>x.at),[at('08:00'),at('14:37')]);assert.equal(b.logs[key],3);
 const rows=T.dayTimeline([b],key,now);assert.deepEqual(rows.map(r=>r.at),[at('08:00'),at('14:37')]);assert.equal(rows[1].label,'Progresso registrado · total 3');
 assert.ok(rows.every(x=>x.durationMs===null));assert.equal(T.dailyData([b],key,now).totalMs,0);assert.equal(T.dailyData([b],key,now).xpUnits,0);
});
test('sessão programada sem tempo aproveita o horário da conclusão, não o horário planejado',()=>{
 const r={...habit,habitScheduleMode:'scheduled',habitPeriod:undefined,habitSlots:[{id:'s',time:'08:00',period:'Manhã'}],habitCompletions:[{key:key+':s',day:key,slotId:'s',time:'08:00',completedAt:at('09:43')}],logs:{[key]:1}};
 const rows=T.dayTimeline([r],key,now);assert.equal(rows.length,1);assert.equal(rows[0].at,at('09:43'));assert.equal(rows[0].slotId,'s');
});
test('registro retroativo mantém dia escolhido e horário real da marcação',()=>{
 const r=T.recordHabitMark(habit,prior,1,at('16:18'),'id');assert.equal(T.dayTimeline([r],prior,now)[0].at,at('16:18'));assert.equal(T.dayTimeline([r],key,now).length,0);
});
test('legado sem horário permanece identificado, mas não inventa meia-noite ou outra data',()=>{
 const r={...habit,logs:{[key]:4}};
 const rows=T.dayTimeline([r],key,now);assert.equal(rows.length,1);assert.equal(rows[0].at,null);assert.equal(rows[0].source,'Registro antigo sem horário');
});
test('todas as ações com marcação ou tempo conhecido aparecem em ordem',()=>{
 const records=[
 {page:'Avaliar',id:'v',name:'Revisão',tagIds:[],date:key,energy:4,mood:3,reviewedAt:at('20:00')},
 {page:'Fazer',id:'t',name:'Tarefa',completedAt:at('10:00')},
 {page:'Focar',id:'f',name:'Foco',finished:at('11:25'),elapsed:1500000,focusIntervals:[[at('11:00'),at('11:25')]]},
 {page:'Agendar',id:'a',name:'Compromisso',when:at('08:00'),eventSessions:[{occurrence:at('08:00'),intervals:[[at('08:20'),at('08:40')]],method:'manual'}]},
 {page:'Lançar',id:'l',name:'Lançamento',when:at('12:30'),minutes:0,launchSessions:[]},
 {page:'Capturar',id:'c',name:'Ideia',capturedAt:at('17:00')},
 T.recordHabitMark(habit,key,1,at('13:00'),'m')
 ];
 const rows=T.dayTimeline(records,key,now);assert.deepEqual(rows.map(r=>r.page),['Agendar','Fazer','Focar','Lançar','Habituar','Capturar','Avaliar']);assert.equal(rows[0].at,at('08:20'));assert.ok(rows.every(r=>Number.isFinite(r.at)));
});
test('hábito com intervalo e outra marcação mantém ambas, sem duplicar conclusão programada cronometrada',()=>{
 const timed={...habit,habitScheduleMode:'scheduled',habitPeriod:undefined,habitCompletions:[{key:key+':s',day:key,slotId:'s',completedAt:at('10:20')},{key:key+':x',day:key,slotId:'x',completedAt:at('11:05')}],habitSessions:[{id:key+':s:0',day:key,start:at('10:00'),end:at('10:20'),method:'clock'}],logs:{[key]:2}};
 const rows=T.dayTimeline([timed],key,now);assert.equal(rows.length,2);assert.deepEqual(rows.map(x=>x.at),[at('10:00'),at('11:05')]);assert.equal(rows[0].durationMs,1200000);assert.equal(rows[1].durationMs,null);
});
test('hábito negativo com duração possui horário, sem entrar no consolidado',()=>{
 const r={...habit,kind:'negative',habitSessions:[{id:'s',day:key,start:at('08:12'),end:at('08:16'),method:'clock'}],logs:{[key]:1}};
 const rows=T.dayTimeline([r],key,now);assert.equal(rows[0].at,at('08:12'));assert.equal(rows[0].durationMs,240000);assert.equal(rows[0].outsideTotal,true);assert.equal(T.dailyData([r],key,now).totalMs,0);
});
test('lançamento vinculado indica horário real do progresso sem duplicar tempo',()=>{
 const r={...habit};const l={id:'l',page:'Lançar',name:'Água',when:at('10:28'),minutes:0,link:'h',progress:1,habitProgressMode:'positive',habitProgressDay:key,launchSessions:[]};
 const rows=T.dayTimeline([r,l],key,now);assert.deepEqual(rows.map(x=>x.at),[l.when,l.when]);assert.equal(rows.filter(x=>x.page==='Habituar').length,1);assert.ok(rows.every(x=>x.durationMs===null));
});
test('marcação direta não é duplicada por evento de análise no mesmo instante, filtro respeitado',()=>{
 const r={...T.recordHabitMark(habit,key,1,at('08:30'),'m'),tagIds:['x']},e={page:'Habituar',recordId:'h',kind:'habit-progress',at:at('08:30')+5,tagIds:['x']};
 assert.equal(T.dayTimeline([r],key,now,[e],['x']).length,1);assert.equal(T.dayTimeline([r],key,now,[e],['y']).length,0);
});
test('revisão antiga aproveita evento de criação se disponível, sem inventar horário',()=>{
 const r={page:'Avaliar',id:'v',name:'Revisão',tagIds:[],date:key,energy:4,mood:3};
 assert.equal(T.dayTimeline([r],key,now)[0].at,null);assert.equal(T.dayTimeline([r],key,now,[{page:'Avaliar',recordId:'v',kind:'created',at:at('21:00')}])[0].at,at('21:00'));
});
test('backup preserva marcações e horário das revisões e rejeita formatos inválidos',()=>{
 const cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+1));
 const c=vm.createContext({OrbitarTemporal:T});vm.runInContext(cut('const palettes=','const menus=')+cut('function orbitStatusOptions(','function orbitRowStatus(')+cut('function validateMapear(','function dailyBackupName('),c);
 const h=T.recordHabitMark(habit,key,1,at('08:00'),'m'),v={page:'Avaliar',id:'v',name:'Revisão',tagIds:[],date:key,energy:4,mood:3,reviewedAt:at('21:00')};
 const backup={version:1,theme:'Original',dark:false,grade:15,tags:[],records:[h,v]};
 const roundtrip=c.validateBackup(JSON.parse(JSON.stringify(backup)));assert.equal(roundtrip.records[0].habitMarkings[0].at,at('08:00'));assert.equal(roundtrip.records[1].reviewedAt,at('21:00'));
 assert.throws(()=>c.validateBackup({...backup,records:[{...h,habitMarkings:[{...h.habitMarkings[0],at:'08:00'}]}]}));
 assert.throws(()=>c.validateBackup({...backup,records:[{...v,reviewedAt:-1}]}));
});
test('marcação antiga direta não é ocultada por lançamento vinculado com horário conhecido',()=>{
 const r={...habit,logs:{[key]:2}},l={id:'l',page:'Lançar',name:'Água',when:at('10:28'),minutes:0,link:'h',progress:1,habitProgressMode:'positive',habitProgressDay:key,launchSessions:[]};
 const rows=T.dayTimeline([r,l],key,now);assert.equal(rows.filter(x=>x.page==='Habituar').length,2);assert.equal(rows.at(-1).at,null);assert.match(rows.at(-1).label,/2/);
});
test('vínculo do formulário sem duração grava horário em cada marcação, inclusive data retroativa no relatório impresso',()=>{
 assert.match(app,/commit\(OrbitarTemporal\.recordHabitMark\(fresh,key,value,Date\.now\(\),crypto\.randomUUID\(\)\)\)/);
 assert.match(app,/reviewedAt:r\.reviewedAt\?\?Date\.now\(\)/);
 assert.match(app,/day\(x\.at\)===key\?regionalTime\(x\.at\):regionalStamp\(x\.at\)/);
});
