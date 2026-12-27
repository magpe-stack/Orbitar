'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
const section=source.slice(source.indexOf('// Etiquetas globais:'),source.indexOf('// API reutilizável pelas futuras páginas CRUD'));
class Node{
 constructor(tag,txt){this.tagName=tag.toUpperCase();this.textContent=txt||'';this.children=[];this.style={};this.attributes={};this.handlers={};this.value='';this.clientHeight=176;this.open=false;}
 append(n){n.parentElement=this;this.children.push(n);}
 replaceChildren(){this.children=[];}
 setAttribute(k,v){this.attributes[k]=String(v);}
 addEventListener(k,fn){this.handlers[k]=fn;}
 querySelector(s){return this.descendants().find(n=>s==='input[type=search]'&&n.tagName==='INPUT'&&n.type==='search')||null}
 descendants(){return this.children.flatMap(n=>[n,...n.descendants()]);}
 showModal(){this.open=true;}
 close(){this.open=false;this.handlers.close?.();}
 focus(){this.focused=true;}
 remove(){this.parentElement.children=this.parentElement.children.filter(n=>n!==this);}
}
function harness(){
 const body=new Node('body'),dialog=new Node('dialog');dialog.id='dialog';body.append(dialog);
 const footer=new Node('footer');footer.id='status';body.append(footer);
 const tags=Array.from({length:13},(_,i)=>({id:'t'+i,name:i===0?'Saúde':i===1?'Família':'Grupo '+i,color:'#539b53'}));
 const records=[{id:'r1',page:'Fazer',name:'A',tagIds:['t0','t1']},{id:'r2',page:'Habituar',name:'B',tagIds:['t1','t1'],archived:true}];
 const events={};let saveOK=true,consent=true,saves=0,renders=0;
 const c=vm.createContext({
  state:{tags,records},orbitPrefs:{tag:'t1'},orbitalPreviousTag:'t1',current:'Orbitar',
  document:{body},window:{addEventListener:(k,fn)=>events[k]=fn,removeEventListener:k=>delete events[k]},
  $:id=>body.descendants().find(n=>n.id===id)||null,
  el:(tag,text,parent)=>{const n=new Node(tag,text);parent?.append(n);return n},
  btn:(text,parent,fn)=>{const n=new Node('button',text);parent.append(n);n.onclick=fn;return n},
  crypto:{randomUUID:()=> 'nova'},confirm:()=>consent,save:()=>{saves++;if(!saveOK)footer.textContent='Falha ao salvar';return saveOK;},render:()=>renders++
 });
 vm.runInContext(section,c);
 const manager=()=>c.$('tag-settings-dialog');
 return {c,dialog,manager,events,setSave:ok=>saveOK=ok,setConfirm:ok=>consent=ok,get saves(){return saves},get renders(){return renders}};
}
const toJSON=x=>JSON.parse(JSON.stringify(x));
test('gerenciamento independente da barra lateral e menu de Configurações conectado',()=>{
 assert.match(source,/Configurações:\['Aparência','Interface','Preferências','Etiquetas'/);
 assert.match(source,/name==='Configurações'&&item==='Etiquetas'\)tagSettingsWindow\(\)/);
 assert.match(source,/legacyTagHost\.remove\(\)/);
 assert.match(source,/toggle\.setAttribute\('aria-controls','pages'\)/);
 assert.doesNotMatch(source,/\$\('tags'\)\.inert/);
 assert.match(css,/#sidebar,#sidebar\.expanded\{[^}]*overflow:hidden/);
 assert.doesNotMatch(css,/#sidebar(?:\.expanded)?\{[^}]*overflow-y:auto/);
});
test('busca ignora acentos e maiúsculas; contagem inclui registros arquivados sem duplicar',()=>{
 const {c}=harness();
 const r=toJSON(c.tagSettingsRows(c.state.tags,c.state.records,'SAUDE',0,4));
 assert.equal(r.total,1);assert.equal(r.rows[0].id,'t0');assert.equal(r.rows[0].count,1);
 const f=toJSON(c.tagSettingsRows(c.state.tags,c.state.records,'familia',0,4));assert.equal(f.rows[0].count,2);
 assert.equal(c.tagSettingsRows(c.state.tags,c.state.records,'inexistente',99,4).rows.length,0);
});
test('lista pagina todas as etiquetas, limita tamanho da página e corrige a última página',()=>{
 const {c}=harness();const ids=[];
 for(let page=0;page<4;page++)ids.push(...c.tagSettingsRows(c.state.tags,c.state.records,'',page,4).rows.map(t=>t.id));
 assert.deepEqual(ids,c.state.tags.map(t=>t.id));
 assert.equal(c.tagSettingsRows(c.state.tags,[],'',999,4).page,3);
 assert.equal(c.tagSettingsRows(c.state.tags,[],'',0,999).rows.length,6);
});
test('janela abre, pesquisa, navega, adapta paginação ao tamanho e fecha',()=>{
 const h=harness(),{c}=h;c.tagSettingsWindow();const d=h.manager();
 const [head,tools,list,nav]=d.children;const [q]=tools.children;
 assert.equal(d.open,true);assert.equal(list.children.length,4);assert.equal(nav.children[0].disabled,true);
 nav.children[2].onclick();assert.match(nav.children[1].textContent,/^2\/4/);
 q.value='saude';q.oninput();assert.equal(list.children.length,1);assert.equal(list.children[0].children[1].textContent,'Saúde');
 q.value='';q.oninput();list.clientHeight=88;h.events.resize();assert.equal(list.children.length,2);
 c.tagSettingsWindow();assert.equal(h.manager(),d);
 head.children[1].onclick();assert.equal(h.manager(),null);assert.equal(h.events.resize,undefined);
});
test('criar e editar preserva IDs, relações e persistência; nomes duplicados são rejeitados',()=>{
 const h=harness(),{c,dialog}=h;c.tagSettingsWindow();
 c.tagEditor('t0');let form=dialog.children[1];form.children[0].children[0].value='Bem-estar';form.children[1].children[0].value='#123456';form.onsubmit({preventDefault(){}});
 assert.equal(c.state.tags[0].name,'Bem-estar');assert.equal(c.state.tags[0].color,'#123456');assert.equal(c.state.records[0].tagIds[0],'t0');
 c.tagEditor();form=dialog.children[1];form.children[0].children[0].value='Bem-estar';form.onsubmit({preventDefault(){}});
 assert.equal(c.state.tags.length,13);assert.equal(dialog.open,true);assert.match(form.children[2].textContent,/único/);
 form.children[0].children[0].value='Nova etiqueta';form.onsubmit({preventDefault(){}});
 assert.equal(c.state.tags.length,14);assert.equal(c.state.tags.at(-1).id,'nova');assert.equal(h.saves,2);
});
test('exclusão limpa apenas vínculos e filtros correspondentes, preserva fichas e reverte em falha',()=>{
 const h=harness(),{c}=h;vm.runInContext("activeTag='t1'",c);c.tagSettingsWindow();
 const before=toJSON(c.state);h.setConfirm(false);assert.equal(c.deleteTag('t1'),false);assert.deepEqual(toJSON(c.state),before);
 h.setConfirm(true);h.setSave(false);assert.equal(c.deleteTag('t1'),false);assert.deepEqual(toJSON(c.state),before);assert.equal(c.orbitPrefs.tag,'t1');
 h.setSave(true);assert.equal(c.deleteTag('t1'),true);assert.equal(c.state.records.length,2);
 assert.deepEqual(toJSON(c.state.records[0].tagIds),['t0']);assert.deepEqual(toJSON(c.state.records[1].tagIds),[]);
 assert.equal(c.state.records[1].archived,true);assert.equal(c.orbitPrefs.tag,'');assert.equal(c.orbitalPreviousTag,null);assert.equal(vm.runInContext('activeTag',c),'');
});
test('filtro orbital e seletor universal de múltiplas etiquetas são preservados',()=>{
 assert.match(source,/const tagField=el\('div',undefined,fieldGrid\)/);
 assert.match(source,/tagButton\.classList\.add\('orbit-tag-filter'\)/);
 assert.ok(source.includes("openTagSelector(draftTag?[draftTag]:[],ids=>{draftTag=ids[0]||'';refreshTag()},true)"));
 assert.match(source,/function tagPicker\(host,selected=\[\]\)/);
 assert.match(source,/function openTagSelector\(selected,apply,single=false\)/);
 assert.match(source,/if\(single\)draft\.clear\(\);draft\.add\(t\.id\)/);
});
