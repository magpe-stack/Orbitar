'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../app.js'),'utf8'),css=fs.readFileSync(require.resolve('../styles.css'),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
class Node{
 constructor(tag,text=''){this.tagName=tag;this.textContent=text;this.children=[];this.dataset={};this.attributes={};this.hidden=false;}
 append(n){this.children.push(n);n.parentElement=this;}
 setAttribute(k,v){this.attributes[k]=String(v);}
}
function harness(){
 const host=new Node('section'),other=new Node('section');let saves=0,renders=0;
 const c=vm.createContext({el:(t,s,p)=>{const n=new Node(t,s);p?.append(n);return n},btn:(t,p,f)=>{const n=new Node('button',t);n.onclick=f;p.append(n);return n},save:()=>{saves++;return true},render:()=>renders++});
 vm.runInContext(cut('function renderCardBatchControls(','const orbitExpandedEntries=')+cut('const recordCardVisibility=','// Somente execuções temporais')+cut('function recordCardDefaultOpen(','let orbitalControlId='),c);
 function add(r,p=host){const a=new Node('article');p.append(a);const b=c.renderRecordHeading(a,r);const input=new Node('input');input.value='rascunho';a.append(input);return {a,b,input};}
 const sync=c.renderCardBatchControls(host,()=>host.children),tools=host.children[0],open=tools.children[0],close=tools.children[1];
 return {c,add,sync,host,other,open,close,get saves(){return saves},get renders(){return renders}};
}
test('all eight action lists use the common controls above records; archive groups also use them',()=>{
 const orbit=cut('function renderOrbit(w)','// Módulos operacionais');
 assert.match(orbit,/renderCardBatchControls\(historyHead,\(\)=>entries.children/);
 assert.match(orbit,/for\(const r of rows\)renderOrbitEntry\(entries,r\);syncBatch\(\)/);
 const a=cut('function operational(','let audio=null'),b=cut('function extendedPage(','// Backup portátil:'),archive=cut('function renderArchive(','function launchComplement(');
 for(const block of [a,b])assert.match(block,/renderCardBatchControls\(w,\(\)=>w.children/);
 assert.match(a,/syncBatch\(\);tick\(\)/);
 assert.match(b,/syncBatch\(\);agendaTick\(\)/);
 assert.match(archive,/renderCardBatchControls\(drawer,\(\)=>drawer.children/);
 assert.match(css,/\.isolated #workspace>\.card-batch-controls\{display:none\}/);
});
test('open and close all use actual setters for every record type without modifying records or draft fields',()=>{
 const h=harness(),records=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'].map((page,id)=>({page,id:String(id),name:page,...(id===0?{started:42}:{})})),before=JSON.stringify(records);
 const cards=records.map(r=>h.add(r));h.sync();
 assert.equal(h.open.disabled,false);assert.equal(h.close.disabled,false);
 h.open.onclick();for(const {a,b} of cards){assert.equal(a.dataset.expanded,'true');assert.equal(b.attributes['aria-expanded'],'true')}
 h.close.onclick();for(const {a,b,input} of cards){assert.equal(a.dataset.expanded,'false');assert.equal(b.attributes['aria-expanded'],'false');assert.equal(a.children[1],input);assert.equal(input.value,'rascunho')}
 assert.equal(JSON.stringify(records),before);assert.equal(h.saves,0);assert.equal(h.renders,0);
});
test('empty list disabled, hidden cards and other groups unaffected; rebuilt cards remember selection',()=>{
 const h=harness(),r={page:'Fazer',id:'a',name:'A'},s={page:'Fazer',id:'b',name:'B'},t={page:'Fazer',id:'c',name:'C'};
 assert.equal(h.open.disabled,true);assert.equal(h.close.disabled,true);
 const a=h.add(r),b=h.add(s),c=h.add(t,h.other);b.a.hidden=true;
 h.sync();h.open.onclick();
 assert.equal(a.a.dataset.expanded,'true');assert.equal(b.a.dataset.expanded,'false');assert.equal(c.a.dataset.expanded,'false');
 assert.equal(h.add(r,h.other).a.dataset.expanded,'true');
 h.close.onclick();assert.equal(h.add(r,h.other).a.dataset.expanded,'false');
 a.b.onclick();assert.equal(h.add(r,h.other).a.dataset.expanded,'true');
 h.host.children=h.host.children.filter(n=>!n.setCardExpanded);h.sync();assert.equal(h.open.disabled,true);assert.equal(h.close.disabled,true);
});
