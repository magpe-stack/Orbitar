'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const M=require('../ressignificar/model.js'),D=require('../ressignificar/data.js'),B=require('../ressignificar/bridge.js');
const now=+new Date('2026-12-26T18:00:00'),minute=60000,day=86400000,base=now-10*day;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function fixture(){
 const d=M.empty();const a=M.createCard(base),b=M.createCard(base+1);
 a.title='Título privado A';a.phrase='Frase íntima A';a.conviction=0;a.origin.who={state:'answered',text:'Origem íntima'};a.origin.age={state:'unknown',text:''};
 b.title='Título privado B';b.phrase='Frase íntima B';d.cards.push(a,b);const tag=M.saveTag(d,null,'Etiqueta íntima');M.setCardTags(d,a.id,[tag],base+2);
 const ev=M.createEvidence(base+5);ev.fact='Fato secreto';ev.factDate='2020-01-01';a.evidences.push(ev);a.updatedAt=base+5;
 M.saveExperience(d,a.id,null,{description:'Experiência secreta'},base+10);
 M.appendInterpretation(d,a.id,'Versão secreta','',now-120*minute);
 const recent=M.createEvidence(now-110*minute);recent.fact='Fato recente privado';a.evidences.push(recent);a.updatedAt=recent.recordedAt;
 M.changeReflection(d,a.id,'start',{timed:true,now:now-100*minute});M.changeReflection(d,a.id,'pause',{now:now-80*minute});M.changeReflection(d,a.id,'start',{now:now-70*minute});M.changeReflection(d,a.id,'complete',{now:now-50*minute});
 M.changeReflection(d,b.id,'start',{timed:true,now:now-90*minute});M.changeReflection(d,b.id,'complete',{now:now-60*minute});
 M.saveReview(d,a.id,null,{description:'Revisão secreta',before:0,after:null},now-40*minute);
 M.saveReview(d,a.id,null,{description:'Revisão mais recente',before:55,after:50,nextAt:now+day},now-30*minute);
 M.saveExperience(d,a.id,a.experiences[0].id,{description:'Experiência secreta',result:'Observação secreta',reviewDate:'2027-01-02'},now-20*minute);
 M.saveReview(d,b.id,null,{description:'Revisão B',before:99,after:90,nextAt:now+day},now-15*minute);
 b.archivedAt=now-10*minute;b.updatedAt=b.archivedAt;
 return {d,a,b,tag};
}
test('separate snapshot counts and period activity counts; review counted once, overlapping reflection time union',()=>{
 const {d}=fixture(),r=D.report(d,{now,days:7});
 assert.deepEqual(r.counts,{cards:2,active:1,archived:1,reflections:2,reviews:3,completed:5,evidences:1,versions:1,experiences:0,observations:1,scheduled:1,overdue:0,timeMs:50*minute});
 assert.equal(r.experiences.length,1);assert.equal(r.experiences[0].plannedInRange,false);assert.equal(r.experiences[0].observationInRange,true);
 assert.equal(r.reviews.filter(x=>x.nextAt!==null).length,1);
 assert.equal(D.report(d,{now}).counts.evidences,2);
 assert.equal(D.report(d,{now}).counts.experiences,1);
 assert.equal(D.report(d,{now,status:'archived'}).counts.scheduled,0);
 const boundary=D.bounds(7,now),local=new Date(now);local.setHours(0,0,0,0);local.setDate(local.getDate()-6);assert.equal(boundary.start,+local);
 assert.throws(()=>D.bounds(8,now));assert.throws(()=>D.report(null,{now}));
});
test('filtered identity stable across tags and status; current origins not inferred from period',()=>{
 const {d,a,b,tag}=fixture(),all=D.report(d,{now}),selected=D.report(d,{now,tag,days:7});
 assert.equal(selected.cards.length,1);assert.equal(selected.cards[0].cardId,a.id);
 assert.equal(selected.cards[0].name,all.cards.find(x=>x.cardId===a.id).name);
 assert.deepEqual(selected.origins[0].states,{who:'answered',age:'unknown',situation:'unanswered',intent:'unanswered'});
 assert.equal(D.report(d,{now,tag:'@untagged'}).cards[0].cardId,b.id);assert.equal(D.report(d,{now,status:'archived',tag}).cards.length,0);
 assert.doesNotMatch(JSON.stringify(all),/Título privado|Frase íntima|Origem íntima|Fato secreto|Experiência secreta|Versão secreta|Revisão secreta|Observação secreta|Etiqueta íntima|xpToken/);
});
test('evolution only queries a selected card, retains zero and missing distinctly, no averages or fabricated timestamps',()=>{
 const {d,a,b}=fixture(),r=D.report(d,{now}),s=D.evolution(r,a.id);
 assert.equal(s.card.conviction,0);assert.equal(s.reviews.length,2);assert.deepEqual(s.reviews.map(x=>[x.before,x.after]),[[0,null],[55,50]]);
 assert.equal(s.versions.length,1);assert.ok(s.reviews.every(x=>x.cardId===a.id));assert.equal(D.evolution(r,b.id).reviews.length,1);
 assert.deepEqual(D.evolution(r,'unknown'),{card:null,reviews:[],versions:[]});
});
test('titles require preference and request; printable projection drops convictions, private titles and dates',()=>{
 const {d}=fixture();assert.ok(D.report(d,{now,showTitles:true}).cards.every(x=>x.name.startsWith('Reflexão privada')));
 M.updatePrivatePreferences(d,{showPrivateTitles:true});assert.ok(D.report(d,{now,showTitles:true}).cards.some(x=>x.name==='Título privado A'));
 const r=D.report(d,{now,showTitles:true,redact:true});
 assert.ok(r.cards.every(x=>x.conviction===null&&x.name.startsWith('Reflexão privada')&&x.nextAt===null));
 assert.ok(r.reviews.every(x=>x.before===null&&x.after===null&&x.nextAt===null));assert.ok(r.evidences.every(x=>x.factDate===null));assert.ok(r.experiences.every(x=>x.reviewDate===null));
 assert.doesNotMatch(JSON.stringify(r),/Título privado|2020-01-01|2027-01-02|Etiqueta íntima/);
});
test('deletion and review correction recompute without movement of original dates or ledger changes',()=>{
 const {d,a,b}=fixture();const prior=D.report(d,{now});const rid=a.reviews[0].id;
 M.saveReview(d,a.id,rid,{description:'Corrigida',before:0,after:0},now-5*minute);
 const corrected=D.report(d,{now});assert.equal(corrected.counts.completed,prior.counts.completed);assert.equal(corrected.reviews.find(x=>x.id===rid).at,prior.reviews.find(x=>x.id===rid).at);
 d.cards.splice(d.cards.indexOf(b),1);assert.equal(D.report(d,{now}).counts.completed,3);
});
test('encrypted restore reproduces report without publishing personal data',async()=>{
 const {d}=fixture();let state={records:[],gameProfile:{enabled:true}},raw=JSON.stringify(state),baseline=raw;
 const b=B.create({getState:()=>state,getBaseline:()=>baseline,readRaw:()=>raw,blocked:()=>false,canOperate:()=>true,save(){raw=JSON.stringify(state);baseline=raw;return true;}});
 await b.initialize('1234');await b.update(()=>d);const before=raw,r=D.report(b.snapshot(),{now});
 assert.equal(raw,before);assert.deepEqual(state.records,[]);assert.deepEqual(state.gameProfile,{enabled:true});
 b.lock();assert.throws(()=>b.snapshot());assert.doesNotMatch(raw,/Título privado|Fato secreto|Origem íntima|xpToken|conviction/);
 await b.unlock('1234');assert.deepEqual(D.report(b.snapshot(),{now}),r);b.lock();
});
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.hidden=false;this.disabled=false;this._text='';this.style={};this.dataset={};this.value='';const c=new Set();this.classList={add:(...x)=>x.forEach(k=>c.add(k)),remove:k=>c.delete(k),toggle:(k,on)=>on?c.add(k):c.delete(k)};}
 set textContent(x){this._text=String(x);this.children=[];}get textContent(){return [this._text,...this.children.map(x=>x.textContent)].join(' ');}
 append(x){this.appendChild(x)}appendChild(x){this.children.push(x);x.parent=this;return x;}replaceChildren(){this.children=[];this._text='';}
 setAttribute(k,v){this.attrs[k]=String(v)}removeAttribute(k){delete this.attrs[k]}
 addEventListener(k,f){this.listeners[k]=f;}removeEventListener(k,f){if(this.listeners[k]===f)delete this.listeners[k];}
 focus(){}click(){if(!this.disabled)return this.listeners.click?.();}showModal(){this.open=true}close(){this.open=false;this.listeners.close?.();}
}
const find=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>find(c,p))];
function harness(d,options={}){
 let unlocked=false,opens=[],printed=0,reopened=0;
 const bridge={isUnlocked:()=>unlocked,snapshot:()=>structuredClone(d),unlock:async p=>{if(p!=='1234')throw Error();unlocked=true;},lock(){unlocked=false;}};
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},OrbitarRessignificarModel:M,OrbitarRessignificarData:D,Date,innerHeight:900,confirm:()=>true});
 for(const f of ['help','data-ui'])vm.runInContext(read('ressignificar/'+f+'.js'),ctx);
 const panel=new Node('section'),view=ctx.OrbitarRessignificarDataUI.mount(panel,{bridge,clock:()=>now,formatDate:t=>String(t),formatDay:t=>String(t),duration:t=>String(t),openCard:id=>opens.push(id),onPrint:()=>printed++,onReopen:()=>reopened++,...options});
 const get=label=>find(panel,n=>n.tagName==='button'&&n._text===label)[0],select=label=>find(panel,n=>n.tagName==='select'&&n.attrs['aria-label']===label)[0];
 const authenticate=async pass=>{const field=find(panel,n=>n.type==='password')[0];field.value=pass;await find(panel,n=>n.tagName==='form')[0].listeners.submit({preventDefault(){}});};
 const pick=(label,v)=>{const s=select(label);s.value=v;s.listeners.change();};
 return {panel,view,get,select,pick,authenticate,opens,get printed(){return printed},get unlocked(){return unlocked},get reopened(){return reopened}};
}
test('protected data UI authenticates, covers seven tabs and guards individual evolution/printing/locking',async()=>{
 const {d,a,b,tag}=fixture();M.updatePrivatePreferences(d,{showPrivateTitles:true});const h=harness(d);
 assert.doesNotMatch(h.panel.textContent,/Título privado|Evidência|Etiqueta íntima/);assert.equal(h.get('Imprimir'),undefined);
 await h.authenticate('9999');assert.equal(h.unlocked,false);assert.match(h.panel.textContent,/Não foi possível/);
 await h.authenticate('1234');assert.equal(h.unlocked,true);assert.match(h.panel.textContent,/Sessões concluídas/);
 for(const name of ['Panorama','Crenças','Origens','Evidências','Evolução','Experiências','Revisões']){assert.ok(h.get(name),name);h.get(name).click();assert.equal(h.get(name).attrs['aria-pressed'],'true');}
 h.get('Crenças').click();assert.match(h.panel.textContent,/Título privado A/);h.get('Título privado A').click();assert.deepEqual(h.opens,[a.id]);
 h.get('Origens').click();assert.match(h.panel.textContent,/Respondida/);assert.doesNotMatch(h.panel.textContent,/Origem íntima/);
 h.get('Evolução').click();assert.match(h.panel.textContent,/Selecione uma crença/);h.pick('Crença',a.id);assert.match(h.panel.textContent,/Convicção na ficha: 0%/);assert.match(h.panel.textContent,/55%/);assert.match(h.panel.textContent,/Não informado/);assert.doesNotMatch(h.panel.textContent,/99%/);
 h.get('Imprimir').click();assert.equal(h.printed,1);
 h.panel.dataset.printAll='true';h.panel.listeners.reportprint();assert.match(h.panel.textContent,/Reflexão privada 1/);assert.doesNotMatch(h.panel.textContent,/Título privado|Etiqueta íntima|55%|Convicção na ficha/);
 delete h.panel.dataset.printAll;h.panel.listeners.reportprint();assert.match(h.panel.textContent,/55%/);
 h.get('Crenças').click();h.pick('Etiquetas',tag);assert.match(h.panel.textContent,/Título privado A/);assert.equal(h.get('Título privado B'),undefined);
 h.get('Bloquear').click();assert.equal(h.unlocked,false);assert.doesNotMatch(h.panel.textContent,/Título privado|Etiqueta íntima|55%/);
 await h.authenticate('1234');h.view.dispose();assert.equal(h.unlocked,false);assert.doesNotMatch(h.panel.textContent,/Título privado|Etiqueta íntima|55%/);h.get('Reabrir').click();assert.equal(h.reopened,1);
});
test('pagination covers all rows and printing bypasses pagination without leaking title or tag strings',async()=>{
 const d=M.empty();for(let i=0;i<12;i++){const c=M.createCard(now-i*minute);c.title='Título secreto '+i;c.phrase='Texto pessoal '+i;d.cards.push(c);}
 const h=harness(d);await h.authenticate('1234');h.get('Crenças').click();const count=()=>find(h.panel,n=>n.className==='rs-data-card-link').length;
 assert.equal(count(),5);h.get('Próximo').click();assert.equal(count(),5);h.get('Próximo').click();assert.equal(count(),2);assert.equal(h.get('Próximo').disabled,true);
 h.panel.dataset.printAll='true';h.panel.listeners.reportprint();assert.equal(find(h.panel,n=>n.tagName==='tbody')[0].children.length,12);assert.doesNotMatch(h.panel.textContent,/Título secreto|Texto pessoal/);
 delete h.panel.dataset.printAll;h.panel.listeners.reportprint();assert.equal(count(),2);h.view.dispose();
});
test('app registers the new page and both scripts in the offline core, keeping private view lifecycle and previous correction',()=>{
 const app=read('app.js'),html=read('index.html'),sw=read('service-worker.js');
 assert.match(app,/Dados:\['Meu Dia','Ressignificações'/);assert.match(app,/if\(page==='Ressignificações'\)/);assert.match(app,/ressignificarDiaryClose=\(\)=>view.dispose\(\)/);
 assert.match(app,/\['Ressignificar','Meu Dia','Ressignificações'\]\.includes\(current\)/);
 for(const f of ['data','data-ui']){assert.ok(html.includes('src="ressignificar/'+f+'.js"'));assert.ok(sw.includes('./ressignificar/'+f+'.js'));}
 for(const p of ['ressignificar/data.js','ressignificar/data-ui.js'])assert.doesNotMatch(read(p),/\b(?:localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*[.(]|state\.records|awardXP/);
});
