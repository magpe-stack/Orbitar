'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
const pages=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'];
const section=s.slice(s.indexOf('// Estado exclusivamente visual,'),s.indexOf('function markOrbitalControl'));
class Node{
 constructor(tag,text){this.tagName=tag.toUpperCase();this.textContent=text??'';this.children=[];this.dataset={};this.attributes={};}
 append(n){this.children.push(n);n.parentNode=this;}
 setAttribute(k,v){this.attributes[k]=String(v);}
}
function setup(){
 const ui={renders:0,saveCalls:0,page:null,clocks:[],focusClock:new Node('div'),focusStatus:new Node('div'),now:5000};
 const c=vm.createContext({
  el:(tag,text,parent)=>{const e=new Node(tag,text);parent?.append(e);return e},
  btn:(text,parent,fn)=>{const b=new Node('button',text);b.type='button';b.onclick=fn;parent.append(b);return b},
  recordViewChoices:new Map(),activeTag:'x',
  render(page){ui.renders++;ui.page=page},save(){ui.saveCalls++;return true},
  state:{focus:null},Date:{now:()=>ui.now},duration:n=>String(n),
  document:{querySelectorAll:q=>q==='.live-clock'?ui.clocks:[]},
  $:id=>id==='focus-clock'?ui.focusClock:id==='focus-state'?ui.focusStatus:null,
  flushExternalRecords(){},flushRecordRefresh(){},refreshOrbitSignals(){},recoverFocus(){return null},
  syncRestNotice(){},syncFocusRest(){},
 });
 vm.runInContext(section,c);
 const tick=s.match(/^function tick\(\)\{.*$/m)[0];vm.runInContext(tick,c);
 return {c,ui,heading(record){const a=new Node('article'),b=c.renderRecordHeading(a,record);return {a,b}}};
}
test('fichas de todas as ações registradas começam recolhidas e alternam individualmente',()=>{
 const h=setup();
 const cards=pages.map((page,i)=>h.heading({page,id:String(i),name:'Ficha '+page}));
 for(const {a,b} of cards){assert.equal(a.dataset.expanded,'false');assert.equal(b.attributes['aria-expanded'],'false');assert.equal(b.children[0].textContent.startsWith('Ficha '),true);}
 cards[1].b.onclick();
 assert.equal(cards[1].a.dataset.expanded,'true');
 assert.equal(cards[1].b.attributes['aria-expanded'],'true');
 for(const [i,{a}] of cards.entries())if(i!==1)assert.equal(a.dataset.expanded,'false');
 cards[1].b.onclick();assert.equal(cards[1].a.dataset.expanded,'false');
 assert.equal(h.ui.renders,0);assert.equal(h.ui.saveCalls,0);
});
test('curso e pausa começam abertos, mas o usuário pode recolher e manter a escolha',()=>{
 const h=setup(),records=[
  {page:'Fazer',id:'a',name:'Tarefa',started:1000},
  {page:'Habituar',id:'b',name:'Hábito',habitTimer:{status:'running'}},
  {page:'Habituar',id:'c',name:'Hábito programado',habitSlotTimers:{a:{status:'paused'}}},
  {page:'Agendar',id:'d',name:'Evento',eventTimer:{status:'running'}},
  {page:'Lançar',id:'e',name:'Lançamento',launchTimer:{status:'paused'}}
 ];
 for(const r of records){
  const {a,b}=h.heading(r);assert.equal(a.dataset.expanded,'true');
  b.onclick();assert.equal(a.dataset.expanded,'false');
  assert.equal(h.heading(r).a.dataset.expanded,'false');
 }
 assert.equal(h.heading({page:'Habituar',id:'idle',name:'Inativo',habitTimer:{status:'idle'}}).a.dataset.expanded,'false');
});
test('preferência de uma ficha sobrevive ao redesenho, mudança de ação e finalização do cronômetro',()=>{
 const h=setup(),r={page:'Fazer',id:'a',name:'Tarefa',started:10};
 assert.equal(h.heading(r).a.dataset.expanded,'true');
 assert.equal(h.heading({...r,started:null}).a.dataset.expanded,'true');
 h.c.render('Habituar');h.c.render('Fazer');
 const another=h.heading({...r,started:null});another.b.onclick();
 assert.equal(h.heading({...r,started:500}).a.dataset.expanded,'false');
});
test('recolher mantém campos, nós e relógios atualizados sem alterar a ficha nem pontuar',()=>{
 const h=setup(),r={page:'Habituar',id:'hab',name:'Hábito',habitTimer:{status:'running',started:1000}};
 const before=JSON.stringify(r),{a,b}=h.heading(r);
 const input=new Node('input');input.value='17';a.append(input);
 const clock=new Node('div');clock.dataset.elapsed='2000';clock.dataset.start='1000';a.append(clock);h.ui.clocks.push(clock);
 h.c.state.focus={phase:'focus',end:10000,paused:false};const focusBefore=JSON.stringify(h.c.state.focus);
 h.c.tick();assert.equal(clock.textContent,'6000');
 b.onclick();h.ui.now=7000;h.c.tick();
 assert.equal(a.dataset.expanded,'false');assert.equal(clock.textContent,'8000');assert.equal(h.ui.focusClock.textContent,'3000');
 b.onclick();assert.equal(a.children[1],input);assert.equal(input.value,'17');assert.equal(a.children[2],clock);
 assert.equal(JSON.stringify(r),before);assert.equal(JSON.stringify(h.c.state.focus),focusBefore);assert.equal(h.ui.saveCalls,0);
});
test('atalho orbital reabre somente a ficha de destino, mesmo se recolhida',()=>{
 const h=setup(),r={page:'Habituar',id:'h',name:'Hábito'},other={page:'Habituar',id:'other',name:'Outro'};
 const x=h.heading(r);x.b.onclick();x.b.onclick();assert.equal(h.heading(r).a.dataset.expanded,'false');
 h.c.openOrbitalControl(r,'2026-12-23');
 assert.equal(h.ui.page,'Habituar');assert.equal(h.heading(r).a.dataset.expanded,'true');assert.equal(h.heading(other).a.dataset.expanded,'false');
});
test('integração cobre sete ações e Arquivo, sem transformar o painel Focar ou os atalhos orbitais',()=>{
 const operational=s.slice(s.indexOf('function operational('),s.indexOf('let audio=null'));
 const extended=s.slice(s.indexOf('function extendedPage('),s.indexOf('// Backup portátil:'));
 const archive=s.slice(s.indexOf('function renderArchive('),s.indexOf('function eventHistoryView('));
 assert.match(operational,/renderRecordHeading\(a,r\)/);assert.match(extended,/renderRecordHeading\(a,r\)/);assert.match(archive,/renderRecordHeading\(a,r\)/);
 assert.match(operational,/if\(page==='Focar'\)focusPanel\(w\)/);
 assert.match(s,/openOrbitalControl\(record,r.date\)/);
 assert.match(s,/if\(typeof recordCardVisibility!=='undefined'\)recordCardVisibility.clear\(\)/);
 assert.match(css,/\.action-card\[data-expanded="false"\]>:not\(\.action-card-title\)\{display:none!important\}/);
 assert.match(css,/\.action-card\[data-expanded="false"\]\{padding:0;margin:6px 0/);
});
