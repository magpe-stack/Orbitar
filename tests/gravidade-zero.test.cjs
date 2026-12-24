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
test('regiões mantêm ordem radial e não colidem mesmo no extremo da animação',()=>{
 for(const [w,h,scale] of [[1220,490,1],[1920,950,1],[700,350,1],[920,570,1.5],[370,250,1],[100,60,1]]) {
  const g=G.geometry(w,h,scale);
  assert.ok(g.capacity<=30);
  for(let n=1;n<=g.capacity;n++)for(let u=0;u<=n;u++)for(let m=0;m<=n-u;m++){
   const items=Array.from({length:n},(_,i)=>({...row(String(i)),tier:i<u?0:i<u+m?1:2})),p=G.place(items,g);
   assert.equal(p.length,n);
   for(let i=0;i<n;i++){
    const a=p[i];assert.ok(a.x-a.w/2-a.drift>=0&&a.x+a.w/2+a.drift<=w&&a.y-a.h/2-a.drift>=0&&a.y+a.h/2+a.drift<=h);
    for(let j=i+1;j<n;j++){
     const b=p[j];assert.ok(Math.abs(a.x-b.x)>=a.w+2*a.drift||Math.abs(a.y-b.y)>=a.h+2*a.drift);
     if(a.item.tier<b.item.tier)assert.ok(a.radius<=b.radius+1e-10);
    }
   }
  }
 }
});
test('não há perda de cartões ao paginar e não há rolagem no layout',()=>{
 const rows=G.project(Array.from({length:91},(_,i)=>row(String(i),i%3===0?'late':'pending')),today,tomorrow);
 const g=G.geometry(1024,400),seen=[];
 for(let i=0;i<rows.length;i+=g.capacity)seen.push(...G.place(rows.slice(i,i+g.capacity),g).map(p=>p.item.key));
 assert.deepEqual(seen,rows.map(r=>r.key));assert.equal(new Set(seen).size,91);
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
  focus(){this.ownerDocument.activeElement=this}
  query(cls){return this.children.flatMap(x=>[x,...x.queryAll()]).find(x=>x.className===cls)}
  queryAll(){return this.children.flatMap(x=>[x,...x.queryAll()])}
 }
 const doc={events:{},addEventListener(k,f){this.events[k]=f},removeEventListener(k){delete this.events[k]},querySelector(){return this.dialog?{}:null},createElement(t){return new Node(t,this)},documentElement:{}};
 const win={events:{},addEventListener(k,f){this.events[k]=f},removeEventListener(k){delete this.events[k]},getComputedStyle(){return {fontSize:'15px'}},ResizeObserver:class{constructor(f){this.f=f}observe(){}disconnect(){doc.disconnected=true}}};
 doc.defaultView=win;doc.host=new Node('section',doc);return {doc,win,host:doc.host};
}
test('página imersiva: volta, abre ficha original, pausa, pagina e atualiza sem gravar',()=>{
 const {doc,host}=dom(),rows=G.project(Array.from({length:40},(_,i)=>row(String(i))),today,tomorrow);
 const normal=doc.createElement('div');host.append(normal);
 let back=0,open=null;
 const v=G.mount(host,{items:rows,onBack:()=>back++,onOpen:r=>open=r});
 const ui=host.query('gravity-immersive');assert.ok(ui);assert.equal(doc.activeElement.className,'gravity-back');
 const first=host.query('gravity-card');assert.ok(first);first.click();assert.equal(open.key,first.dataset.key);
 host.query('gravity-pause').click();assert.equal(ui.dataset.paused,'true');assert.equal(v.snapshot().paused,true);
 const pager=host.query('gravity-pagination');pager.children[2].click();assert.equal(v.snapshot().page,1);
 v.update(G.project([row('novo','running')],today,tomorrow));assert.equal(v.snapshot().page,0);assert.equal(host.query('gravity-card').dataset.key,'novo');
 doc.dialog=true;doc.events.keydown({key:'Escape',preventDefault(){}});assert.equal(back,0);
 doc.dialog=false;doc.events.keydown({key:'Escape',preventDefault(){}});assert.equal(back,1);
 host.query('gravity-back').click();assert.equal(back,2);
 v.destroy();assert.equal(host.children.length,1);assert.equal(host.children[0],normal);assert.equal(doc.events.keydown,undefined);assert.ok(doc.disconnected);
});
test('integração usa projeção orbital, abre ficha, restaura filtros e inclui o módulo no PWA',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),app=read('app.js'),css=read('styles.css');
 assert.match(app,/gravityRows=rows;if\(w\.gravityView&&gravityAPI\)w\.gravityView\.update\(gravityProjection\(rows\)\)/);
 assert.match(app,/onOpen:r=>\{const record=orbitRecord\(r\.id,r\.page\);if\(!record\)return;leaveGravity\(false\);openOrbitalControl\(record,r\.date,r\.slotId\|\|null\)/);
 assert.match(app,/gravityState=page==='Orbitar'\?w\.gravityView\?\.snapshot\(\):null/);
 assert.match(app,/w\.scrollTop=gravityScroll/);
 assert.match(css,/#workspace:has\(>\.gravity-immersive\)>:not\(\.gravity-immersive\)\{display:none!important\}/);
 assert.match(css,/\.gravity-board\{[^}]*overflow:hidden/);
 assert.ok(read('index.html').indexOf('gravidade-zero.js')<read('index.html').indexOf('app.js'));
 assert.ok(read('service-worker.js').includes("'./gravidade-zero.js'"));
});
