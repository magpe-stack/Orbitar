'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
class Node{
 constructor(tag,text=''){this.tagName=tag;this.textContent=text;this.children=[];this.value='';this.checked=false;this.open=false;this.handlers={};this.attributes={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.classList={add:k=>{this.className=k}};}
 append(n){n.parentElement=this;this.children.push(n)}
 replaceChildren(){this.children=[]}
 setAttribute(k,v){this.attributes[k]=String(v)}
 addEventListener(k,f){this.handlers[k]=f}
 querySelector(s){return this.all.find(n=>s==='input[type=search]'&&n.type==='search')||null}
 get all(){return this.children.flatMap(n=>[n,...n.all])}
 showModal(){this.open=true}
 close(){this.open=false;this.handlers.close?.()}
 remove(){this.parentElement.children=this.parentElement.children.filter(n=>n!==this)}
 focus(){this.focused=true}
}
const find=(node,tag,text)=>node.all.find(n=>n.tagName===tag&&(text===undefined||n.textContent===text));
function harness({single=false,items=null,selected=['a'],height=800}={}){
 let saves=0,renders=0,serial=0,allowSave=true;const applied=[],events={};
 const body=new Node('body'),parent=new Node('dialog');parent.id='dialog';body.append(parent);parent.showModal();
 const input=new Node('input');input.value='Hábito que ainda estou editando';parent.append(input);
 const tags=items||[{id:'a',name:'Saúde',color:'#168a32'},{id:'b',name:'Família',color:'#123456'}];
 const c=vm.createContext({document:{body,createElement:t=>new Node(t)},window:{innerHeight:height,addEventListener:(k,fn)=>events[k]=fn,removeEventListener:k=>delete events[k]},state:{tags,records:[]},$:id=>body.all.find(n=>n.id===id)||null,crypto:{randomUUID:()=> 'new'+(++serial)},save:()=>{saves++;return allowSave},render:()=>renders++});
 vm.runInContext(cut('function el(tag','function nextPalette(')+cut('// Etiquetas globais:','function recordsFor(')+cut('function field(host','function day('),c);
 c.openTagSelector(selected,ids=>applied.push(Array.from(ids)),single);
 const selector=body.children[1],q=selector.all.find(n=>n.type==='search'),filter=find(selector,'select');
 const create=(name)=>{q.value=name;q.oninput();find(selector,'button','Adicionar').onclick();return body.children[2]};
 const submit=(editor,name,color)=>{const form=find(editor,'form'),fields=form.all.filter(n=>n.tagName==='input');if(name!==undefined)fields[0].value=name;if(color)fields[1].value=color;form.onsubmit({preventDefault(){}});return form};
 return {c,body,parent,input,selector,q,filter,create,submit,applied,events,setSave:v=>allowSave=v,get saves(){return saves},get renders(){return renders}};
}
test('Adicionar usa texto da busca, salva cor e seleciona sem substituir a ficha de origem',()=>{
 const h=harness(),editor=h.create('  Inglês  ');
 assert.equal(h.parent.open,true);assert.equal(h.selector.open,true);assert.equal(editor.open,true);assert.equal(editor.className,'tag-inline-editor');
 assert.equal(find(editor,'input').value,'Inglês');h.submit(editor,undefined,'#336699');
 assert.equal(h.c.state.tags.length,3);assert.equal(h.c.state.tags.at(-1).name,'Inglês');assert.equal(h.c.state.tags.at(-1).color,'#336699');
 assert.equal(h.saves,1);assert.equal(h.renders,0);assert.equal(h.input.value,'Hábito que ainda estou editando');assert.equal(h.body.children.length,2);assert.equal(h.selector.open,true);
 assert.equal(h.q.value,'Inglês');assert.equal(h.selector.all.find(n=>n.type==='checkbox').checked,true);
 find(h.selector,'button','Confirmar').onclick();assert.deepEqual(h.applied,[['a','new1']]);assert.equal(h.parent.open,true);
});
test('filtro de seleção única substitui a seleção, mas só no Confirmar',()=>{
 const h=harness({single:true}),editor=h.create('Estudos');h.submit(editor);
 assert.deepEqual(h.applied,[]);find(h.selector,'button','Confirmar').onclick();
 assert.deepEqual(h.applied,[['new1']]);
});
test('cancelar edição de etiqueta não grava e não altera pesquisa nem seleção',()=>{
 const h=harness(),editor=h.create('Livro');find(editor,'button','Cancelar').onclick();
 assert.equal(h.c.state.tags.length,2);assert.equal(h.saves,0);assert.equal(h.q.value,'Livro');assert.equal(h.selector.open,true);
 find(h.selector,'button','Confirmar').onclick();assert.deepEqual(h.applied,[['a']]);
});
test('cancelar seletor após salvar conserva etiqueta global, mas não aplica vínculo',()=>{
 const h=harness(),editor=h.create('Estudos');h.submit(editor);
 find(h.selector,'button','Cancelar').onclick();assert.equal(h.c.state.tags.length,3);assert.deepEqual(h.applied,[]);assert.equal(h.parent.open,true);
});
test('rejeita vazios e duplicados sem diferenciação de maiúsculas; falha de disco não seleciona nem cria',()=>{
 const h=harness(),editor=h.create('Saúde');
 const form=h.submit(editor,'  SAÚDE ');assert.equal(h.saves,0);assert.match(find(form,'p').textContent,/único/);
 h.submit(editor,'   ');assert.equal(h.saves,0);
 h.submit(editor,'Z'.repeat(61));assert.equal(h.saves,0);
 h.setSave(false);h.submit(editor,'Nova');assert.equal(h.saves,1);assert.equal(h.c.state.tags.length,2);assert.equal(editor.open,true);assert.match(find(form,'p').textContent,/Não foi possível salvar/);
 h.setSave(true);h.submit(editor,'Nova');assert.equal(h.c.state.tags.length,3);assert.equal(h.selector.open,true);
});
test('busca insensível a acentos e seleção da nova etiqueta mesmo em página posterior',()=>{
 const items=Array.from({length:15},(_,i)=>({id:'g'+i,name:'Grupo '+i+' de Inglês',color:'#123456'}));
 const h=harness({items,selected:[],height:400});
 h.q.value='ingles';h.q.oninput();assert.equal(h.selector.all.filter(n=>n.type==='checkbox').length,4);assert.match(h.selector.all.find(n=>n.tagName==='span'&&n.textContent.includes('selecionadas')).textContent,/^1\/4/);
 const editor=h.create('Inglês');h.submit(editor);assert.match(h.selector.all.find(n=>n.tagName==='span'&&n.textContent.includes('selecionadas')).textContent,/^4\/4/);
 assert.ok(h.selector.all.some(n=>n.type==='checkbox'&&n.checked));
 h.c.window.innerHeight=340;h.events.resize();assert.equal(h.selector.all.filter(n=>n.type==='checkbox').length,2);
});
test('estrutura compacta e componente compartilhado; opção do filtro orbital atualizada antes de atribuir',()=>{
 assert.match(src,/const search=el\('div',undefined,d\);search.className='tag-search-row'/);
 assert.match(src,/btn\('Adicionar',tools,\(\)=>tagEditor\(undefined,\{name:q.value\}\)\)/);
 assert.match(src,/ids=>\{syncTagOptions\(ids\[0\]\|\|''\);refreshTag\(\);tag.dispatchEvent/);
 assert.match(src,/function syncTagOptions\(selected=tag.value\)\{tag.replaceChildren\(\)/);
 assert.match(css,/\.universal-tags\{max-width:[^}]*overflow:hidden/);
 assert.match(css,/\.universal-tags>\.tag-search-row\{width:100%/);
 assert.match(css,/\.universal-tags>div\.tag-selector-actions\{justify-content:flex-start/);
});

test('rodapé reúne Confirmar, Cancelar e Adicionar na ordem solicitada, pesquisa sem botões',()=>{
 const h=harness(),footer=h.selector.children.at(-1),search=h.selector.children.find(n=>n.className==='tag-search-row');
 assert.equal(footer.className,'tag-selector-actions');
 assert.deepEqual(footer.children.map(n=>n.textContent),['Confirmar','Cancelar','Adicionar']);
 assert.equal(find(search,'button'),undefined);
 assert.equal(h.q.parentElement.parentElement,search);
});
