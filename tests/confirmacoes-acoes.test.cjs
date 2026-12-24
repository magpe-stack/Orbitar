'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../app.js'),'utf8'),css=fs.readFileSync(require.resolve('../styles.css'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8'),T=require('../temporal.js');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
const now=Date.now(),k='2026-12-24';
function make({fail=false,renderError=false,isolated=false,records=[]}={}){
 const status={textContent:''},node={hidden:true,textContent:'',dataset:{},attributes:{},setAttribute(k,v){this.attributes[k]=String(v)}},jobs=new Map();let id=0,saves=0,renders=0,raw=null;
 const c=vm.createContext({state:{records:structuredClone(records),gameProfile:{},analytics:{}},current:'Habituar',activeTag:'',storageBaseline:null,storageInvalid:false,
  $:id=>id==='status'?status:null,document:{body:{classList:{contains:n=>isolated&&n==='isolated'}},getElementById:id=>id==='action-feedback'?node:null,querySelector:()=>null},
  localStorage:{getItem:()=>raw,setItem:(_,v)=>{saves++;if(fail)throw Error('quota');raw=v}},
  setTimeout:(fn,delay)=>{jobs.set(++id,{fn,delay});return id},clearTimeout:i=>jobs.delete(i),
  OrbitarTemporal:T,creditGameAction(){},renderTags(){},render(){renders++;if(renderError)throw Error('render')},validateActionPrefs:()=>({showDone:true})});
 vm.runInContext(cut('function save(','// The notification runs')+cut('function commit(r)','// Preserve historical'),c);
 return {c,status,node,jobs,get saves(){return saves},get renders(){return renders},get raw(){return raw},expire(){for(const e of jobs.values())e.fn();jobs.clear()}};
}
test('habituar confirma cada realização salva, inclusive repetições sem duração; não toca em outros registros',()=>{
 const habit={id:'h',page:'Habituar',name:'Fazer login no Orbitar',logs:{},tagIds:[]},h=make({records:[habit]});
 for(let n=1;n<=2;n++){
  const r=T.recordHabitMark(h.c.state.records[0],k,n,now+n,'m'+n);
  assert.equal(h.c.commit(r),true);assert.equal(h.saves,n);assert.equal(h.node.hidden,false);
  assert.equal(h.node.dataset.kind,'success');assert.match(h.node.textContent,/Hábito registrado · Fazer login no Orbitar/);
  assert.equal(h.status.textContent,h.node.textContent);assert.equal(h.jobs.size,1);
  assert.equal(JSON.parse(h.raw).records[0].logs[k],n);
 }
 h.expire();assert.equal(h.node.hidden,true);assert.match(h.status.textContent,/Hábito registrado/);
});
test('status messages reflect actual committed completion and registration, not the clicked label',()=>{
 const task={id:'t',page:'Fazer',name:'Tarefa',tagIds:[],sub:[]},h=make({records:[task]});
 h.c.commit(T.taskChange(task,'complete',now));assert.match(h.node.textContent,/Tarefa concluída/);
 h.c.commit(T.taskChange(h.c.state.records[0],'reopen',now));assert.match(h.node.textContent,/Tarefa reaberta/);
 h.c.commit(T.taskInterval(h.c.state.records[0],now-2000,now,now));assert.match(h.node.textContent,/Tempo registrado/);
 const h2=make({records:[{id:'h',page:'Habituar',name:'Sessão',tagIds:[]}]});
 h2.c.commit({...h2.c.state.records[0],habitCompletions:[{key:'k'}]});assert.match(h2.node.textContent,/Sessão do hábito concluída/);
});
test('failure replaces the notice with error and preserves original state, with no success or extra save',()=>{
 const rec={id:'h',page:'Habituar',name:'H',logs:{},tagIds:[]},h=make({fail:true,records:[rec]});
 h.c.actionFeedback('Aviso anterior');
 assert.equal(h.c.commit(T.recordHabitMark(rec,k,1,now,'a')),false);assert.equal(h.saves,1);
 assert.equal(h.node.dataset.kind,'error');assert.match(h.node.textContent,/Falha ao salvar/);assert.equal(h.jobs.size,1);
 assert.deepEqual(JSON.parse(JSON.stringify(h.c.state.records)),[rec]);assert.equal(h.raw,null);
 assert.equal(h.renders,0);
});
test('render failure after a successful write is informational, never misreported as storage failure',()=>{
 const h=make({renderError:true});assert.equal(h.c.commit({id:'c',page:'Capturar',name:'Ideia',tagIds:[]}),true);assert.equal(h.saves,1);
 assert.equal(h.node.dataset.kind,'info');assert.match(h.node.textContent,/Registro salvo.*pendente/);
});
test('a new notice replaces the old one, expiration does not clear persistent footer, isolated mode is accessible',()=>{
 const h=make({isolated:true});h.c.actionFeedback('Foco iniciado');const first=[...h.jobs.keys()][0];
 h.c.actionFeedback('Foco concluído');assert.equal(h.jobs.has(first),false);assert.equal(h.node.attributes['aria-hidden'],'false');
 assert.equal(h.node.hidden,false);h.expire();assert.equal(h.node.hidden,true);assert.equal(h.status.textContent,'Foco concluído');assert.equal(h.saves,0);
});
test('registration uses explicit persistence outcome and feedback is outside the workspace, non-blocking',()=>{
 assert.match(html,/<span id="status" role="status"/);
 assert.match(html,/<\/footer><\/div><dialog id="dialog"><\/dialog>[\s\S]*<div id="action-feedback" role="status" aria-hidden="true" hidden>/);
 assert.match(css,/#action-feedback\s*\{[^}]*position:fixed;[^}]*pointer-events:none/);
 assert.match(css,/#action-feedback\[hidden\]\{display:none!important\}/);
 assert.match(src,/if\(persist\(api.record\(read\(\),'history'\)\)\)\{[^}]*actionFeedback\('Conversão registrada'\)/);
 assert.match(src,/if\(commit\(\{reflections:[^\n]*actionFeedback\('Reflexão registrada'\)/);
});
