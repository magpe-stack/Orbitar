'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),app=read('app.js'),cut=(x,y)=>app.slice(app.indexOf(x),app.indexOf(y,app.indexOf(x)));
test('Dados menu contains only the ten derived views; relocated tools and settings are independently routed',()=>{
 const m=vm.runInNewContext(cut('const pages=','let state=')+';menus');
 a.deepEqual(Array.from(m.Dados),['Meu Dia','Ressignificações','Panorama','Tarefas','Hábitos','Ferramentas','Descobertas','Ritmos','Correlações','Relatórios']);
 for(const key of ['Dimensões','Evolução','Reflexões','Privacidade','Gerenciamento'])a.ok(!m.Dados.includes(key),key);
 for(const key of ['Análise','Gerenciamento'])a.ok(m.Configurações.includes(key),key);
 a.ok(m.Ferramentas.includes('Metas'));a.ok(m.Ferramentas.includes('Reflexões'));
 a.match(app,/name==='Ferramentas'&&item==='Metas'\)openMetas\(\)/);
 a.match(app,/name==='Configurações'&&item==='Análise'\)analyticsSettingsWindow\(\)/);
 a.match(app,/name==='Configurações'&&item==='Gerenciamento'\)managementSettingsWindow\(\)/);
});
test('general reports have no data entry, destructive buttons, or persistent period-filter writes',()=>{
 const report=cut('function renderDataContent(','function historyView('),temporal=cut('function renderTemporalData(','function renderMyDay('),day=cut('function renderMyDay(','function printDataReport('),textReport=cut('function renderReports(','function validateNotificationPrefs(');
 for(const source of [report,temporal,day,textReport]){
  a.doesNotMatch(source,/\b(?:save|commit|validateAnalytics|clearAnalyticsGroup|renderDimensions|renderEvolution|renderManagement|renderReflections)\s*\(/);
  a.doesNotMatch(source,/btn\(['"](?:Adicionar|Registrar|Editar|Excluir|Limpar|Apagar|Salvar)['"]/);
  a.doesNotMatch(source,/state\.analytics\s*=/);
 }
 a.match(report,/select\.onchange=\(\)=>update\(\)/);
});
test('both private report modules are pure queries after authentication; preference writes remain in action UI',()=>{
 for(const f of ['ressignificar/data-ui.js','ressignificar/related-data-ui.js']){
  const source=read(f);a.doesNotMatch(source,/bridge\.update\s*\(|updatePrivatePreferences\s*\(/);
  a.doesNotMatch(source,/(?:button|btn)\([^\n]*?['"](?:Autorizar|Desativar|Ativar|Salvar|Excluir)['"]/);
  a.match(source,/bridge\.unlock\(/);a.match(source,/bridge\??\.lock\(/);
 }
 a.match(read('ressignificar/records-ui.js'),/Autorizar análises locais privadas/);
});
class Node{
 constructor(tag,text=''){this.tag=tag;this.text=text;this.children=[];this.value='';this.disabled=false;this.classList={toggle(){}};this.style={};}
 append(n){this.children.push(n);}
 replaceChildren(){this.children=[];}
 setAttribute(){}
}
const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(x=>walk(x,p))];
function harness(){
 let writes=0,answer=[],fail=false;
 const state={analytics:{enabled:true,goals:[{name:'Meta anterior',progress:40}],dimensions:[{name:'Saúde',score:4},{name:'Lazer',score:8},{name:'Trabalho',score:null}],snapshots:[{at:1,dimensions:[{name:'Saúde',score:3},{name:'Lazer',score:5},{name:'Trabalho',score:null}]}],reflections:[{at:2,question:'',text:'Preservada'}]}};
 const el=(tag,text,parent)=>{const n=new Node(tag,text);parent?.append(n);return n;};
 const btn=(text,parent,fn)=>{const n=el('button',text,parent);n.click=()=>{if(!n.disabled)fn()};return n;};
 const ctx=vm.createContext({state,el,btn,Date,document:{createElementNS:(ns,t)=>new Node(t)},validateAnalytics:x=>x,validateDimensions:x=>x,save:()=>{if(fail)return false;writes++;return true;},confirm:()=>true,prompt:()=>answer.shift()??null,alert(){},refreshAnalyticsReports(){},actionFeedback(){},analyticsSettingsWindow(){},regionalStamp:String});
 vm.runInContext(cut('function wheelPoints(','function validateGoals(')+cut('function toolPager(','function validateReflectionDraft('),ctx);
 const panel=new Node('div');
 return {state,ctx,panel,answers:(...v)=>{answer=v},button:t=>walk(panel,n=>n.tag==='button'&&n.text===t)[0],get writes(){return writes},fail(){fail=true}};
}
test('relocated editors keep old goals, dimension scores, snapshots, and notes without a schema migration',()=>{
 const h=harness(),original=JSON.stringify(h.state.analytics);
 h.ctx.renderEvolution(h.panel,true,'goals');a.equal(h.writes,0);a.equal(JSON.stringify(h.state.analytics),original);
 h.answers('Meta anterior','50');h.button('Editar').click();a.equal(h.state.analytics.goals[0].progress,50);a.equal(h.writes,1);
 h.ctx.renderDimensions(h.panel,true);a.equal(h.writes,1);
 const score=walk(h.panel,n=>n.tag==='select')[0];score.value='6';score.onchange();a.equal(h.state.analytics.dimensions[0].score,6);
 h.ctx.renderEvolution(h.panel,true,'history');h.button('Registrar').click();a.equal(h.state.analytics.snapshots.length,2);a.equal(h.state.analytics.snapshots[0].dimensions[0].score,3);a.equal(h.state.analytics.snapshots[1].dimensions[0].score,6);a.equal(h.state.analytics.reflections[0].text,'Preservada');
});
