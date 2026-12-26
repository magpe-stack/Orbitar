'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../orbit-window.js'),'utf8'),css=fs.readFileSync(require.resolve('../styles.css'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
function harness(){
 const draws=[],children=[],attributes={};
 let color='#167039',pref={enabled:true,name:'Orbit',petHead:0,petVisible:false};
 const launch={hidden:false,append(x){this.child=x},setAttribute(k,v){attributes[k]=v}};
 const launchCtx={},canvas={getContext:()=>launchCtx,setAttribute(k,v){this[k]=v}};
 const pet={hidden:true,dataset:{}},bubbles={hidden:true},p={};
 const ctx=vm.createContext({host:{append(x){children.push(x)}},H:{draw(c,opts){assert.equal(c,launchCtx);draws.push(opts)}},p,pet,bubbles,
  document:{documentElement:{},createElement:t=>t==='button'?launch:canvas},
  getComputedStyle:()=>({getPropertyValue:()=>color}),
  window:{orbitAIPrefs:()=>pref},q:()=>({}),select:{},ranges:[{},{}],place(){},endNatural(){},stop(){},generation:0,busy:false,history:[],innerWidth:1400,innerHeight:900});
 vm.runInContext(cut('const launch=document.createElement','const pet=document.createElement')+cut('function prefs(){','window.addEventListener(\'orbit-prefs\',prefs)'),ctx);
 return {launch,attributes,canvas,draws,children,refresh:()=>ctx.prefs(),setPrefs:x=>{pref={...pref,...x};ctx.prefs()},setColor:x=>{color=x;ctx.renderLaunchIcon()}};
}
test('Orbit head replaces visible text with canvas and accessible action name',()=>{
 const h=harness();h.refresh();
 assert.equal(h.children[0],h.launch);assert.equal(h.launch.child,h.canvas);assert.equal(h.launch.textContent,undefined);assert.equal(h.launch.type,'button');assert.equal(h.canvas.width,512);assert.equal(h.canvas.height,512);
 assert.equal(h.canvas['aria-hidden'],'true');assert.equal(h.attributes['aria-label'],'Exibir Orbit');assert.equal(h.attributes['aria-pressed'],'false');
 assert.equal(h.draws.length,1);assert.equal(h.draws[0].head,0);
 h.setPrefs({name:'Astro',petVisible:true});assert.equal(h.attributes['aria-label'],'Recolher Astro');assert.equal(h.attributes['aria-pressed'],'true');assert.equal(h.draws.length,1);
});
test('selected head and theme color refresh; hidden Orbit does not redraw',()=>{
 const h=harness();h.refresh();
 h.setPrefs({petHead:5});assert.equal(h.draws.at(-1).head,5);
 h.setColor('#664429');assert.equal(h.draws.at(-1).color,'#664429');
 let count=h.draws.length;h.refresh();assert.equal(h.draws.length,count);
 h.setPrefs({enabled:false,petHead:4});assert.equal(h.launch.hidden,true);assert.equal(h.draws.length,count);
 h.setPrefs({enabled:true});assert.equal(h.draws.at(-1).head,4);
 assert.match(src,/new MutationObserver\(renderLaunchIcon\)\.observe\(document\.documentElement,\{attributes:true,attributeFilter:\['class','style'\]\}\)/);
 assert.match(src,/select\.onchange=\(\)=>\{update\(\{petHead:\+select\.value\}\);renderLaunchIcon\(\);\}/);
});
test('both top controls use shared circle, theme and same dimensions; save has no text',()=>{
 assert.match(css,/\.header-tools button\{[^}]*width:40px;height:40px;[^}]*border-radius:50%;background:var\(--accent\)/);
 assert.match(css,/\.header-tools \.orbit-launch canvas\{[^}]*width:38px;height:38px;pointer-events:none/);
 assert.match(css,/\.header-tools \.orbit-launch\[hidden\]\{display:none\}/);
 assert.doesNotMatch(css,/\.header-tools #quick-save\{/);
 const button=html.match(/<button id="quick-save"[^>]*>(.*?)<\/button>/)[1];
 assert.equal(button.replace(/<[^>]*>/g,''),'');
 assert.match(html,/<button id="quick-save"[^>]*aria-label="Salvar"/);
 assert.doesNotMatch(src,/launch\.textContent/);
});
