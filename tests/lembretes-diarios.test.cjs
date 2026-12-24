'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../app.js'),'utf8'),css=fs.readFileSync(require.resolve('../styles.css'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8'),T=require('../temporal.js');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
const k='2026-12-24',t=(hour,minute=0,date=k)=>+new Date(date+'T'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+':00'),weekday=new Date(k+'T12:00:00').getDay();
const task=(id,date=k,extra={})=>({id,page:'Fazer',name:id,date,tagIds:[],...extra});
const habit=(id,extra={})=>({id,page:'Habituar',name:id,kind:'positive',days:[weekday],goal:1,tagIds:[],...extra});
const event=(id,when,extra={})=>({id,page:'Agendar',name:id,when,repeat:'none',tagIds:[],...extra});
const slots=[{id:'am',time:'08:30',period:'Manhã'},{id:'pm',time:'17:30',period:'Tarde'}];
function make({records=[],prefs={},privacy={},now=t(10),ready=true,unlocked=true}={}){
 let clock=now,saves=0;const opened=[],nodes={};
 for(const id of ['daily-reminder-panel','daily-reminder-toggle','daily-reminder-close','daily-reminder-prev','daily-reminder-next','daily-reminder-go','daily-reminder-title','daily-reminder-type','daily-reminder-count']){
  nodes[id]={id,textContent:'',hidden:true,disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=String(v)},addEventListener(k,f){this[k]=f},focus(){this.focused=true;}};
 }
 const ui={modal:false,isolated:false,phone:false,hidden:false};
 class Clock extends Date{static now(){return clock}}
 const ctx=vm.createContext({Date:Clock,OrbitarTemporal:T,state:{records:structuredClone(records),notificationPrefs:prefs,privacyPrefs:privacy},
  document:{get hidden(){return ui.hidden},body:{classList:{contains:n=>n==='isolated'&&ui.isolated}},documentElement:{classList:{contains:n=>n==='orbitar-phone'&&ui.phone}},querySelector:()=>ui.modal?{}:null},
  $:id=>nodes[id],vaultSession:unlocked?{}:null,vaultPending:null,storageInvalid:false,
  regionalDate:x=>String(x),regionalClock:x=>x,regionalTime:x=>new Date(x).toTimeString().slice(0,5),save(){saves++;return true},
  openOrbitalControl:(r,date,slotId)=>opened.push([r.id,date,slotId])});
 vm.runInContext(cut('function day(t=','// Intervalos reais')+cut('function occurrence(','function agendaTick(')+cut('function dailyReminderRows(','// Estatísticas derivadas dos registros')+cut('function validateNotificationPrefs(','function updateNotificationPrefs(')+cut('function validatePrivacyPrefs(','function updatePrivacyPrefs('),ctx);
 ctx.dailyReminderStartupFinished=ready;
 const list=()=>Array.from(ctx.dailyReminderRows(ctx.state.records,clock));
 const refresh=()=>ctx.refreshDailyReminders(clock);
 return {ctx,ui,nodes,opened,list,refresh,setTime:x=>clock=x,get saves(){return saves},click:id=>nodes['daily-reminder-'+id].onclick()};
}
test('only due-date tasks for today or earlier, not undated, future, archived, completed or in execution',()=>{
 const h=make({records:[task('today'),task('late','2026-12-23'),task('future','2026-12-25'),task('someday',''),task('done',k,{completedAt:t(9)}),task('running',k,{started:t(9)}),task('paused',k,{taskPaused:true}),task('archive',k,{archived:true}),{id:'idea',page:'Capturar',name:'Idea'}]});
 assert.deepEqual(h.list().map(r=>r.id),['late','today']);
 assert.match(h.list()[0].detail,/atrasada/);assert.ok(h.list().every(x=>x.due));
});
test('habits respect weekly days, frozen days, free period, linked completed slots and active timers',()=>{
 const h=make({records:[habit('day',{habitPeriod:'Dia'}),habit('night',{habitPeriod:'Noite'}),habit('done',{logs:{[k]:1}}),habit('frozen',{frozen:[k]}),habit('other',{days:[(weekday+1)%7]}),habit('running',{habitTimer:{status:'running'}}),habit('slots',{habitScheduleMode:'scheduled',habitSlots:slots,goal:2,habitCompletions:[{day:k,slotId:'am'}]}),habit('slots2',{habitScheduleMode:'scheduled',habitSlots:slots,goal:2,habitSlotTimers:{[k+':am']:{status:'paused'}}}),{id:'linked',page:'Lançar',link:'slots2',when:t(9),progress:1,habitProgressDay:k,habitProgressMode:'scheduled',habitProgressSlotId:'pm'}]});
 const rows=h.list();assert.deepEqual(rows.map(r=>r.id).sort(),['day','night','slots']);
 assert.equal(rows.find(r=>r.id==='day').due,true);assert.match(rows.find(r=>r.id==='day').detail,/sem meta/);
 assert.equal(rows.find(r=>r.id==='night').due,false);assert.equal(rows.find(r=>r.id==='slots').slotId,'pm');
});
test('today occurrences are derived from recurrence, explicit lead times and completed history without changing records',()=>{
 const records=[event('daily',t(11,0,'2026-12-20'),{repeat:'daily',alert:90}),event('weekly',t(13,0,'2026-12-17'),{repeat:'weekly'}),event('future',t(10,0,'2026-12-25')),event('past',t(8)),event('completed',t(8),{eventSessions:[{occurrence:t(8),intervals:[[t(8),t(9)]],method:'manual'}]}),event('running',t(9),{eventTimer:{status:'running',occurrence:t(9)}})];
 const h=make({records});const rows=h.list();assert.deepEqual(rows.map(r=>r.id),['past','daily','weekly']);
 assert.equal(rows[1].occurrence,t(11));assert.equal(rows[1].due,true);assert.equal(rows[2].due,false);
 assert.deepEqual(JSON.parse(JSON.stringify(h.ctx.state.records)),records);assert.equal(h.saves,0);
});
test('panel opens once at first launch; closing stays closed until new due occurrence; footer reopens',()=>{
 const h=make({records:[task('A'),event('B',t(11))]});h.refresh();
 const p=h.nodes['daily-reminder-panel'],toggle=h.nodes['daily-reminder-toggle'];assert.equal(p.hidden,false);assert.equal(toggle.textContent,'Lembretes (2)');
 h.click('close');assert.equal(p.hidden,true);h.refresh();assert.equal(p.hidden,true);
 h.setTime(t(11));h.refresh();assert.equal(p.hidden,false);assert.equal(h.nodes['daily-reminder-title'].textContent,'B');
 h.click('close');h.refresh();assert.equal(p.hidden,true);h.click('toggle');assert.equal(p.hidden,false);assert.equal(h.nodes['daily-reminder-go'].focused,true);
 assert.equal(h.saves,0);
});
test('Ir para targets the exact habit session, then closes without marking anything; completed items disappear',()=>{
 const h=make({records:[habit('Estudo',{habitScheduleMode:'scheduled',habitSlots:slots,goal:2})]});h.refresh();
 assert.equal(h.nodes['daily-reminder-count'].textContent,'1 de 2');h.click('next');assert.equal(h.nodes['daily-reminder-count'].textContent,'2 de 2');h.click('go');
 assert.deepEqual(h.opened,[['Estudo',k,'pm']]);assert.equal(h.nodes['daily-reminder-panel'].hidden,true);assert.equal(h.saves,0);
 h.ctx.state.records[0].habitCompletions=[{slotId:'am',day:k},{slotId:'pm',day:k}];h.refresh();assert.equal(h.nodes['daily-reminder-toggle'].hidden,true);
});
test('privacy, notification preferences, modal, isolation and login are respected; new day resets reminders',()=>{
 const h=make({records:[task('Segredo')],ready:false,unlocked:false,privacy:{hideReminderDetails:true}});h.refresh();
 assert.equal(h.nodes['daily-reminder-panel'].hidden,true);h.ctx.dailyReminderStartupFinished=true;h.refresh();assert.equal(h.nodes['daily-reminder-panel'].hidden,true);
 h.ctx.vaultSession={};h.ui.modal=true;h.refresh();assert.equal(h.nodes['daily-reminder-panel'].hidden,true);h.ui.modal=false;h.refresh();
 assert.equal(h.nodes['daily-reminder-title'].textContent,'Tarefa');assert.equal(h.nodes['daily-reminder-title'].title,'Tarefa');
 h.ui.isolated=true;h.refresh();assert.equal(h.nodes['daily-reminder-panel'].hidden,true);h.ui.isolated=false;h.refresh();
 assert.equal(h.nodes['daily-reminder-panel'].hidden,false);h.click('close');h.setTime(t(9,0,'2026-12-25'));h.refresh();assert.equal(h.nodes['daily-reminder-panel'].hidden,false);
 for(const pref of ['enabled','internal','daily']){h.ctx.state.notificationPrefs={[pref]:false};h.refresh();assert.equal(h.nodes['daily-reminder-toggle'].hidden,true);assert.equal(h.nodes['daily-reminder-panel'].hidden,true);h.ctx.state.notificationPrefs={};h.refresh();}
 assert.equal(h.ctx.validateNotificationPrefs(null).daily,true);assert.throws(()=>h.ctx.validateNotificationPrefs({daily:1}));
});
test('separate panel, no scroll or notification-permission dependency; immediate refresh and periodic backup-compatible settings',()=>{
 assert.match(html,/<aside id="daily-reminder-panel"[^>]*hidden>/);
 assert.match(html,/<button id="daily-reminder-toggle"[^>]*hidden>/);
 assert.match(css,/#daily-reminder-panel\{[^}]*position:fixed;[^}]*overflow:hidden/);
 assert.match(css,/#daily-reminder-panel:not\(\[hidden\]\)~#action-feedback/);
 assert.match(src,/setInterval\(refreshDailyReminders,15000\)/);
 assert.match(src,/notificationPrefs:validateNotificationPrefs\(x.notificationPrefs\)/);
 assert.match(src,/if\(typeof refreshDailyReminders==='function'\)refreshDailyReminders\(\)/);
});

test('title bar reserves a fixed close slot despite the global full-width aside button style',()=>{
 const header=css.match(/\.daily-reminder-head\{([^}]+)\}/)[1];
 const close=css.match(/#daily-reminder-close\{([^}]+)\}/)[1];
 const heading=css.match(/#daily-reminder-heading\{([^}]+)\}/)[1];
 assert.match(css,/aside button\{[^}]*width:100%/);
 assert.match(header,/display:grid;grid-template-columns:max-content minmax\(0,1fr\) max-content 32px/);
 for(const decl of ['width:32px','min-width:32px','max-width:32px','height:32px','padding:0','place-items:center','text-align:center'])assert.ok(close.includes(decl),decl);
 assert.match(heading,/white-space:nowrap;overflow:hidden;text-overflow:ellipsis/);
 assert.match(css,/#daily-reminder-count\{[^}]*white-space:nowrap/);
});
