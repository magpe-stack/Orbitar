'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../docs/ressignificar/prototipo.html'),'utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
// Minimal DOM doubles for deterministic interaction tests. These are not a browser layout test.
class Node{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.className='';this._text='';this.value='';this.hidden=false;this.disabled=false;this.style={setProperty:(k,v)=>this.style[k]=v};this.listeners={};const classes=()=>new Set(this.className.split(/\s+/).filter(Boolean)),set=s=>this.className=[...s].join(' ');this.classList={add:n=>{const s=classes();s.add(n);set(s)},remove:n=>{const s=classes();s.delete(n);set(s)},contains:n=>classes().has(n),toggle:n=>{const s=classes(),on=!s.has(n);on?s.add(n):s.delete(n);set(s);return on}}}
 append(...ns){for(const n of ns){n.parent=this;this.children.push(n)}}
 replaceChildren(...ns){for(const n of this.children)n.parent=null;this.children=[];this._text='';this.append(...ns)}
 set textContent(s){this.replaceChildren();this._text=String(s)}get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}
 get id(){return this.attributes.id||''} get dataset(){return Object.fromEntries(Object.entries(this.attributes).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5),v]))}
 setAttribute(k,v){this.attributes[k]=String(v)}getAttribute(k){return this.attributes[k]??null}
 addEventListener(k,f){this.listeners[k]=f}
 click(){if(!this.disabled){this.onclick?.();this.listeners.click?.({target:this})}}
 focus(){this.focused=true}contains(x){return this===x||this.children.some(c=>c.contains(x))}
 get isConnected(){return this.tagName==='HTML'||!!this.parent?.isConnected}
 matches(sel){const m=sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);if(m)return this.attributes[m[1]]!==undefined&&(m[2]===undefined||this.attributes[m[1]]===m[2]);return this.tagName.toLowerCase()===sel.toLowerCase()}
 querySelectorAll(sel){return this.children.flatMap(c=>[...(c.matches(sel)?[c]:[]),...c.querySelectorAll(sel)])}
 closest(sel){return this.matches(sel)?this:this.parent?.closest(sel)||null}
}
function harness(){
 const root=new Node('html'),doc={root,documentElement:root,events:{},createElement:t=>new Node(t),createTextNode:t=>{let n=new Node('text');n.textContent=t;return n},querySelectorAll:s=>root.querySelectorAll(s),getElementById:id=>root.querySelectorAll('[id]').find(x=>x.id===id),addEventListener(k,f){this.events[k]=f}};
 function node(id,tag='div',parent=root){const x=new Node(tag);x.setAttribute('id',id);parent.append(x);return x}const n={};for(const x of ['theme','dark','view-nav','mobile-selector','layout','message'])n[x]=node(x,x==='theme'?'select':x==='dark'?'button':'div');
 for(const x of ['sidebar','editor','data-card','help-panel'])n[x]=node(x,'section',n.layout);
 for(const x of ['new-card','search','record-list','list-pager'])n[x]=node(x,x==='search'?'input':'div',n.sidebar);
 for(const x of ['card-name','card-date','card-status','tabs','editor-body','actions','step-nav'])n[x]=node(x,'div',n.editor);
 for(const x of ['help-topic','help-theory','help-how','help-example','help-source','close-help'])n[x]=node(x,'div',n['help-panel']);
 const ctx=vm.createContext({document:doc,console});vm.runInContext(script+'\nglobalThis.T={H,sections,current,chooseCard,newCard,changeView,openGuide,closeGuide,renderEditor,renderList,go:(t,s=0)=>{tab=t;step=s;closeGuide();renderEditor()},get cards(){return cards},get view(){return view},get evidenceIndex(){return evidenceIndex}}',ctx);
 return {T:ctx.T,n,doc,root,$:id=>doc.getElementById(id),button:(scope,label)=>n[scope].querySelectorAll('button').find(b=>b.textContent===label)};
}
test('standalone prototype does not run app scripts or access persistence/network and labels its fictitious data',()=>{
 assert.match(html,/Protótipo interativo · dados fictícios/);assert.match(html,/Não insira dados pessoais/);assert.equal((html.match(/<script>/g)||[]).length,1);assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=|<iframe/i);
 assert.doesNotMatch(script,/\b(?:localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*[.(]/);
 assert.match(html,/prefers-reduced-motion/);
});
test('all six tabs and all field groups are navigable with individual contextual help and examples',()=>{
 const h=harness();assert.equal(h.n.tabs.querySelectorAll('[role="tab"]').length,6);assert.equal(h.n['view-nav'].querySelectorAll('[role="tab"]').length,3);
 for(const [tab,pages]of Object.entries(h.T.sections))for(let i=0;i<pages.length;i++){h.T.go(tab,i);for(const f of pages[i].fields){assert.ok(h.$('f-'+f.key),'missing '+f.key);assert.ok(h.n['editor-body'].querySelectorAll('[data-help]').some(b=>b.dataset.help===f.key));assert.ok(h.T.H[f.key].theory&&h.T.H[f.key].how&&h.T.H[f.key].example)}}
 for(const [key,item]of Object.entries(h.T.H)){assert.ok(item.label&&item.theory.length>15&&item.how&&item.example,key)}
});
test('help opens one panel, does not modify field values or status, and closes on Escape',()=>{
 const h=harness(),phrase=h.$('f-phrase'),value=phrase.value,button=h.n['editor-body'].querySelectorAll('[data-help]').find(x=>x.dataset.help==='phrase');
 h.T.openGuide('phrase',button);assert.equal(h.n['help-panel'].hidden,false);assert.equal(button.getAttribute('aria-expanded'),'true');assert.match(h.n['help-example'].textContent,/aprender inglês/);
 const other=h.n['editor-body'].querySelectorAll('[data-help]').find(x=>x.dataset.help==='title');h.T.openGuide('title',other);assert.equal(button.getAttribute('aria-expanded'),'false');assert.equal(other.getAttribute('aria-expanded'),'true');
 h.doc.events.keydown({key:'Escape',preventDefault(){}});assert.equal(h.n['help-panel'].hidden,true);assert.equal(h.T.current().phrase,value);assert.equal(h.T.current().status,'pending');
});
test('draft survives tab navigation, adding evidence and switching cards; no actual XP is credited',()=>{
 const h=harness();h.$('f-phrase').value='Exemplo alterado';h.$('f-phrase').listeners.input();h.T.go('origem');h.T.go('crença');assert.equal(h.$('f-phrase').value,'Exemplo alterado');
 h.T.go('evidências');const initial=h.T.current().evidences.length;h.button('editor-body','+ Adicionar').click();assert.equal(h.T.current().evidences.length,initial+1);assert.equal(h.T.evidenceIndex,initial);
 h.$('f-fact').value='Fato de exemplo';h.$('f-fact').listeners.input();h.T.go('evidências',1);h.T.go('evidências');assert.equal(h.$('f-fact').value,'Fato de exemplo');
 h.button('actions','Iniciar').click();assert.equal(h.T.current().status,'running');h.button('actions','Pausar').click();assert.equal(h.T.current().status,'paused');h.button('actions','Concluir').click();assert.equal(h.T.current().status,'done');assert.match(h.n.message.textContent,/Nenhum XP real/);
 h.T.newCard();assert.equal(h.T.cards.length,4);assert.equal(h.T.current().title,'Nova crença');h.T.chooseCard(1);assert.equal(h.T.current().phrase,'Exemplo alterado');
});
test('mock data views stay generic; dates and totals are coherent and no sensitive titles appear',()=>{
 const h=harness();h.T.changeView('meudia');assert.equal(h.n.editor.hidden,true);assert.equal(h.n['data-card'].hidden,false);assert.match(h.n['data-card'].textContent,/00:55:00/);assert.match(h.n['data-card'].textContent,/Evidência registrada/);assert.doesNotMatch(h.n['data-card'].textContent,/Não consigo manter a disciplina/);
 const date=h.$('day-select');date.value='2026-12-25';date.onchange();assert.match(h.n['data-card'].textContent,/00:20:00/);
 h.T.changeView('dados');assert.match(h.n['data-card'].textContent,/Não informado/);assert.match(h.n['data-card'].textContent,/não há meta/);assert.equal(h.n['data-card'].querySelectorAll('table').length,1);
});

test('prototype pagination also uses standalone written labels, only where necessary',()=>{
 const h=harness();assert.equal(h.n['list-pager'].querySelectorAll('button').length,0);
 h.T.newCard();assert.deepEqual(h.n['list-pager'].querySelectorAll('button').map(x=>x.textContent),['Anterior','Próximo']);assert.equal(h.n['list-pager'].querySelectorAll('[data-help]').length,0);
 h.T.go('crença');assert.deepEqual(h.n['step-nav'].querySelectorAll('button').map(x=>x.textContent),['Anterior','Próximo']);assert.equal(h.n['step-nav'].querySelectorAll('[data-help]').length,0);
});
