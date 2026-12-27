'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),cut=(x,y)=>app.slice(app.indexOf(x),app.indexOf(y,app.indexOf(x)));
test('Reflexões is only in Ferramentas; data has no entry form and private reporting remains available',()=>{
 const m=vm.runInNewContext(cut('const pages=','let state=')+';menus');
 a.ok(m.Ferramentas.includes('Reflexões'));a.ok(!m.Dados.includes('Reflexões'));a.ok(!m.Ações.includes('Reflexões'));
 a.ok(m.Dados.includes('Meu Dia'));a.ok(m.Dados.includes('Ressignificações'));a.ok(m.Dados.includes('Relatórios'));
 a.match(app,/name==='Ferramentas'&&item==='Reflexões'\)openReflections\(\)/);
 a.doesNotMatch(cut('function renderDataContent(','function renderArchive('),/renderReflections\(/);
 a.match(app,/function finishRestoredState\(\)\{\s*if\(typeof closeReflectionsWindow==='function'\)closeReflectionsWindow\(\)/);
 a.match(app,/title:'Reflexões',lines:\[.*Textos e rascunhos não incluídos/);
});
class Node{
 constructor(tag,text=''){this.tag=tag;this.text=text;this.children=[];this.value='';this.disabled=false;this.classList={toggle(){}};}
 append(n){this.children.push(n);}
 replaceChildren(){this.children=[];}
 setAttribute(){}
 focus(){}
 querySelector(t){return walk(this,n=>n.tag===t)[0];}
}
const walk=(node,p)=>[...(p(node)?[node]:[]),...node.children.flatMap(n=>walk(n,p))];
function harness(){
 const old={at:1,question:'Pergunta anterior',text:'Nota anterior'},older={at:0,question:'',text:'Nota mais antiga'};
 let writes=0,fail=false;
 const state={records:[],analytics:{enabled:true,period:30,reflections:[older,old],reflectionDraft:{question:'Pergunta rascunho',text:'Rascunho preservado'}}};
 const el=(tag,text,parent)=>{const n=new Node(tag,text);parent?.append(n);return n;};
 const btn=(text,parent,fn)=>{const n=el('button',text,parent);n.click=()=>{if(!n.disabled)fn()};return n;};
 const ctx=vm.createContext({el,btn,state,analyticsDiscoveries:()=>[],validateAnalytics:x=>x,save:()=>{if(fail)return false;writes++;return true;},alert(){},confirm:()=>true,regionalStamp:String,actionFeedback(){},Date});
 vm.runInContext(cut('function renderReflections(','function managementInventory('),ctx);
 const panel=new Node('div'),refresh=ctx.renderReflections(panel);
 return {state,panel,refresh,button:t=>walk(panel,n=>n.tag==='button'&&n.text===t)[0],input:()=>panel.querySelector('textarea'),get writes(){return writes},fail(){fail=true;}};
}
test('existing drafts survive move; registering, pagination and editing preserve remaining historical notes',()=>{
 const h=harness();a.equal(h.input().value,'Rascunho preservado');a.equal(h.writes,0);
 h.button('Histórico').click();a.equal(h.input().value,'Nota anterior');a.equal(h.input().readOnly,true);
 h.button('Próximo').click();a.equal(h.input().value,'Nota mais antiga');h.button('Editar').click();h.input().value='Nota corrigida';h.button('Salvar').click();
 a.equal(h.state.analytics.reflections[0].text,'Nota corrigida');a.equal(h.state.analytics.reflectionDraft.text,'Rascunho preservado');
 h.button('Nova').click();h.button('Registrar').click();a.equal(h.state.analytics.reflections.length,3);a.equal(h.state.analytics.reflectionDraft,null);a.equal(h.input().value,'Rascunho preservado');a.equal(h.writes,2);
});
test('failed save or changed data cannot overwrite existing records or recreate cleared notes',()=>{
 const h=harness();h.fail();h.button('Registrar').click();a.equal(h.state.analytics.reflections.length,2);a.equal(h.writes,0);a.equal(h.state.analytics.reflectionDraft.text,'Rascunho preservado');
 const h2=harness();h2.state.analytics={...h2.state.analytics,reflections:[],reflectionDraft:null};h2.button('Registrar').click();a.equal(h2.writes,0);a.equal(h2.state.analytics.reflections.length,0);a.equal(h2.input().value,'');
});
