'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
const functions=source.slice(source.indexOf('// Expansão independente para cada registro'),source.indexOf('// Estado exclusivamente visual,'));
const statuses=source.slice(source.indexOf('function orbitStatusOptions()'),source.indexOf('function normalizeOrbitStatuses('));
class Node{
 constructor(tag,text){this.tagName=tag.toUpperCase();this.textContent=text??'';this.children=[];this.dataset={};this.attributes={};this.hidden=false;this.className='';this.disabled=false;
  this.classList={toggle:(name,on)=>{const names=new Set(this.className.split(/\s+/).filter(Boolean));if(on)names.add(name);else names.delete(name);this.className=[...names].join(' ')},contains:name=>this.className.split(/\s+/).includes(name)};
 }
 append(n){this.children.push(n);n.parentElement=this;}
 setAttribute(k,v){this.attributes[k]=String(v);}
 descendants(){return this.children.flatMap(n=>[n,...n.descendants()]);}
 querySelectorAll(s){
  if(s==='.orbit-signal i')return this.descendants().filter(n=>n.tagName==='I'&&n.parentElement.classList.contains('orbit-signal'));
  if(s.startsWith('.'))return this.descendants().filter(n=>n.classList.contains(s.slice(1)));
  return [];
 }
 querySelector(s){return this.querySelectorAll(s)[0]||null}
}
const day='2026-12-23';
const base={id:'h',page:'Habituar',name:'Leitura',date:day,detail:'Meta atingida',tagIds:['saude']};
function make(){
 const host=new Node('div');const db=new Map([
  ['h',{id:'h',page:'Habituar',habitScheduleMode:'scheduled',status:'done'}],
  ['a',{id:'a',page:'Agendar',status:'late'}],
  ['@live-focus',{id:'@live-focus',page:'Focar',status:'running',liveFocus:true}]
 ]);
 const ui={opened:[],refresh:0,saves:0,progress:'1/2 sessões'};
 const c=vm.createContext({
  current:'Orbitar',state:{records:[...db.values()],tags:[{id:'saude',name:'Saúde'}]},
  el:(tag,text,parent)=>{const n=new Node(tag,text);parent?.append(n);return n;},
  btn:(text,parent,fn)=>{const n=new Node('button',text);n.type='button';n.onclick=fn;parent.append(n);return n;},
  regionalDate:d=>d.split('-').reverse().join('/'),
  orbitRecord:(id,page)=>{const r=db.get(id);return r&&(!page||r.page===page)?r:null;},
  orbitCardStatus:r=>r.status,
  orbitHabitProgress:()=>ui.progress,
  orbitStatusRefresh:()=>ui.refresh++,
  document:{querySelectorAll:s=>s==='.orbit-entry[data-orbit-id]'?host.children:[]},
  openOrbitalControl:(record,date)=>ui.opened.push([record.id,date]),
  save:()=>{ui.saves++;return true;}
 });
 vm.runInContext(statuses+functions,c);
 return {c,db,host,ui,card:r=>c.renderOrbitEntry(host,r)};
}
test('cartão nasce compacto com título e luz que representa o estado, detalhes ocultos',()=>{
 const h=make(),a=h.card(base),toggle=a.querySelector('.orbit-entry-toggle'),compact=a.querySelector('.orbit-status-dot');
 assert.equal(a.dataset.expanded,'false');assert.equal(toggle.attributes['aria-expanded'],'false');
 assert.equal(toggle.children[0].textContent,'Habituar · Leitura');
 assert.equal(compact.dataset.state,'done');assert.equal(compact.attributes['aria-label'],'Status: Concluído');
 const body=a.querySelector('.orbit-entry-details');assert.equal(body.hidden,true);assert.equal(toggle.attributes['aria-controls'],body.id);
 assert.equal(a.querySelectorAll('.orbit-signal i').length,6);
 assert.equal(a.querySelectorAll('.orbit-signal i').filter(x=>x.classList.contains('lit')).length,1);
 assert.deepEqual(h.ui.opened,[]);assert.equal(h.ui.saves,0);
});
test('expansão independente, preserva data e etiquetas, Abrir leva à ficha correta',()=>{
 const h=make(),a=h.card(base),b=h.card({...base,id:'a',page:'Agendar',name:'Consulta',detail:'Atrasado'});
 const toggle=a.querySelector('.orbit-entry-toggle'),body=a.querySelector('.orbit-entry-details');
 toggle.onclick();assert.equal(a.dataset.expanded,'true');assert.equal(body.hidden,false);
 assert.equal(b.dataset.expanded,'false');assert.equal(body.children[0].textContent,'23/12/2026 · Meta atingida');
 assert.equal(body.children[1].textContent,'Saúde');
 assert.deepEqual(h.ui.opened,[]);
 a.querySelector('.orbit-entry-open').onclick();assert.deepEqual(h.ui.opened,[['h',day]]);
 toggle.onclick();assert.equal(a.dataset.expanded,'false');assert.equal(body.hidden,true);
 assert.equal(h.ui.saves,0);
});
test('escolha sobrevive ao redesenho mas não se confunde com dia distinto ou previsão',()=>{
 const h=make(),a=h.card(base);a.querySelector('.orbit-entry-toggle').onclick();
 assert.equal(h.card(base).dataset.expanded,'true');
 assert.equal(h.card({...base,date:'2026-12-24'}).dataset.expanded,'false');
 assert.equal(h.card({...base,planned:true}).dataset.expanded,'false');
 h.card(base).querySelector('.orbit-entry-toggle').onclick();
 assert.equal(h.card(base).dataset.expanded,'false');
});
test('refresh atualiza semáforo compacto e completo, inclusive quando recolhido',()=>{
 const h=make(),a=h.card(base),dot=a.querySelector('.orbit-status-dot');
 for(const [status,label] of [['running','Executando'],['paused','Pausado'],['resting','Descansando'],['pending','Pendente'],['done','Concluído'],['late','Atrasado'],['inactive','Inativo']]){
  h.db.get('h').status=status;h.ui.progress='2/2 sessões';h.c.refreshOrbitSignals();
  assert.equal(a.dataset.expanded,'false');assert.equal(dot.dataset.state,status);assert.equal(dot.title,label);
  assert.equal(a.querySelector('.orbit-state-label').textContent,label);assert.equal(a.querySelector('.orbit-habit-progress').textContent,'2/2 sessões');
  const lit=a.querySelectorAll('.orbit-signal i').filter(x=>x.classList.contains('lit')).map(x=>x.dataset.state);
  assert.deepEqual(lit,status==='inactive'?[]:[status]);
 }
 a.querySelector('.orbit-entry-toggle').onclick();h.db.get('h').status='done';h.c.refreshOrbitSignals();
 assert.equal(a.dataset.expanded,'true');assert.equal(dot.dataset.state,'done');
});
test('sessão de foco permanece acessível e registro indisponível fica inativo',()=>{
 const h=make(),a=h.card({...base,page:'Focar',id:'@live-focus',name:'Foco livre'});
 assert.equal(a.querySelector('.orbit-status-dot').dataset.state,'running');
 a.querySelector('.orbit-entry-toggle').onclick();a.querySelector('.orbit-entry-open').onclick();
 assert.deepEqual(h.ui.opened,[['@live-focus',day]]);
 h.db.delete('@live-focus');h.c.refreshOrbitSignals();assert.equal(a.querySelector('.orbit-status-dot').dataset.state,'inactive');assert.equal(a.querySelector('.orbit-entry-open').disabled,true);
});
test('estilo compacto elimina altura mínima e conserva todas as cores do semáforo',()=>{
 assert.match(css,/\.orbit-entry\{display:block;position:relative;min-height:0/);
 assert.match(css,/\.orbit-entry-details\[hidden\]\{display:none!important\}/);
 assert.match(css,/\.orbit-entry\[data-expanded="true"\] \.orbit-status-dot\{display:none\}/);
 for(const [state,color] of [['running','#3696eb'],['paused','#9363d4'],['resting','#00cde8'],['pending','#eab308'],['done','#168a32'],['late','#dc4242'],['inactive','#999999']]){
  assert.ok(css.includes('.orbit-status-dot[data-state='+state+']{background:'+color));
 }
 assert.match(source,/for\(const r of rows\)renderOrbitEntry\(entries,r\)/);
 assert.match(source,/if\(typeof orbitExpandedEntries!=='undefined'\)orbitExpandedEntries.clear\(\)/);
});
