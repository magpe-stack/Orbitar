'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../ressignificar/model.js'),P=require('../ressignificar/projections.js'),T=require('../temporal.js'),B=require('../ressignificar/bridge.js');
const day1='2026-12-25',day2='2026-12-26',mid=+new Date(day2+'T00:00:00'),m=60000,now=mid+10*3600000;
const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
function fixture(){
 const d=M.empty(),c=M.createCard(mid-120*m);c.title='Título confidencial';c.phrase='Crença secreta';d.cards.push(c);
 M.changeReflection(d,c.id,'start',{timed:true,now:mid-20*m});
 M.changeReflection(d,c.id,'pause',{now:mid-10*m});
 M.changeReflection(d,c.id,'start',{now:mid-5*m});
 M.changeReflection(d,c.id,'complete',{now:mid+15*m});
 // A revisão produz uma sessão separada, não uma contagem dupla.
 M.saveReview(d,c.id,null,{description:'Detalhe de revisão',before:95,after:80,nextAt:now+30*m},mid+25*m);
 const e=M.createEvidence(mid+30*m);e.fact='Evidência sigilosa';e.factDate='2025-01-01';c.evidences.push(e);c.updatedAt=mid+30*m;
 M.appendInterpretation(d,c.id,'Uma reinterpretação privada','',mid+35*m);
 return {d,c};
}
test('chronology shows saved marks at recorded time, a single revision and no invented duration',()=>{
 const {d}=fixture(),p=P.project(d,{now}),a=P.daySlice(p,day2,now);
 assert.equal(a.entries.length,4);
 assert.equal(a.entries.filter(x=>x.label==='Revisão registrada').length,1);
 assert.equal(a.entries.find(x=>x.label==='Evidência registrada').at,mid+30*m);
 assert.equal(a.entries.find(x=>x.label==='Evidência registrada').durationMs,null);
 assert.equal(a.entries.find(x=>x.label==='Revisão registrada').durationMs,null);
 assert.equal(a.entries.find(x=>x.label==='Sessão de reflexão concluída').finishedAt,mid+15*m);
 assert.ok(a.entries.every(x=>x.at!==null));
 assert.doesNotMatch(JSON.stringify(p),/Título confidencial|Crença secreta|Evidência sigilosa|Detalhe de revisão|Uma reinterpretação privada|xpToken|conviction|2025-01-01/);
});
test('cross-midnight sessions split at local midnight, pauses excluded and overlap consolidated without XP',()=>{
 const {d}=fixture(),p=P.project(d,{now}),a=P.daySlice(p,day1,now),b=P.daySlice(p,day2,now);
 assert.equal(a.entries.filter(x=>x.durationMs!==null).length,1);assert.equal(a.entries.find(x=>x.durationMs!==null).durationMs,15*m);
 assert.equal(b.entries.find(x=>x.durationMs!==null).durationMs,15*m);
 const tasks=[{id:'other',page:'Fazer',tagIds:[],gameIntervals:[[mid+5*m,mid+25*m]]}],regular=T.dailyData(tasks,day2,now);
 const total=T.summarizeDiary(regular.rows,b.rows);
 assert.equal(total.totalMs,25*m);assert.equal(total.byAction.Fazer,20*m);assert.equal(total.byAction.Ressignificar,5*m);
 assert.equal(total.xpUnits,regular.xpUnits);assert.throws(()=>T.summarize(b.rows));assert.equal(Object.hasOwn(T.rates,'Ressignificar'),false);
 const trend=T.dayComparison(tasks,day2,'week',[],now,p.intervals);
 assert.equal(trend.totalMs,40*m);assert.equal(trend.active,2);
 assert.equal(T.dayComparison(tasks,day2,'week',['public'],now,p.intervals).totalMs,0);
 assert.equal(T.dayTrend(tasks,day2,'week',[],now,p.intervals).currentMs,15*m);
});
test('unfinished and cancelled sessions never invent live time; cancelled time stays outside total',()=>{
 const {d,c}=fixture();
 M.changeReflection(d,c.id,'start',{timed:true,now:mid+60*m});M.changeReflection(d,c.id,'pause',{now:mid+70*m});
 let p=P.project(d,{now});assert.equal(P.daySlice(p,day2,now).entries.find(x=>x.label.includes('pausada')).durationMs,10*m);
 M.changeReflection(d,c.id,'start',{now:mid+80*m});p=P.project(d,{now});assert.equal(P.daySlice(p,day2,now).entries.find(x=>x.label.includes('andamento')).durationMs,10*m);
 M.changeReflection(d,c.id,'cancel',{now:mid+85*m});p=P.project(d,{now});
 const a=P.daySlice(p,day2,now);assert.equal(a.entries.find(x=>x.label.includes('cancelada')).durationMs,15*m);assert.equal(a.entries.find(x=>x.label.includes('cancelada')).outsideTotal,true);
 assert.equal(T.summarizeDiary([],a.rows).totalMs,15*m);
});
test('titles require explicit preference and request, tags remain separated, deletion and archiving reflect source',()=>{
 const {d,c}=fixture(),tag=M.saveTag(d,null,'Etiqueta íntima');M.setCardTags(d,c.id,[tag],mid+36*m);
 const other=M.createCard(mid+40*m);other.title='Outra';d.cards.push(other);
 assert.ok(!P.project(d,{now,showTitles:true}).marks.some(x=>x.name));
 M.updatePrivatePreferences(d,{showPrivateTitles:true});assert.equal(P.project(d,{now,showTitles:true,tag}).marks[0].name,c.title);
 assert.ok(P.project(d,{now,showTitles:false}).marks.every(x=>!x.name));
 assert.ok(P.project(d,{now,tag:'@untagged'}).marks.every(x=>x.cardId===other.id));
 c.archivedAt=mid+41*m;c.updatedAt=mid+41*m;assert.ok(P.project(d,{now,tag}).marks.length);
 d.cards=d.cards.filter(x=>x.id!==c.id);assert.equal(P.project(d,{now,tag}).marks.length,0);
 assert.equal(P.project(d,{now,tag}).intervals.length,0);
});
test('experience dates reflect the actual plan and observation, not the future review date',()=>{
 const {d,c}=fixture();const id=M.saveExperience(d,c.id,null,{description:'Plano particular',reviewDate:'2027-01-01'},mid+40*m);
 M.saveExperience(d,c.id,id,{description:'Plano particular',result:'Resultado confidencial',reviewDate:'2027-01-01'},mid+45*m);
 const p=P.project(d,{now}),a=P.daySlice(p,day2,now);
 assert.equal(a.entries.find(x=>x.label==='Experiência planejada').at,mid+40*m);
 assert.equal(a.entries.find(x=>x.label==='Observação registrada').at,mid+45*m);
 assert.doesNotMatch(JSON.stringify(p),/Plano particular|Resultado confidencial|2027-01-01/);
 assert.equal(P.daySlice(p,'2027-01-01',now).entries.length,0);
});
test('after encrypted restore the same derivation works, with no private history or new XP in common storage',async()=>{
 let state={records:[],gameProfile:{enabled:true}},raw=JSON.stringify(state),baseline=raw;
 const b=B.create({getState:()=>state,getBaseline:()=>baseline,readRaw:()=>raw,blocked:()=>false,canOperate:()=>true,save(){raw=JSON.stringify(state);baseline=raw;return true;}});
 await b.initialize('1234');await b.update(()=>fixture().d);const a=P.project(b.snapshot(),{now});b.lock();
 assert.throws(()=>b.snapshot(),/bloqueado/);assert.doesNotMatch(raw,/Título confidencial|Evidência sigilosa|intervals|xpToken|recordedAt/);
 assert.deepEqual(state.records,[]);assert.deepEqual(state.gameProfile,{enabled:true});
 await b.unlock('1234');assert.deepEqual(P.project(b.snapshot(),{now}),a);b.lock();
});
test('Meu Dia authenticated view, private filter, title preference, print redaction and lock purge',async()=>{
 class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.value='';this.textContent='';this.events={};this.attrs={};this.classList={add(){},toggle(){}};}
  append(n){n.parentElement=this;this.children.push(n)}
  replaceChildren(){this.children=[]}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,f){this.events[k]=f;}
  get all(){return this.children.flatMap(n=>[n,...n.all]);}
 }
 const {d,c}=fixture();M.updatePrivatePreferences(d,{showPrivateTitles:true});const tag=M.saveTag(d,null,'Etiqueta íntima');M.setCardTags(d,c.id,[tag],mid+36*m);
 let unlocked=false;const bridge={isUnlocked:()=>unlocked,snapshot:()=>structuredClone(d),unlock:async pass=>{if(pass!=='1234')throw Error();unlocked=true;},lock(){unlocked=false;}};
 const panel=new Node('section');const ctx=vm.createContext({document:{createElement:t=>new Node(t)},OrbitarTemporal:T,OrbitarRessignificarProjections:P,OrbitarRessignificarModel:M,state:{records:[{id:'public',page:'Fazer',name:'Tarefa pública',tagIds:[],gameIntervals:[[mid+5*m,mid+25*m]]}],analytics:{enabled:false},ressignificarVault:{}},getRessignificarBridge:()=>bridge,ressignificarDiaryClose:null,openPrivateOrbital(){},openOrbitalControl(){},openTagSelector(){}});
 const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
 vm.runInContext(cut('function validatePreferences(','function preferencesSettings(')+cut('function el(tag','function nextPalette(')+cut('function day(t=','function actualRange(')+cut('function duration(','function editor(page')+cut('function renderMyDay(','function printDataReport('),ctx);
 ctx.renderMyDay(panel);
 const input=panel.all.find(n=>n.type==='date');input.value=day2;input.onchange();
 const allText=()=>panel.all.map(n=>n.textContent).join(' '),total=()=>panel.all.find(n=>n.className==='myday-total').textContent;
 const click=t=>panel.all.find(n=>n.tagName==='button'&&n.textContent===t).onclick();
 assert.doesNotMatch(allText(),/Título confidencial|Etiqueta íntima|Revisão registrada/);assert.equal(total(),'00:20:00');
 click('Desbloquear');let pass=panel.all.find(n=>n.type==='password');pass.value='9999';await panel.all.find(n=>n.className==='actions myday-private-login').onsubmit({preventDefault(){}});assert.doesNotMatch(allText(),/Título confidencial/);
 pass=panel.all.find(n=>n.type==='password');pass.value='1234';await panel.all.find(n=>n.className==='actions myday-private-login').onsubmit({preventDefault(){}});
 assert.match(allText(),/Título confidencial/);assert.match(allText(),/Etiqueta íntima/);assert.equal(total(),'00:25:00');
 panel.dataset.printAll='true';panel.events.reportprint();assert.doesNotMatch(allText(),/Título confidencial|Etiqueta íntima/);assert.match(allText(),/Revisão registrada/);assert.equal(total(),'00:25:00');
 delete panel.dataset.printAll;panel.events.reportprint();
 const select=panel.all.find(n=>n.attrs['aria-label']==='Etiquetas privadas');select.value=tag;select.onchange();assert.equal(total(),'00:15:00');assert.doesNotMatch(allText(),/Tarefa pública/);
 ctx.ressignificarDiaryClose();assert.equal(unlocked,false);assert.doesNotMatch(allText(),/Título confidencial|Etiqueta íntima|Revisão registrada/);assert.equal(total(),'00:20:00');
});
