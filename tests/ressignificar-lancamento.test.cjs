'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const M=require('../ressignificar/model.js'),B=require('../ressignificar/bridge.js'),P=require('../ressignificar/projections.js'),D=require('../ressignificar/data.js'),R=require('../ressignificar/related-data.js'),T=require('../temporal.js'),I=require('../backup-integrity.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),src=read('app.js'),cut=(x,y)=>src.slice(src.indexOf(x),src.indexOf(y,src.indexOf(x))),copy=x=>JSON.parse(JSON.stringify(x));
const secret='0042',m=60000,unit=3600000,date=new Date();date.setDate(date.getDate()-1);date.setHours(9,0,0,0);
const N=+date,now=N+90*m,day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const game=vm.createContext({OrbitarTemporal:T});vm.runInContext(cut('function gameCatalog(','function gameSettingsWindow('),game);
test('complete private workflow, associated records, nonduplicated diary time, exactly-once XP and verified backup restore',async()=>{
 let state={version:1,theme:'Jade',dark:true,grade:15,tags:[],records:[{id:'f',page:'Focar',name:'Sessão pública',tagIds:[],finished:N+35*m,elapsed:10*m,focusIntervals:[[N+25*m,N+35*m]]}],gameProfile:{enabled:true,xp:3,xpUnits:5*unit,xpSpent:2,activityMs:480*unit},analytics:{enabled:true},orbitCredentials:{},orbitVault:null};
 let raw=JSON.stringify(state);
 const bridge=()=>B.create({getState:()=>state,getBaseline:()=>raw,readRaw:()=>raw,blocked:()=>false,rewardCompletions:game.rewardPrivateCompletions,save(){raw=JSON.stringify(state);return true;}});
 let b=bridge(),id,ex,reviewId;await b.initialize(secret);
 await b.update(d=>{const c=M.createCard(N);id=c.id;c.title='Título íntimo de teste';c.phrase='Crença fictícia privada';c.context='Contexto confidencial';c.conviction=75;d.cards.push(c);});
 await b.update(d=>{const c=d.cards[0];c.origin.who={state:'answered',text:'Origem privada'};c.origin.age={state:'unknown',text:''};c.updatedAt=N+m;});
 const link={page:'Focar',recordId:'f',occurrenceId:null};
 await b.update(d=>{const c=d.cards[0],e=M.createEvidence(N+2*m);e.fact='Fato privado';e.link=link;c.evidences.push(e);c.updatedAt=e.recordedAt;});
 await b.update(d=>{M.appendInterpretation(d,id,'Descrição contextualizada privada','',N+3*m);});
 await b.update(d=>{ex=M.saveExperience(d,id,null,{description:'Experiência privada',link},N+4*m);});
 await b.update(d=>{M.saveExperience(d,id,ex,{description:'Experiência privada',link,result:'Observação privada'},N+5*m);});
 await b.update(d=>{const tag=M.saveTag(d,null,'Etiqueta confidencial');M.setCardTags(d,id,[tag],N+6*m);M.setToolLink(d,id,{tool:'Mapeadora',containerId:'mapa',itemId:null},true,N+7*m);M.updatePrivatePreferences(d,{localAnalytics:true,reminders:true,reminderLead:15});});
 a.equal(state.gameProfile.xp,3);
 const act=(kind,at,timed=false)=>b.update(d=>{M.changeReflection(d,id,kind,{timed,now:N+at*m});});
 await act('start',20,true);await act('pause',30);await act('start',35);await act('complete',45);
 a.equal(state.gameProfile.xp,4);await act('start',50);await act('complete',51);a.equal(state.gameProfile.xp,5);
 const nextAt=N+2*86400000;
 await b.update(d=>{reviewId=M.saveReview(d,id,null,{description:'Revisão privada',before:75,after:75,nextAt},N+60*m);});
 await b.update(d=>{M.saveReview(d,id,reviewId,{description:'Revisão corrigida privada',before:75,after:75,nextAt},N+61*m);});
 a.equal(b.lastReward(),0);a.equal(state.gameProfile.xp,6);a.equal(state.gameProfile.activityMs,480*unit);a.equal(state.gameProfile.completionCredits.length,3);
 const snap=b.snapshot(),r=D.report(snap,{days:7,now,redact:true});
 a.deepEqual(r.counts,{cards:1,active:1,archived:0,reflections:2,reviews:1,completed:3,evidences:1,versions:1,experiences:1,observations:1,scheduled:1,overdue:0,timeMs:20*m});
 const linked=R.query(snap,{page:'Panorama',days:7,now,generalAuthorized:true,recordsProvider:()=>state.records});
 a.deepEqual(linked.combined,{publicMs:10*m,privateMs:20*m,combinedMs:25*m,exclusivePrivateMs:15*m,overlapMs:5*m});
 const projection=P.project(snap,{now}),slice=P.daySlice(projection,day,now);
 a.equal(slice.entries.filter(x=>x.label==='Revisão registrada').length,1);
 a.equal(T.summarizeDiary(T.dailyData(state.records,day,now).rows,slice.rows).totalMs,25*m);
 const sensitive=/Título íntimo de teste|Crença fictícia privada|Contexto confidencial|Origem privada|Fato privado|Descrição contextualizada privada|Experiência privada|Observação privada|Etiqueta confidencial|Revisão corrigida privada/;
 for(const value of [raw,JSON.stringify(r),JSON.stringify(linked),JSON.stringify(projection)])a.doesNotMatch(value,sensitive);
 const ctx=vm.createContext({Date,TextEncoder,state,OrbitarBackupIntegrity:I,flushMapear(){},collectPrefs:()=>({}),validateBackup:x=>x.state});
 vm.runInContext(cut('function backupPayload(','function directoryStore(')+cut('async function readOrbitarFile(','function chooseOrbitarFile('),ctx);
 const backup=await ctx.checkedBackupPayload(now,false),doc=JSON.parse(backup);
 a.equal(await I.verify(doc),true);a.doesNotMatch(backup,sensitive);a.equal(Object.hasOwn(doc.state,'ressignificarOrbital'),false);
 const {next,verified}=await ctx.readOrbitarFile({name:'teste.json',size:Buffer.byteLength(backup),text:async()=>backup});
 a.equal(verified,true);b.lock();state=copy(next);raw=JSON.stringify(state);b=bridge();const prev=raw;
 await a.rejects(b.unlock('1111'),/senha incorreta|inválido/);a.equal(raw,prev);await b.unlock(secret);a.deepEqual(b.snapshot(),snap);
 a.deepEqual(state.ressignificarOrbital,M.orbitalIndex(snap,state.ressignificarVault));a.equal(state.gameProfile.xp,6);a.equal(b.lastReward(),0);a.doesNotMatch(raw,sensitive);b.lock();
});
test('consultative data perspectives have mutually exclusive selection and retain mounted filter state',()=>{
 class Node{
  constructor(){this.children=[];this.hidden=false;this.attrs={};this.classes=new Set();this.classList={add:(...xs)=>xs.forEach(x=>this.classes.add(x)),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};}
  setAttribute(k,v){this.attrs[k]=v;}replaceChildren(...xs){this.children=xs;}
 }
 let timeRenders=0,recordRefresh=0,timeRefresh=0;
 const ctx=vm.createContext({state:{analytics:{enabled:true}},el(tag,txt,parent){const n=new Node();parent.children.push(n);return n;},btn(label,parent,fn){const n=new Node();n.label=label;n.click=fn;parent.children.push(n);return n;},renderDataContent(page,p){p.refreshRecords=()=>recordRefresh++;},renderTemporalData(page,p){timeRenders++;p.filter='30';p.refreshRecords=()=>timeRefresh++;}});
 vm.runInContext(cut('function renderGeneralDataPage(','function refreshAnalyticsReports('),ctx);
 const panel=new Node();ctx.renderGeneralDataPage('Panorama',panel);
 const [tabs,records,time]=panel.children,[r,t]=tabs.children;
 a.equal(r.attrs['aria-pressed'],'true');a.equal(t.attrs['aria-pressed'],'false');a.equal(time.hidden,true);a.equal(timeRenders,0);
 t.click();a.equal(r.attrs['aria-pressed'],'false');a.equal(t.attrs['aria-pressed'],'true');a.equal(records.hidden,true);a.equal(time.hidden,false);a.equal(timeRenders,1);
 time.filter='90';t.click();a.equal(timeRefresh,0);r.click();panel.refreshRecords();a.equal(recordRefresh,1);a.equal(timeRefresh,0);
 t.click();a.equal(timeRenders,1);a.equal(time.filter,'90');a.equal(timeRefresh,1);panel.refreshRecords();a.equal(timeRefresh,2);a.equal(recordRefresh,2);
 a.equal(r.classes.has('active'),false);a.equal(t.classes.has('active'),true);
});
test('release roadmap and documentation match real features and count every FAQ entry',()=>{
 const plan=JSON.parse(read('docs/ressignificar/integracoes.json')),faq=read('faq.html'),help=read('ressignificar/help.js');
 a.equal(plan.versaoMarco,'1.20.5');a.equal(plan.marcos.filter(x=>x.estado==='concluido').length,25);
 a.ok(faq.includes((faq.match(/<details\b/g)||[]).length+' perguntas e respostas'));
 for(const doc of ['README.md','manual.html']){const s=read(doc);a.match(s,/Ressignificar: por onde começar/);a.match(s,/b4XEHUTnI4w/);a.match(s,/1 XP/);}
 a.match(help,/nextReview:[^\n]*lembretes privados ativos/);a.match(read('orbit/architecture.js'),/v1\.20\.5; baseado/);
});
