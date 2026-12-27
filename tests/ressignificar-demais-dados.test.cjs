'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../ressignificar/model.js'),R=require('../ressignificar/related-data.js'),D=require('../ressignificar/data.js');
const now=+new Date(2026,11,27,18),min=60000;
const read=f=>fs.readFileSync(f,'utf8');
function dayAgo(n,h=10){const d=new Date(now);d.setDate(d.getDate()-n);d.setHours(h,0,0,0);return +d;}
function fixture(){
 const d=M.empty(),c=M.createCard(dayAgo(12)),other=M.createCard(dayAgo(11));c.title='Título íntimo';c.phrase='Crença particular';c.conviction=88;other.title='Outra crença';other.phrase='Outra frase';d.cards.push(c,other);
 const tag=M.saveTag(d,null,'Etiqueta secreta');M.setCardTags(d,c.id,[tag],dayAgo(10));
 const publicRows=[];
 for(let n=6;n>=1;n--){
  const start=dayAgo(n),length=(7-n)*10*min;
  M.changeReflection(d,c.id,'start',{timed:true,now:start});
  M.changeReflection(d,c.id,'complete',{now:start+length});
  // perfect increasing rank association, all sessions overlap ten minutes.
  const f=start+length-10*min,elapsed=length+5*min;
  publicRows.push({id:'f'+n,page:'Focar',name:'Título público não exportado',tagIds:[],finished:f+elapsed,elapsed,focusIntervals:[[f,f+elapsed]]});
 }
 const e=M.createEvidence(dayAgo(1,14));e.fact='Evidência secreta';e.factDate='2020-01-01';c.evidences.push(e);c.updatedAt=e.recordedAt;
 M.saveExperience(d,c.id,null,{description:'Experiência confidencial'},dayAgo(1,15));
 M.saveReview(d,c.id,null,{description:'Revisão particular',before:80,after:70},dayAgo(1,16));
 other.archivedAt=dayAgo(1,17);other.updatedAt=other.archivedAt;
 return {d,c,other,tag,publicRows};
}
test('only nine related pages and both authorizations for joint time; public records read lazily',()=>{
 const {d,tag,publicRows}=fixture();let reads=0;const get=()=>{reads++;return publicRows;};
 assert.deepEqual(R.PAGES,['Panorama','Evolução','Reflexões','Ritmos','Descobertas','Correlações','Relatórios','Gerenciamento','Privacidade']);
 for(const p of R.PAGES.filter(x=>!['Gerenciamento','Privacidade'].includes(x)))assert.equal(R.query(d,{page:p,days:7,now,generalAuthorized:true,recordsProvider:get}),null);
 assert.equal(reads,0);assert.equal(R.query(d,{page:'Gerenciamento'}).inventory.cards,2);assert.equal(R.query(d,{page:'Privacidade'}).privacy.localAnalytics,false);assert.equal(reads,0);
 M.updatePrivatePreferences(d,{localAnalytics:true});const before=JSON.stringify(d);
 const own=R.query(d,{page:'Panorama',days:7,now,tag,recordsProvider:get});assert.equal(own.counts.cards,1);assert.equal(own.counts.completed,7);assert.equal(own.combined,null);assert.equal(reads,0);
 const merged=R.query(d,{page:'Panorama',days:7,now,tag,generalAuthorized:true,recordsProvider:get});assert.equal(reads,1);
 assert.deepEqual(merged.combined,{publicMs:240*min,privateMs:210*min,combinedMs:390*min,exclusivePrivateMs:150*min,overlapMs:60*min});
 assert.equal(merged.counts.completed,7);assert.equal(JSON.stringify(d),before);
 assert.doesNotMatch(JSON.stringify(merged),/Título íntimo|Crença particular|Etiqueta secreta|Título público|cardId|conviction|xpUnits|2020-01-01/);
 assert.throws(()=>R.query(d,{page:'Tarefas',now}));assert.equal(R.query(d,{page:'Relatórios',days:7,now,generalAuthorized:true,recordsProvider:get}).combined.combinedMs,390*min);
});
test('Pearson and Spearman require paired measured days and variation, omit current day and count overlap',()=>{
 const {d,publicRows}=fixture();M.updatePrivatePreferences(d,{localAnalytics:true});
 assert.equal(R.query(d,{page:'Correlações',days:7,now,recordsProvider:()=>{throw Error('unauthorized read')}}).correlation,null);
 const c=R.query(d,{page:'Correlações',days:7,now,generalAuthorized:true,recordsProvider:()=>publicRows}).correlation;
 assert.equal(c.paired,6);assert.equal(c.privateDays,6);assert.equal(c.focusDays,6);assert.equal(c.overlapDays,6);assert.ok(Math.abs(c.pearson-1)<1e-12);assert.ok(Math.abs(c.spearman-1)<1e-12);assert.equal(c.end,dayAgo(0,0)-1);
 assert.deepEqual(R.ranks([3,1,1,5]),[3,1.5,1.5,4]);
 assert.equal(R.pearson([1,2,3,4],[4,3,2,1]),null);assert.equal(R.pearson([1,1,1,1,1],[1,2,3,4,5]),null);
 const limited=R.query(d,{page:'Correlações',days:7,now,generalAuthorized:true,recordsProvider:()=>publicRows.slice(0,4)}).correlation;assert.equal(limited.paired,4);assert.equal(limited.pearson,null);assert.equal(limited.spearman,null);
});
test('rhythm and reflection history count a review once and expose no identifiers or private text',()=>{
 const {d,tag}=fixture();M.updatePrivatePreferences(d,{localAnalytics:true,showPrivateTitles:true});
 const a=R.query(d,{page:'Ritmos',days:7,now,tag}),h=R.query(d,{page:'Reflexões',days:7,now,tag});
 assert.equal(a.rhythm.total,7);assert.equal(a.rhythm.bands.reduce((n,x)=>n+x,0),7);assert.equal(a.rhythm.weekdays.reduce((n,x)=>n+x,0),7);
 assert.equal(h.events.filter(x=>x.kind==='Revisão registrada').length,1);assert.equal(h.events.filter(x=>x.kind==='Reflexão concluída').length,6);
 assert.equal(h.events.length,9);assert.ok(h.events.every(x=>Object.keys(x).sort().join(',')==='at,kind'));
 const manage=R.query(d,{page:'Gerenciamento'}).inventory;assert.equal(manage.reflections,6);assert.equal(manage.reviews,1);assert.equal(manage.privateTags,1);
 assert.doesNotMatch(JSON.stringify([a,h,manage]),/Título íntimo|Crença particular|Etiqueta secreta|Evidência secreta|Experiência confidencial|Revisão particular/);
 const discovery=R.query(d,{page:'Descobertas',days:7,now,tag});assert.equal(discovery.coverage.denominator,1);assert.equal(discovery.coverage.evidence,1);
 assert.equal(R.query(d,{page:'Evolução',days:7,now,tag}).comparison.metrics.completed.current,7);
});
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.hidden=false;this.disabled=false;this._text='';this.style={};this.dataset={};this.value='';this.classes=new Set();this.classList={add:(...x)=>x.forEach(k=>this.classes.add(k)),remove:k=>this.classes.delete(k),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)};}
 set textContent(x){this._text=String(x);this.children=[];}get textContent(){return [this._text,...this.children.map(c=>c.textContent)].join(' ');}
 append(x){this.appendChild(x)}appendChild(x){this.children.push(x);x.parent=this;return x;}replaceChildren(...xs){this.children=[];this._text='';xs.forEach(x=>this.append(x));}insertBefore(n,b){this.children.splice(this.children.indexOf(b),0,n);}
 setAttribute(k,v){this.attrs[k]=String(v)}removeAttribute(k){delete this.attrs[k];}addEventListener(k,f){this.listeners[k]=f;}removeEventListener(k,f){if(this.listeners[k]===f)delete this.listeners[k];}
 focus(){}click(){if(!this.disabled)return this.listeners.click?.();}showModal(){this.open=true;}close(){this.open=false;}closest(){return null;}
}
const find=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>find(c,p))];
function harness(d,page,opts={}){
 let unlocked=false,prints=0,reads=0;
 const bridge={isUnlocked:()=>unlocked,snapshot:()=>{if(!unlocked)throw Error();return structuredClone(d);},unlock:async key=>{if(key!=='0042')throw Error();unlocked=true;},update:async fn=>{if(!unlocked)throw Error();fn(d);},lock:()=>{unlocked=false;}};
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},OrbitarRessignificarRelated:R,OrbitarRessignificarModel:M,Date,innerHeight:900,confirm:()=>true});
 for(const f of ['help','related-data-ui'])vm.runInContext(read('ressignificar/'+f+'.js'),ctx);
 const panel=new Node('section'),view=ctx.OrbitarRessignificarRelatedUI.mount(panel,{page,bridge,clock:()=>now,recordsProvider:()=>{reads++;return opts.records||[]},generalEnabled:()=>!!opts.general,formatDate:String,formatDay:String,duration:String,onPrint:()=>prints++});
 const button=label=>find(panel,n=>n.tagName==='button'&&n._text===label)[0];
 async function unlock(key){const pass=find(panel,n=>n.type==='password')[0];pass.value=key;await find(panel,n=>n.tagName==='form')[0].listeners.submit({preventDefault(){}});}
 return {panel,view,button,unlock,get unlocked(){return unlocked},get prints(){return prints},get reads(){return reads}};
}
test('private tab authenticates, obtains consent, never exposes titles, and prints only generic content',async()=>{
 const {d,publicRows}=fixture(),h=harness(d,'Panorama',{general:true,records:publicRows});assert.doesNotMatch(h.panel.textContent,/Etiqueta secreta|Tempo privado/);
 await h.unlock('wrong');assert.equal(h.unlocked,false);assert.match(h.panel.textContent,/Não foi possível/);
 await h.unlock('0042');assert.match(h.panel.textContent,/Análises privadas desativadas/);assert.equal(h.reads,0);
 await h.button('Autorizar').click();assert.equal(d.preferences.localAnalytics,true);assert.match(h.panel.textContent,/Total consolidado/);assert.match(h.panel.textContent,/Etiqueta secreta/);
 h.view.print();assert.equal(h.prints,1);h.panel.dataset.printAll='true';h.panel.listeners.reportprint();assert.doesNotMatch(h.panel.textContent,/Etiqueta secreta|Título íntimo|Crença particular/);assert.match(h.panel.textContent,/Total consolidado/);
 delete h.panel.dataset.printAll;h.panel.listeners.reportprint();h.view.dispose();assert.equal(h.unlocked,false);assert.doesNotMatch(h.panel.textContent,/Etiqueta secreta|Total consolidado/);
});
test('inventory and privacy work without analytics; private revocation does not delete records',async()=>{
 const {d}=fixture(),m=harness(d,'Gerenciamento');await m.unlock('0042');assert.match(m.panel.textContent,/Inventário protegido/);assert.equal(m.reads,0);m.view.dispose();
 const p=harness(d,'Privacidade');await p.unlock('0042');assert.match(p.panel.textContent,/Análises locais privadas · Desativado/);await p.button('Ativar').click();assert.equal(d.preferences.localAnalytics,true);await p.button('Desativar').click();assert.equal(d.preferences.localAnalytics,false);assert.equal(d.cards.length,2);assert.equal(p.reads,0);p.view.dispose();
});
test('app integrates independent view lifecycle and offline scripts, leaving unsupported pages on general path',()=>{
 const app=read('app.js'),html=read('index.html'),sw=read('service-worker.js');
 assert.match(app,/relatedUI\?\.supports\(page\)/);assert.match(app,/ressignificarDiaryClose=closeRelated/);assert.match(app,/relatedView\.dispose\(\);relatedView=null/);assert.match(app,/onPrint:\(\)=>printDataReport\(page,privateHost\)/);
 assert.match(app,/OrbitarRessignificarRelatedUI\?\.supports\(current\)/);
 for(const name of ['related-data','related-data-ui']){assert.ok(html.includes('src="ressignificar/'+name+'.js"'));assert.ok(sw.includes('./ressignificar/'+name+'.js'));assert.doesNotMatch(read('ressignificar/'+name+'.js'),/\b(?:localStorage|indexedDB|sessionStorage|fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*[.(]|state\.records|awardXP/);}
});
test('actual data-page router isolates print targets and clears the private view on switching or lifecycle disposal',()=>{
 const src=read('app.js'),w=new Node('main');let disposals=0,refreshes=0,prints=[],mounts=0;
 const context={document:{querySelectorAll:()=>[]},state:{ressignificarVault:{},analytics:{enabled:false},records:[]},ressignificarDiaryClose:null,regionalStamp:String,regionalDate:String,duration:String,regionalWeek:()=>[0,1,2,3,4,5,6],getRessignificarBridge:()=>({}),render:()=>{},
 el:(t,x,p)=>{const n=new Node(t);if(x!==undefined)n.textContent=x;p?.append(n);return n;},
 btn:(x,p,fn)=>{const n=new Node('button');n.textContent=x;n.addEventListener('click',fn);p.append(n);return n;},
 printDataReport:(page,p)=>prints.push(p.textContent),renderDataContent:(page,p)=>{p.textContent='Conteúdo geral';p.refreshRecords=()=>{};},
 OrbitarRessignificarRelatedUI:{supports:p=>R.PAGES.includes(p),mount:(host,opts)=>{mounts++;host.textContent='Resultado protegido';return {dispose:()=>{disposals++;},refresh:()=>refreshes++,print:opts.onPrint};}}
 };
 vm.createContext(context);vm.runInContext(src.slice(src.indexOf('function renderDataPage('),src.indexOf('function renderDataContent(')),context);
 context.renderDataPage('Panorama',w);
 const button=n=>find(w,x=>x.tagName==='button'&&x._text===n)[0];
 assert.equal(mounts,0);button('Imprimir').click();assert.equal(prints[0].trim(),'Conteúdo geral');
 button('Ressignificar').click();assert.equal(mounts,1);button('Imprimir').click();assert.equal(prints[1].trim(),'Resultado protegido');
 const outer=find(w,x=>x.className==='panel data-panel')[0];outer.refreshRecords();assert.equal(refreshes,1);
 button('Geral').click();assert.equal(disposals,1);assert.doesNotMatch(w.textContent,/Resultado protegido/);assert.equal(context.ressignificarDiaryClose,null);
 button('Ressignificar').click();context.ressignificarDiaryClose();assert.equal(disposals,2);assert.doesNotMatch(w.textContent,/Resultado protegido/);
 const other=new Node('main');context.renderDataPage('Hábitos',other);assert.equal(find(other,x=>x.tagName==='button'&&x._text==='Ressignificar').length,0);
});
