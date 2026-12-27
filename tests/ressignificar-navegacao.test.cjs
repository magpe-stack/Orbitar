const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const app=read('app.js'),html=read('index.html'),ui=read('ressignificar/ui.js'),sw=read('service-worker.js');
test('Ressignificar is the ninth action and gets an icon, without expanding legacy record types',()=>{
 const ctx=vm.createContext({});vm.runInContext(app.match(/const pages=\[[^\]]+\];/)[0]+app.match(/const actionPages=\[[^\]]+\];/)[0]+app.match(/const pageIcons=\[[^\]]+\];/)[0]+';globalThis.out={pages,actionPages,pageIcons}',ctx);
 assert.equal(ctx.out.actionPages.length,9);assert.equal(ctx.out.actionPages[8],'Ressignificar');assert.equal(ctx.out.pageIcons.length,9);assert.ok(!ctx.out.pages.includes('Ressignificar'));assert.match(app,/Ações:actionPages/);assert.match(app,/actionPages\.forEach\(\(p,i\)=>/);
 assert.match(app,/Avaliar','Ressignificar'\]\.includes\(a.home\)/);
});
test('dedicated action branch renders UI and selects sidebar without legacy record filters',()=>{
 const start=app.indexOf("if(page==='Ressignificar'){if(globalThis.OrbitarRessignificarRecordsUI");
 const end=app.indexOf('renderTagFilter(w);',start);assert.ok(start>0&&end>start);
 function sidebar(page){return {dataset:{page},classList:{toggle(k,v){this[k]=v}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}}}
 const buttons=[sidebar('Fazer'),sidebar('Ressignificar')];const w={};let count=0;
 const ctx=vm.createContext({page:'Ressignificar',w,document:{querySelectorAll(){return buttons}},OrbitarRessignificarUI:{render(el){assert.equal(el,w);count++}},renderTagFilter(){assert.fail('legacy tag filter called')}});
 vm.runInContext('(function(){'+app.slice(start,end)+'renderTagFilter(w)})()',ctx);
 assert.equal(count,1);assert.equal(buttons[1]['aria-current'],'page');assert.equal(buttons[0]['aria-current'],undefined);
});
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.classList={toggle:(k,v)=>{this[k]=v},add:k=>{this[k]=true},remove:k=>{this[k]=false}}}
 appendChild(n){this.children.push(n);return n}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.listeners[k]=v}focus(){this.focused=true}
}
const find=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>find(c,p))];
test('native presentation renders six keyboard navigable tabs with examples and expandable guidance, no data entry',()=>{
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)}});vm.runInContext(read('ressignificar/help.js'),ctx);vm.runInContext(ui,ctx);
 const workspace=new Node('main'),section=ctx.OrbitarRessignificarUI.render(workspace);
 const tabs=find(section,n=>n.className==='rs-step-button');assert.equal(tabs.length,6);assert.deepEqual(tabs.map(n=>n.textContent),['Crença','Origem','Evidências','Reinterpretação','Experiências','Evolução']);
 const panel=find(section,n=>n.className==='rs-panel')[0];
 for(let i=0;i<6;i++){tabs[i].listeners.click();assert.equal(tabs[i].attrs['aria-pressed'],'true');assert.equal(tabs.filter(b=>b.attrs['aria-pressed']==='true').length,1);assert.equal(panel.attrs['aria-labelledby'],tabs[i].id);assert.equal(find(panel,n=>n.className==='rs-field').length,4);assert.equal(find(panel,n=>n.className==='rs-help-toggle').length,5);assert.equal(find(panel,n=>n.className==='rs-context-guide').length,1);assert.equal(find(panel,n=>n.className==='rs-example').length,0);assert.equal(find(panel,n=>n.className==='rs-lead').length,0)}
 tabs[5].listeners.keydown({key:'ArrowRight',preventDefault(){}});assert.ok(tabs[0].focused);assert.equal(tabs[0].attrs['aria-pressed'],'true');
 assert.equal(find(section,n=>['input','textarea','select','form'].includes(n.tagName)).length,0);
 assert.equal(find(section,n=>n.textContent==='Protótipo').length,0);assert.equal(find(section,n=>n.tagName==='a').length,0);
 assert.equal(find(section,n=>n.className==='rs-notice').length,0);const guide=find(section,n=>n.className==='rs-context-guide')[0];assert.equal(guide.hidden,true);const intro=find(section,n=>n.attrs['data-rs-help']==='preview')[0];intro.listeners.click();assert.equal(guide.hidden,false);assert.match(guide.children[1].children[0].children[1].textContent,/abas reais Crença, Origem, Evidências, Reinterpretação, Experiências e Evolução estão nas fichas privadas/);
 const source=find(section,n=>n.tagName==='button'&&n.textContent==='Fonte')[0];source.listeners.click();assert.equal(guide.hidden,false);assert.ok(find(guide,n=>n.textContent?.includes('Em 22 minutos vou destruir a imagem que você tem de si mesmo')).length);assert.equal(find(guide,n=>n.className==='rs-help-source-address')[0].textContent,'<https://www.youtube.com/watch?v=b4XEHUTnI4w>');assert.equal(find(guide,n=>n.tagName==='a').length,0);const how=guide.children[1].children[1];assert.equal(how.children[0].textContent,'Como usar');assert.equal(how.children.at(-1).className,'rs-help-source-address');assert.equal(find(section,n=>n.attrs['data-rs-help']==='source').length,0);assert.equal(source.textContent,'Fonte');source.listeners.click();assert.equal(guide.hidden,true);assert.equal(source.textContent,'Fonte');assert.equal(source.attrs['aria-expanded'],'false');assert.ok(source.focused);
});
test('page resources are loaded and cached; vault, storage and game are not accessed',()=>{
 assert.match(html,/href="ressignificar\/ui.css"/);assert.match(html,/src="ressignificar\/ui.js"/);
 for(const f of ['ressignificar/help.js','ressignificar/ui.js','ressignificar/ui.css','docs/ressignificar/prototipo.html']){assert.ok(sw.includes('./'+f));assert.ok(read(f).length>0)}
 assert.doesNotMatch(ui,/localStorage|sessionStorage|indexedDB|fetch\(|state\.records|\.commit\(|awardXP/);
 assert.match(read('ressignificar/ui.css'),/var\(--accent\)/);assert.doesNotMatch(read('ressignificar/ui.css'),/overflow\s*:\s*(auto|scroll)/);
});

test('Ressignificar receives a concise subtitle through the same action descriptions renderer',()=>{
 const ctx=vm.createContext({});const assignment=app.match(/const descriptions=\{[^}]+\};/)[0];
 vm.runInContext(assignment+';globalThis.description=descriptions.Ressignificar;',ctx);
 assert.equal(ctx.description,'Reflexão sobre crenças limitantes');
 assert.match(app,/if\(descriptions\[page\]\)el\('p',descriptions\[page\],w\);/);
 assert.doesNotMatch(app,/page!==['"]Ressignificar['"]&&descriptions\[page\]/);
});
