'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const G=require('../gravidade-zero.js');
const today='2026-12-24',tomorrow='2026-12-25';
const row=(key,status='pending',extra={})=>({key,name:key,page:'Fazer',status,...extra});
test('prioridade respeita atraso, urgência, andamento, prazos reais e inatividade',()=>{
 const input=[row('normal'),row('late','late'),row('urgent','pending',{priority:'urgent'}),row('today','pending',{due:today}),row('future','pending',{due:'2026-12-30'}),row('running','running'),row('paused','paused'),row('rest','resting'),row('highlight','pending',{priority:'highlight'}),row('inactive','inactive',{priority:'urgent'}),row('done','done',{priority:'urgent'})];
 const original=JSON.stringify(input),out=G.project(input,today,tomorrow),map=Object.fromEntries(out.map(x=>[x.key,x.tier]));
 assert.deepEqual(map,{late:0,urgent:0,running:1,paused:1,rest:1,today:1,highlight:1,future:2,normal:2,inactive:2});
 assert.equal(JSON.stringify(input),original);assert.equal(out.some(x=>x.key==='done'),false);
});
test('elipses mantêm ordem radial, margens e separação durante voltas completas',()=>{
 for(const [w,h,scale] of [[1220,490,1],[1920,950,1],[700,350,1],[920,570,1.5],[370,250,1],[100,60,1]]) {
  for(const counts of [[1,1,1],[5,10,21],[13,0,12],[0,2,40],[4,5,0],[220,70,80]]){
   const items=counts.flatMap((n,t)=>Array.from({length:n},(_,i)=>({...row(t+':'+i),tier:t})));
   const g=G.layout(items,w,h,scale);assert.ok(g);
   const p=G.place(g),seen=p.map(x=>x.item.key);
   for(let i=1;i<g.rings.length;i++){assert.ok(g.rings[i].radius>g.rings[i-1].radius);assert.ok(g.rings[i].tier>=g.rings[i-1].tier);}
   // Independent phases, including multiple orbits of the same tier.
   for(let n=0;n<(items.length>100?8:36);n++){
    const phases=Object.fromEntries(g.rings.map((r,i)=>[r.id,n*(.17+i*.137)])),q=p.map(x=>G.point(x,g,phases[x.laneId]));
    for(let i=0;i<p.length;i++){
     const a=p[i],u=q[i],eps=1e-6;
     assert.ok(u.x-a.w/2>=g.edge-eps&&u.x+a.w/2<=w-g.edge+eps&&u.y-a.h/2>=g.edge-eps&&u.y+a.h/2<=h-g.edge+eps);
     for(let j=i+1;j<p.length;j++){const v=q[j];assert.ok(Math.abs(u.x-v.x)>=a.w+g.gap-eps||Math.abs(u.y-v.y)>=a.h+g.gap-eps);}
    }
   }
   assert.equal(seen.length,items.length);assert.deepEqual(new Set(seen),new Set(items.map(x=>x.key)));
  }
 }
});
test('todas as ações não concluídas cabem em uma única visão, com densidade adaptativa',()=>{
 for(const n of [15,91,500,1500]){
  const rows=G.project(Array.from({length:n},(_,i)=>row(String(i),i%3===0?'late':i%3===1?'running':'pending')),today,tomorrow);
  const g=G.layout(rows,1280,500),seen=G.place(g).map(x=>x.item.key);
  assert.equal(seen.length,n);assert.equal(new Set(seen).size,n);assert.deepEqual(new Set(seen),new Set(rows.map(r=>r.key)));
  if(n===15){assert.equal(g.density,'labels');assert.equal(g.rings.length,3);}
  if(n===1500){assert.equal(g.density,'points');assert.ok(g.rings.length>3);}
 }
 assert.equal(G.layout([],0,0),null);
});
test('velocidade zero mantém a fase, alteração é proporcional e órbita interna é mais rápida',()=>{
 const a=.5,dt=1000,s=G.advancePhase(a,dt,25,0),f=G.advancePhase(s,dt,100,0);
 assert.equal(G.advancePhase(a,dt,0,0),a);
 assert.ok(Math.abs((f-s)/(s-a)-4)<1e-9);
 assert.ok(G.advancePhase(a,dt,100,0)>G.advancePhase(a,dt,100,1));
 assert.ok(G.advancePhase(a,dt,100,1)>G.advancePhase(a,dt,100,2));
 assert.ok(Math.abs(G.advancePhase(a,18000,100,0)-a)<1e-9);
});
function dom(){
 class Node{
  constructor(tag,owner){this.tagName=tag;this.ownerDocument=owner;this.children=[];this.dataset={};this.events={};this.style={setProperty(k,v){this[k]=v}};this.attributes={};this.clientWidth=1000;this.clientHeight=420;this.className='';}
  get isConnected(){return this===this.ownerDocument.host||!!this.parent?.isConnected}
  append(n){n.parent=this;this.children.push(n)}
  replaceChildren(){for(const n of this.children)n.parent=null;this.children=[]}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}
  contains(n){return n===this||this.children.some(x=>x.contains(n))}
  setAttribute(k,v){this.attributes[k]=v}
  addEventListener(k,f){this.events[k]=f}
  click(){this.events.click?.({})}
  focus(){this.ownerDocument.activeElement?.events?.blur?.();this.ownerDocument.activeElement=this;this.events.focus?.();}
  query(cls){return this.children.flatMap(x=>[x,...x.queryAll()]).find(x=>x.className===cls)}
  queryAll(){return this.children.flatMap(x=>[x,...x.queryAll()])}
 }
 const doc={events:{},addEventListener(k,f){this.events[k]=f},removeEventListener(k){delete this.events[k]},querySelector(){return this.dialog?{}:null},createElement(t){return new Node(t,this)},documentElement:{}};
 let frameId=0;const frames=new Map(),motion={matches:false};
 const win={events:{},frames,motion,addEventListener(k,f){this.events[k]=f},removeEventListener(k){delete this.events[k]},getComputedStyle(){return {fontSize:'15px'}},matchMedia:()=>motion,requestAnimationFrame(f){frames.set(++frameId,f);return frameId;},cancelAnimationFrame(id){frames.delete(id);},step(time){const callbacks=[...frames.values()];frames.clear();callbacks.forEach(f=>f(time));},ResizeObserver:class{constructor(f){this.f=f}observe(){}disconnect(){doc.disconnected=true}}};
 doc.defaultView=win;doc.host=new Node('section',doc);return {doc,win,host:doc.host};
}
test('página imersiva: volta, abre ficha original, pausa e mostra todas as ações sem paginação',()=>{
 const {doc,host}=dom(),rows=G.project(Array.from({length:40},(_,i)=>row(String(i))),today,tomorrow);
 const normal=doc.createElement('div');host.append(normal);
 let back=0,open=null;
 const v=G.mount(host,{items:rows,onBack:()=>back++,onOpen:r=>open=r});
 const ui=host.query('gravity-immersive');assert.ok(ui);assert.equal(doc.activeElement.className,'gravity-back');
 const first=host.query('gravity-marker');assert.ok(first);first.click();assert.equal(open.key,first.dataset.key);
 host.query('gravity-pause').click();assert.equal(ui.dataset.paused,'true');assert.equal(v.snapshot().paused,true);
 assert.equal(host.queryAll().filter(n=>n.className==='gravity-marker').length,40);
 assert.equal(host.query('gravity-pagination'),undefined);assert.equal(Object.hasOwn(v.snapshot(),'page'),false);
 v.update(G.project([row('novo','running')],today,tomorrow));assert.equal(host.queryAll().filter(n=>n.className==='gravity-marker').length,1);assert.equal(host.query('gravity-marker').dataset.key,'novo');
 doc.dialog=true;doc.events.keydown({key:'Escape',preventDefault(){}});assert.equal(back,0);
 doc.dialog=false;doc.events.keydown({key:'Escape',preventDefault(){}});assert.equal(back,1);
 host.query('gravity-back').click();assert.equal(back,2);
 v.destroy();assert.equal(host.children.length,1);assert.equal(host.children[0],normal);assert.equal(doc.events.keydown,undefined);assert.ok(doc.disconnected);
});
test('controle real: altera a velocidade sem reiniciar a fase, salva no change, pausa e respeita acessibilidade',()=>{
 const {doc,host,win}=dom(),rows=G.project([row('urgente','late'),row('correndo','running'),row('normal')],today,tomorrow),writes=[];
 const v=G.mount(host,{items:rows,speed:25,onSpeedChange:n=>{writes.push(n);return n!==77;},onBack(){},onOpen(){}});
 const slider=host.query('gravity-speed-slider'),ui=host.query('gravity-immersive'),card=host.query('gravity-marker'),slot=card.parent;
 assert.equal(slider.value,'25');assert.equal(host.query('gravity-speed-value').textContent,'25%');
 const initial=slot.style.transform;win.step(10);win.step(50);assert.notEqual(slot.style.transform,initial);
 const phase=v.snapshot().phases;
 slider.value='100';slider.events.input();assert.equal(ui.dataset.speed,'100');assert.deepEqual(v.snapshot().phases,phase);assert.deepEqual(writes,[]);
 slider.events.change();assert.deepEqual(writes,[100]);win.step(90);assert.ok(v.snapshot().phases['0:0']>phase['0:0']);
 const beforeHover=v.snapshot().phases;card.events.pointerenter();win.step(130);
 assert.equal(v.snapshot().phases['0:0'],beforeHover['0:0']);assert.ok(v.snapshot().phases['1:0']>beforeHover['1:0']);card.events.pointerleave();
 const beforePause=v.snapshot().phases;host.query('gravity-pause').click();win.step(170);assert.deepEqual(v.snapshot().phases,beforePause);host.query('gravity-pause').click();
 slider.value='0';slider.events.input();slider.events.change();win.step(210);assert.deepEqual(v.snapshot().phases,beforePause);
 slider.value='50';slider.events.input();slider.events.change();win.motion.matches=true;win.step(250);assert.deepEqual(v.snapshot().phases,beforePause);
 win.motion.matches=false;win.step(290);assert.ok(v.snapshot().phases['0:0']>beforePause['0:0']);
 slider.value='77';slider.events.input();slider.events.change();assert.equal(slider.value,'50');assert.deepEqual(writes,[100,0,50,77]);
 v.destroy();assert.equal(win.frames.size,0);
});
test('densidade extrema conserva cada ponto e título acessível, sem cartões ou páginas',()=>{
 const {host,win}=dom(),rows=G.project(Array.from({length:500},(_,i)=>row('ação '+i,i%3===0?'late':i%3===1?'running':'pending')),today,tomorrow);
 let open=null;const v=G.mount(host,{items:rows,onBack(){},onOpen:r=>open=r});
 const markers=host.queryAll().filter(n=>n.className==='gravity-marker');
 assert.equal(markers.length,500);assert.equal(host.query('gravity-board').dataset.density,'points');
 assert.ok(markers.every(m=>m.query('gravity-name').hidden&&m.attributes['aria-label'].includes('Abrir ficha')));
 const m=markers.at(-1);m.focus();assert.equal(host.query('gravity-inspect').textContent,m.title);m.click();assert.equal(open.key,m.dataset.key);
 const sameTier=markers.find(n=>n.dataset.tier===m.dataset.tier&&n.dataset.lane!==m.dataset.lane);
 if(sameTier){win.step(10);win.step(50);const before=v.snapshot().phases;win.step(90);assert.equal(v.snapshot().phases[m.dataset.lane],before[m.dataset.lane]);assert.notEqual(v.snapshot().phases[sameTier.dataset.lane],before[sameTier.dataset.lane]);}
 assert.equal(host.query('gravity-pagination'),undefined);assert.equal(host.query('gravity-card'),undefined);v.destroy();
});
test('integração usa projeção orbital, abre ficha, restaura filtros e inclui o módulo no PWA',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),app=read('app.js'),css=read('styles.css');
 assert.match(app,/gravityRows=rows;if\(w\.gravityView&&gravityAPI\)w\.gravityView\.update\(gravityProjection\(rows\)\)/);
 assert.match(app,/onOpen:r=>\{const record=orbitRecord\(r\.id,r\.page\);if\(!record\)return;leaveGravity\(false\);openOrbitalControl\(record,r\.date,r\.slotId\|\|null\)/);
 assert.match(app,/gravityState=page==='Orbitar'\?w\.gravityView\?\.snapshot\(\):null/);
 assert.match(app,/w\.scrollTop=gravityScroll/);
 assert.match(app,/onSpeedChange:gravitySpeed=>updatePreferences\(\{gravitySpeed\}\)/);
 assert.ok(!css.includes('@keyframes gravity-drift'));
 assert.ok(!css.includes('.gravity-pagination'));assert.ok(!read('gravidade-zero.js').includes('Próximo'));assert.ok(!read('gravidade-zero.js').includes('paginate('));
 assert.match(css,/#workspace:has\(>\.gravity-immersive\)>:not\(\.gravity-immersive\)\{display:none!important\}/);
 assert.match(css,/\.gravity-board\{[^}]*overflow:hidden/);
 assert.ok(read('index.html').indexOf('gravidade-zero.js')<read('index.html').indexOf('app.js'));
 assert.ok(read('service-worker.js').includes("'./gravidade-zero.js'"));
});

test('botão Gravidade Zero usa cores da paleta com fundo mais claro e contraste em todos os temas',()=>{
 const vm=require('node:vm'),app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
 const palettes=vm.runInNewContext('('+app.match(/const palettes=(.*);/)[1]+')');
 assert.match(app,/gravityButton\.classList\.add\('gravity-launch'\)/);
 assert.match(css,/\.orbit-history-head>button\.gravity-launch\{background:color-mix\(in srgb,var\(--color-5\) 13%,#fff\);border:1px solid var\(--color-5\);color:#211c19;/);
 assert.match(css,/\.orbit-history-head>button\.gravity-launch:hover\{background:color-mix\(in srgb,var\(--color-5\) 21%,#fff\)\}/);
 assert.match(css,/:root\.dark \.orbit-history-head>button\.gravity-launch\{background:color-mix\(in srgb,var\(--color-5\) 13%,#dedcdf\)\}/);
 assert.match(css,/:root\.dark \.orbit-history-head>button\.gravity-launch:hover\{background:color-mix\(in srgb,var\(--color-5\) 21%,#dedcdf\)\}/);
 function luminance(hex){const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;}
 for(const colors of Object.values(palettes)){
  const outline=luminance(colors[4]),ink=luminance('#211c19');
  const rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16));
  const mix=(a,b,weight)=>'#'+rgb(a).map((x,i)=>Math.round(x*weight+rgb(b)[i]*(1-weight)).toString(16).padStart(2,'0')).join('');
  for(const fill of [mix(colors[4],'#ffffff',.13),mix(colors[4],'#ffffff',.21),mix(colors[4],'#dedcdf',.13),mix(colors[4],'#dedcdf',.21)]){
   assert.ok(luminance(fill)>outline);
   assert.ok((luminance(fill)+.05)/(ink+.05)>=4.5);
   assert.ok((luminance(fill)+.05)/(outline+.05)>=3);
  }
 }
});

test('sem velocidade salva, o controle começa em 5%, mantendo valores escolhidos',()=>{
 const {host}=dom();
 const v=G.mount(host,{onBack(){},onOpen(){}});
 assert.equal(host.query('gravity-speed-slider').value,'5');assert.equal(host.query('gravity-speed-value').textContent,'5%');
 v.destroy();assert.equal(G.normalizeSpeed(undefined),5);assert.equal(G.normalizeSpeed(25),25);assert.equal(G.normalizeSpeed(0),0);
});
