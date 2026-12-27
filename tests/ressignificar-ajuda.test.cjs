'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const help=read('ressignificar/help.js'),ui=read('ressignificar/ui.js'),css=read('ressignificar/ui.css');
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.hidden=false;this._text='';this.classes=new Set();this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k),add:k=>this.classes.add(k),remove:k=>this.classes.delete(k)};}
 set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ');}
 appendChild(n){n.parent=this;this.children.push(n);return n;}replaceChildren(){this.children.forEach(c=>c.parent=null);this.children=[];this._text='';}
 setAttribute(k,v){this.attrs[k]=String(v);}removeAttribute(k){delete this.attrs[k];}addEventListener(k,v){this.listeners[k]=v;}removeEventListener(k,v){if(this.listeners[k]===v)delete this.listeners[k];}focus(options){this.focused=true;this.focusOptions=options;}click(){this.listeners.click?.();}showModal(){assert.equal(this.tagName,'dialog');assert.equal(this.hidden,false);this.open=true;this.shows=(this.shows||0)+1;}close(){this.open=false;this.closes=(this.closes||0)+1;this.listeners.close?.();}
}
const find=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>find(c,p))];
function harness(){const ctx=vm.createContext({document:{createElement:t=>new Node(t)}});vm.runInContext(help,ctx);vm.runInContext(ui,ctx);const w=new Node('main'),section=ctx.OrbitarRessignificarUI.render(w);
 const get=c=>find(section,n=>n.className===c)[0];const buttons=()=>find(section,n=>n.className==='rs-help-toggle');const tabs=find(section,n=>n.className==='rs-step-button');return {ctx,w,section,get,buttons,tabs,api:ctx.OrbitarRessignificarHelp};
}
test('catalog has stable unique semantic keys, immutable records and theory/how/example for all entries',()=>{
 const H=require('../ressignificar/help.js');assert.equal(Object.keys(H.catalog).length,153);assert.ok(Object.isFrozen(H.catalog));
 for(const [key,h] of Object.entries(H.catalog)){assert.ok(Object.isFrozen(h),key);assert.ok(h.label&&h.theory.length>12&&h.how.length>10&&h.example.length>5,key);assert.equal(H.get(key),h);if(h.source)assert.match(h.reference,/Vídeo indicado/);}
 for(const key of ['constructor','toString','__proto__','notRegistered'])assert.throws(()=>H.get(key),/não catalogada/);
 assert.match(H.get('who').reference,/14:37–16:00/);assert.match(H.get('fact').reference,/16:01–17:24/);assert.match(H.get('revised').reference,/17:25–18:19/);
 assert.equal(H.get('experiment').reference,null);
});
test('production catalog covers all semantic identifiers in the standalone prototype, without loading prototype code',()=>{
 const H=require('../ressignificar/help.js');const prototype=read('docs/ressignificar/prototipo.html');const literal=prototype.slice(prototype.indexOf('const H={'),prototype.indexOf('const tabs='));
 for(const match of literal.matchAll(/^\s*([\p{L}\w]+):entry\(/gmu))assert.ok(H.catalog[match[1]],match[1]);
 assert.match(read('index.html'),/src="ressignificar\/help\.js".*src="ressignificar\/ui\.js"/);assert.match(read('service-worker.js'),/\.\/ressignificar\/help\.js/);
});
test('all 24 field placements, six view buttons have distinct adjacent guides and source is a standalone command',()=>{
 const h=harness();let fields=0;for(const tab of h.tabs){tab.click();const pairs=find(h.section,n=>n.className==='rs-control-pair');
  assert.equal(pairs.length,6);for(const pair of pairs){assert.equal(pair.children.length,2);assert.ok(['a','button'].includes(pair.children[0].tagName));assert.equal(pair.children[1].className,'rs-help-toggle');}
  const visibleFields=find(h.section,n=>n.className==='rs-field');assert.equal(visibleFields.length,4);
  for(const field of visibleFields){const toggle=field.children[1];assert.equal(toggle.className,'rs-help-toggle');assert.match(toggle.attrs['aria-label'],/^Orientação:/);assert.equal(toggle.attrs['aria-controls'],h.get('rs-context-guide').id);assert.equal(toggle.attrs['aria-expanded'],'false');assert.ok(h.api.get(toggle.attrs['data-rs-help']));fields++;}
  for(const b of h.buttons()){b.click();assert.equal(h.get('rs-context-guide').hidden,false);assert.equal(h.get('rs-context-guide').open,true);assert.equal(h.get('rs-example'),undefined);assert.equal(h.buttons().filter(x=>x.attrs['aria-expanded']==='true').length,1);const item=h.api.get(b.attrs['data-rs-help']);assert.ok(h.get('rs-help-body').textContent.includes(item.theory));assert.ok(h.get('rs-help-body').textContent.includes(item.how));assert.ok(h.get('rs-help-body').textContent.includes(item.example));b.click();assert.equal(h.get('rs-context-guide').hidden,true);assert.equal(h.get('rs-context-guide').open,false);assert.equal(h.get('rs-example'),undefined);}
 }
 assert.equal(fields,24);assert.equal(find(h.section,n=>['input','textarea','form'].includes(n.tagName)).length,0);
});
test('only one guide open, tab switch resets, Escape and close restore focus without changing active tab',()=>{
 const h=harness(),a=h.buttons().find(b=>b.attrs['data-rs-help']==='phrase'),b=h.buttons().find(b=>b.attrs['data-rs-help']==='context');
 assert.equal(h.get('rs-context-guide').hidden,true);a.click();assert.equal(a.textContent,'−');b.click();assert.equal(a.textContent,'?');assert.equal(a.attrs['aria-expanded'],'false');assert.equal(b.attrs['aria-expanded'],'true');
 let prevented=0,stopped=0;h.section.listeners.keydown({key:'Escape',preventDefault(){prevented++},stopPropagation(){stopped++}});assert.equal(prevented,1);assert.equal(stopped,1);assert.equal(b.focused,true);assert.equal(h.get('rs-context-guide').hidden,true);assert.equal(h.tabs[0].attrs['aria-pressed'],'true');
 a.click();h.get('rs-help-close').click();assert.equal(a.focused,true);assert.equal(a.attrs['aria-expanded'],'false');
 a.click();h.tabs[1].click();assert.equal(a.attrs['aria-expanded'],'false');assert.equal(h.get('rs-context-guide').hidden,true);assert.equal(h.tabs[1].attrs['aria-pressed'],'true');assert.ok(h.buttons().find(x=>x.attrs['data-rs-help']==='age'));
});
test('guides are reusable per host, independently scoped, and create distinct IDs without private data or side effects',()=>{
 const h=harness(),w2=new Node('main'),s2=h.ctx.OrbitarRessignificarUI.render(w2),toggle=find(s2,n=>n.className==='rs-help-toggle')[0],g2=find(s2,n=>n.className==='rs-context-guide')[0];
 assert.notEqual(g2.id,h.get('rs-context-guide').id);toggle.click();assert.equal(g2.hidden,false);assert.equal(h.get('rs-context-guide').hidden,true);
 for(const code of [help,ui])assert.doesNotMatch(code,/\b(?:localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*[.(]|state\.records|awardXP/);
 assert.match(css,/var\(--accent\)/);assert.match(css,/var\(--surface\)/);assert.doesNotMatch(css,/overflow\s*:\s*(auto|scroll)/);
});

test('native top-layer dialog exposes one compact section at a time and closes via cancel, X, navigation or another guide',()=>{
 const h=harness(),a=h.buttons().find(b=>b.attrs['data-rs-help']==='phrase'),dialog=h.get('rs-context-guide');
 assert.equal(dialog.tagName,'dialog');assert.equal(dialog.attrs.role,'dialog');assert.equal(dialog.attrs['aria-modal'],'true');assert.equal(a.attrs['aria-haspopup'],'dialog');
 a.click();assert.equal(dialog.open,true);assert.equal(dialog.shows,1);assert.equal(h.get('rs-help-close').focused,true);
 const compact=find(dialog,n=>n.className==='rs-help-page');const parts=find(dialog,n=>n.className==='rs-help-part');
 assert.equal(compact.length,3);assert.equal(parts.length,3);assert.equal(parts[0].attrs['data-active'],'true');
 compact[2].click();assert.equal(parts[2].attrs['data-active'],'true');assert.equal(parts[0].attrs['data-active'],'false');assert.equal(compact[2].attrs['aria-pressed'],'true');assert.equal(dialog.open,true);
 let stopped=0,prevented=0;dialog.listeners.cancel({preventDefault(){prevented++},stopPropagation(){stopped++}});assert.equal(stopped,1);assert.equal(prevented,1);assert.equal(dialog.open,false);assert.equal(dialog.hidden,true);assert.equal(a.attrs['aria-expanded'],'false');assert.equal(a.focusOptions.preventScroll,true);
 a.click();assert.equal(find(dialog,n=>n.className==='rs-help-part')[0].attrs['data-active'],'true');
 const w2=new Node('main'),s2=h.ctx.OrbitarRessignificarUI.render(w2),b=find(s2,n=>n.className==='rs-help-toggle')[0];b.click();assert.equal(dialog.hidden,true);assert.equal(a.attrs['aria-expanded'],'false');assert.equal(find(s2,n=>n.className==='rs-context-guide')[0].open,true);
 assert.match(css,/dialog\.rs-context-guide\s*\{[^}]*position:fixed/s);assert.match(css,/dialog\.rs-context-guide\[open\]:not\(\[hidden\]\)/);assert.match(css,/\.rs-help-part:not\(\[data-active="true"\]\)\{display:none\}/);
});
