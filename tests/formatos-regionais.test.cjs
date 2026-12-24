'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),D=require('../datacalc.js'),PDF=require('../cronografadora-pdf.js');
const path=require('node:path'),src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const code=src.slice(src.indexOf('function validatePreferences('),src.indexOf('function preferencesSettings('));
const state={preferences:{date:'br',hour:'24'}};
function context(extra={}){const c=vm.createContext({state:structuredClone(state),...extra});vm.runInContext(code,c);return c;}
test('data civil respeita três formatos, não sofre deslocamento UTC e mantém ano de quatro algarismos',()=>{
 const c=context(),t='2026-12-21';
 a.equal(c.regionalDate(t),'21/12/2026');a.equal(c.regionalDate(t,{date:'us'}),'12/21/2026');a.equal(c.regionalDate(t,{date:'iso'}),t);
 a.equal(c.regionalDate(Date.UTC(2026,11,21),{date:'br'},{utc:true}),'21/12/2026');
 a.equal(c.regionalDate('0001-01-01'),'01/01/0001');a.equal(c.regionalDate('2024-02-29'),'29/02/2024');a.equal(c.regionalDate('2026-02-29'),'—');
 a.equal(c.regionalDate(null),'—');a.equal(c.regionalDate(new Date(2026,11,21,23,59),'br'&&{date:'br'}),'21/12/2026');
});
test('texto da Cronografadora usa preferências no período exato relatado',()=>{
 const c=context(),v={start:Date.UTC(2026,11,21)/86400000,end:Date.UTC(2026,11,22)/86400000};
 a.equal(c.regionalCronPeriod(v,1,0),'Período: 21/12/2026 — 22/12/2026 · 0 conflito(s)');
 a.equal(c.regionalCronPeriod(v,1,0,{date:'iso'}),'Período: 2026-12-21 — 2026-12-22 · 0 conflito(s)');
 a.equal(c.regionalCronPeriod(v,1,2,{date:'us'}),'Período: 12/21/2026 — 12/22/2026 · 2 conflito(s)');
 a.match(src,/axis\.textContent=regionalCronPeriod\(layout,items\.length,conflicts\.length\)/);
});
test('datas completas, abreviadas e meses respeitam a ordem selecionada; horário não altera a duração',()=>{
 const c=context();a.equal(c.regionalDate('2026-12-21',{date:'br'},{precision:'short'}),'21/12');a.equal(c.regionalDate('2026-12-21',{date:'us'},{precision:'short'}),'12/21');a.equal(c.regionalDate('2026-12-21',{date:'iso'},{precision:'short'}),'12-21');
 a.equal(c.regionalDate('2026-12-21',{date:'iso'},{precision:'month'}),'2026-12');
 a.equal(c.regionalStamp(new Date(2026,11,21,18,30),{date:'br',hour:'24'}),'21/12/2026 18:30');
 a.equal(c.regionalStamp(new Date(2026,11,21,18,30),{date:'us',hour:'12'}),'12/21/2026 06:30 PM');
});
test('PDF da Cronografadora tem datas do cabeçalho, escala e etapas no formato solicitado sem alterar dados',()=>{
 const c=context(),start=Date.UTC(2026,11,21)/86400000,end=start+1;
 const project={name:'Teste',items:[{id:'x',name:'Etapa',start:'2026-12-21',end:'2026-12-22',progress:0,color:'#664429',owner:'',priority:'normal'}]};
 const api={organize:items=>items,viewport:()=>({start,end,span:2,rows:[{offset:0,width:100}]}),depth:()=>0};
 const before=JSON.stringify(project);for(const [format,first,last] of [['br','21/12/2026','22/12/2026'],['iso','2026-12-21','2026-12-22'],['us','12/21/2026','12/22/2026']]){
  c.state.preferences.date=format;const pages=PDF.pages(project,api,'A4',c.regionalDate);const labels=pages[0].a.filter(x=>x.text!==undefined).map(x=>x.text);
  a.ok(labels.includes(first+' a '+last));a.ok(labels.includes(first+' / '+last+' / 0%'));a.ok(labels.includes(first));a.ok(labels.includes(last));a.ok(PDF.encode(pages).length>0);
 }
 a.equal(JSON.stringify(project),before);
});
test('Datadora interpreta entrada em cada formato, preserva resultados históricos e rejeita datas inexistentes',()=>{
 const t=D.parse('21/12/2026');a.equal(D.parse('12/21/2026','us'),t);a.equal(D.parse('12212026','us'),t);a.equal(D.parse('20261221','iso'),t);a.equal(D.parse('2026-12-21','iso'),t);
 a.equal(D.parse('21/12/2026','us'),null);a.equal(D.parse('2026-02-29','iso'),null);a.equal(D.format(t,'iso'),'2026-12-21');a.equal(D.format(t,'us'),'12/21/2026');a.equal(D.transferDate(t),'2026-12-21');
 const c=context();a.equal(c.regionalDatacalcText('Aniversário: 21/12/2026',{date:'iso'}),'Aniversário: 2026-12-21');a.equal(c.regionalDatacalcText('Semana ISO 51/2026',{date:'us'}),'Semana ISO 51/2026');
 const draft={mode:'age',modes:{age:[{value:'12/0',checked:false,dateFormat:'us',dateValid:false}]}};a.deepEqual(D.validateDraft(draft),draft);
});
test('controle da Datadora mantém o dia e o rascunho ao alternar formato na janela aberta',()=>{
 class N{constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.value='';this.textContent='';this.listeners={}}append(n){this.children.push(n)}replaceChildren(){this.children=[]}setAttribute(){}addEventListener(name,fn){this.listeners[name]=fn}focus(){}}
 let format='br',last;const root=new N('div'),c=vm.createContext({OrbitarDatacalc:D,window:{orbitarDateFormat:()=>format},document:{createElement:t=>new N(t)}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../date-input.js'),'utf8'),c);const t=D.parse('21/12/2026'),control=c.createOrbitarDateInput(root,'Data',t,v=>{last=v});
 a.equal(control.input.value,'21/12/2026');format='us';control.input.orbitarDateRefresh();a.equal(control.input.value,'12/21/2026');a.equal(last,t);a.equal(control.get(),t);a.equal(control.input.orbitarDateDraft().value,'21/12/2026');
 format='iso';control.input.orbitarDateRefresh();a.equal(control.input.value,'2026-12-21');a.equal(last,t);
 control.input.orbitarDateRestore({value:'03/04/2026',dateFormat:'br',dateValid:true});control.input.listeners.input({});a.equal(control.input.value,'2026-04-03');a.equal(last,D.parse('03/04/2026'));
 control.input.orbitarDateRestore({value:'31/12/2026',dateFormat:'us',dateValid:false});control.input.listeners.input({});format='br';control.input.orbitarDateRefresh();a.equal(control.input.value,'31/12/2026');a.equal(last,null);
});
test('Preferências atualiza visualizações e ferramentas abertas somente depois de salvar',()=>{
 let refreshes=0,tools=0,ok=true;const input={type:'date',value:'2026-12-21'};
 const c=context({save:()=>ok,refreshCommittedViews:()=>{refreshes++},document:{getElementById:()=>({refreshRegional(){tools++}}),querySelectorAll:()=>[input]}});
 a.equal(c.updatePreferences({date:'us'}),true);a.equal(refreshes,1);a.equal(tools,4);a.equal(input.value,'2026-12-21');a.equal(input.lang,'en-US');
 ok=false;a.equal(c.updatePreferences({date:'iso'}),false);a.equal(c.state.preferences.date,'us');a.equal(refreshes,1);
});
