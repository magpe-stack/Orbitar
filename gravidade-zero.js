// Gravidade Zero: projeção somente de leitura das ações orbitais.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.OrbitarGravidadeZero=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const ACTIVE=new Set(['running','paused','resting']);
 const statuses={running:'Executando',paused:'Pausado',resting:'Descansando',pending:'Pendente',late:'Atrasado',inactive:'Inativo'};
 const zones=['Centro · urgentes e atrasadas','Órbita intermediária · andamento e próximas','Órbita externa · demais ações'];
 function tier(item,today,tomorrow){
  if(item.status==='late')return 0;
  if(item.status==='inactive')return 2;
  if(item.priority==='urgent')return 0;
  if(ACTIVE.has(item.status)||item.priority==='highlight'||(item.due&&item.due>=today&&item.due<=tomorrow))return 1;
  return 2;
 }
 function project(items,today,tomorrow){
  const statusRank={late:0,running:1,paused:2,resting:3,pending:4,inactive:5};
  return items.filter(x=>x.status!=='done').map(x=>({...x,tier:tier(x,today,tomorrow)}))
   .sort((a,b)=>a.tier-b.tier||(statusRank[a.status]??6)-(statusRank[b.status]??6)||
    String(a.due||'9999').localeCompare(String(b.due||'9999'))||
    String(a.name).localeCompare(String(b.name),'pt-BR')||String(a.key).localeCompare(String(b.key)));
 }
 // Normalize the trajectory axes by the padded marker footprint. A chord
 // or radial separation >= sqrt(2) guarantees non-overlap of horizontal
 // labels, even when different rings move or pause independently.
 const TAU=2*Math.PI,SEPARATION=Math.SQRT2+.015,MIN_RADIUS=.12;
 const PERIODS=[18000,28000,40000];
 function normalizeSpeed(value){return Number.isFinite(Number(value))?Math.max(0,Math.min(100,Math.round(Number(value)))):5;}
 function ringCapacity(radius){
  if(radius<SEPARATION/2)return 1;
  return Math.max(1,Math.floor(Math.PI/Math.asin(SEPARATION/(2*radius))));
 }
 function geometry(width,height,shape){
  const {w,h,dot,font,gap,edge,labels}=shape;
  const ax=(width-w)/2-edge,ay=(height-h)/2-edge;
  const maxR=Math.min(ax/(w+gap),ay/(h+gap));
  if(maxR<MIN_RADIUS)return null;
  const sx=ax/maxR,sy=ay/maxR,radii=[];
  // Reserve all possible lanes, with the largest one close to the edge.
  for(let r=maxR;r>=MIN_RADIUS-1e-8;r-=SEPARATION)radii.push({radius:r,rx:r*sx,ry:r*sy,capacity:ringCapacity(r)});
  radii.reverse();
  return {width,height,w,h,dot,font,gap,edge,labels,radii,maxR,sx,sy};
 }
 function allocate(groups,g){
  if(!g)return null;
  const rings=g.radii,counts=groups.map(a=>a.length),prefix=[0];
  for(const r of rings)prefix.push(prefix.at(-1)+r.capacity);
  if(prefix.at(-1)<counts.reduce((a,b)=>a+b,0))return null;
  const memo=new Map();
  // Work from the outer band inward. Try radii near the band's preferred
  // position first, reserving enough inner lanes for the higher priorities.
  function solve(t,upper){
   if(t<0)return [];
   if(!counts[t])return solve(t-1,upper);
   if(upper<0||prefix[upper+1]<counts.slice(0,t+1).reduce((a,b)=>a+b,0))return null;
   const key=t+':'+upper;if(memo.has(key))return memo.get(key);
   const target=g.maxR*[.27,.62,1][t];
   const ends=Array.from({length:upper+1},(_,i)=>i).sort((a,b)=>Math.abs(rings[a].radius-target)-Math.abs(rings[b].radius-target)||a-b);
   for(const end of ends){
    let begin=end,capacity=0;
    while(begin>=0&&capacity<counts[t])capacity+=rings[begin--].capacity;
    if(capacity<counts[t])continue;
    const inside=solve(t-1,begin);if(inside===null)continue;
    const selected=rings.slice(begin+1,end+1);let offset=0;
    const outer=selected.map((r,i)=>{
     const items=groups[t].slice(offset,offset+r.capacity);offset+=items.length;
     return {...r,tier:t,id:t+':'+i,items};
    }).filter(r=>r.items.length);
    const result=inside.concat(outer);memo.set(key,result);return result;
   }
   memo.set(key,null);return null;
  }
  return solve(2,rings.length-1);
 }
 function layout(items,width,height,scale=1){
  width=Math.max(0,Math.floor(width));height=Math.max(0,Math.floor(height));
  scale=Math.max(.85,Math.min(1.65,Number(scale)||1));
  if(width<1||height<1)return null;
  const groups=[0,1,2].map(t=>items.filter(i=>i.tier===t));
  const sizes=[
   {w:112*scale,h:28*scale,dot:12*scale,font:11*scale,gap:6,edge:7,labels:true},
   {w:86*scale,h:25*scale,dot:10*scale,font:10.5*scale,gap:5,edge:6,labels:true},
   {w:62*scale,h:23*scale,dot:9*scale,font:10*scale,gap:4,edge:5,labels:true},
   {w:48*scale,h:21*scale,dot:8*scale,font:10*scale,gap:3,edge:4,labels:true}
  ];
  for(const shape of sizes){
   const g=geometry(width,height,shape),rings=allocate(groups,g);
   if(rings!==null)return {...g,rings,density:'labels'};
  }
  // At extreme density, preserve every individual action on this page.
  // Titles remain available via hover, keyboard focus and the action's label.
  // Shrink point footprints only as far as needed, instead of paging them.
  let dot=Math.min(10*scale,Math.max(.1,Math.min(width,height)/5));
  for(let i=0;i<32;i++,dot*=.72){
   const gap=dot*.45,edge=Math.min(5,Math.min(width,height)*.035);
   const g=geometry(width,height,{w:dot,h:dot,dot,font:10*scale,gap,edge,labels:false}),rings=allocate(groups,g);
   if(rings!==null)return {...g,rings,density:'points'};
  }
  return null; // Only an effectively unavailable viewport can reach this.
 }
 function place(g){
  return g.rings.flatMap(r=>r.items.map((item,i)=>({
   item,tier:r.tier,laneId:r.id,radius:r.radius,rx:r.rx,ry:r.ry,w:g.w,h:g.h,
   angle:-Math.PI/2+r.tier*.53+TAU*i/r.items.length
  })));
 }
 function point(placement,g,phase=0){
  const a=placement.angle+phase;
  return {x:g.width/2+placement.rx*Math.cos(a),y:g.height/2+placement.ry*Math.sin(a)};
 }
 function advancePhase(phase,elapsed,speed,tier){
  return (phase+TAU*Math.max(0,elapsed)*normalizeSpeed(speed)/100/PERIODS[tier])%TAU;
 }
 function mount(workspace,{items=[],onBack,onOpen,initial={},speed:initialSpeed=5,onSpeedChange=()=>true}={}){
  const doc=workspace.ownerDocument,win=doc.defaultView;
  const make=(tag,cls,content,parent)=>{
   const e=doc.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;
   if(parent)parent.append(e);return e;
  };
  const button=(name,parent,action,cls)=>{
   const b=make('button',cls,name,parent);b.type='button';b.addEventListener('click',action);return b;
  };
  let paused=!!initial.paused,dead=false,signature='',rows=items;
  let speed=normalizeSpeed(initialSpeed),savedSpeed=speed;
  const phases=Object.create(null);for(const [k,v] of Object.entries(initial.phases||{}))if(/^\d+:\d+$/.test(k)&&Number.isFinite(v))phases[k]=v%TAU;
  let lanes=[],renderGeometry=null,frame=null,lastTime=null;
  const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
  function reducedMotion(){const classes=doc.documentElement.classList;return !!(reduced?.matches||classes?.contains('a11y-motion')||classes?.contains('appearance-still'));}
  function moveLane(lane){
   for(const {slot,p} of lane.markers){
    const q=point(p,renderGeometry,phases[lane.id]);
    slot.style.transform='translate3d('+(q.x-p.w/2)+'px,'+(q.y-p.h/2)+'px,0)';
   }
  }
  function tick(time){
   if(dead||!view.isConnected){frame=null;return;}
   const dt=lastTime===null?0:Math.min(80,Math.max(0,time-lastTime));lastTime=time;
   if(!paused&&speed>0&&!doc.hidden&&!reducedMotion())for(const lane of lanes){
    if(lane.hover||lane.focus)continue;
    phases[lane.id]=advancePhase(phases[lane.id],dt,speed,lane.tier);moveLane(lane);
   }
   frame=win.requestAnimationFrame(tick);
  }
  function syncSpeed(){slider.value=String(speed);speedValue.textContent=speed+'%';slider.setAttribute('aria-valuetext',speed===0?'0%, imóvel':speed+'%');view.dataset.speed=String(speed);}
  function commitSpeed(){
   if(speed===savedSpeed)return true;
   let saved=false;try{saved=onSpeedChange(speed)!==false;}catch{}
   if(saved)savedSpeed=speed;else{speed=savedSpeed;syncSpeed();}
   return saved;
  }
  const view=make('section','gravity-immersive',undefined,workspace);view.setAttribute('aria-label','Gravidade Zero');
  const bar=make('div','gravity-toolbar',undefined,view);
  const back=button('← Voltar',bar,()=>{commitSpeed();onBack();},'gravity-back');back.title='Voltar à lista de Orbitar (Esc)';
  const title=make('div','gravity-title',undefined,bar);make('h2','', 'Gravidade Zero',title);
  const total=make('span','gravity-total','',title);total.setAttribute('role','status');
  const speedControl=make('label','gravity-speed',undefined,bar);
  make('span','gravity-speed-label','Velocidade',speedControl);
  const slider=make('input','gravity-speed-slider',undefined,speedControl);slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.setAttribute('aria-label','Velocidade orbital');
  slider.title='0% imóvel · 5% padrão · 100% máxima';
  const speedValue=make('output','gravity-speed-value','',speedControl);
  slider.addEventListener('input',()=>{speed=normalizeSpeed(slider.value);syncSpeed();});
  slider.addEventListener('change',()=>{speed=normalizeSpeed(slider.value);syncSpeed();commitSpeed();});
  syncSpeed();
  const pause=button('',bar,()=>{paused=!paused;syncPause();},'gravity-pause');
  function syncPause(){view.dataset.paused=String(paused);pause.textContent=paused?'Animar':'Pausar';pause.setAttribute('aria-pressed',String(paused));pause.title=paused?'Retomar movimento das ações':'Pausar movimento das ações';}
  syncPause();
  const legend=make('div','gravity-legend',undefined,view);
  zones.forEach((z,i)=>{const s=make('span','',z,legend);s.dataset.tier=String(i);});
  const board=make('div','gravity-board',undefined,view);board.setAttribute('aria-label','Ações em órbita');
  const inspect=make('div','gravity-inspect','',view);inspect.setAttribute('role','status');
  function refreshInspect(){
   const active=lanes.map(l=>l.focus).find(Boolean)||lanes.map(l=>l.hover).find(Boolean);
   inspect.textContent=active?active.title:renderGeometry?.density==='points'?'Passe o mouse ou use Tab para identificar uma ação.':'';
   inspect.title=active?.title||'';
  }
  function draw(){
   if(dead||!view.isConnected)return;
   const scale=parseFloat(win.getComputedStyle(doc.documentElement).fontSize)/15;
   const sig=JSON.stringify([board.clientWidth,board.clientHeight,scale,rows.map(x=>[x.key,x.name,x.page,x.status,x.tier,x.detail])]);
   if(sig===signature)return;signature=sig;
   const focusKey=board.contains(doc.activeElement)?doc.activeElement.dataset.key:null;
   const g=layout(rows,board.clientWidth,board.clientHeight,scale);
   total.textContent=rows.length+' '+(rows.length===1?'ação na órbita':'ações na órbita');
   board.replaceChildren();lanes=[];renderGeometry=g;
   board.dataset.density=g?.density||'labels';refreshInspect();
   if(!rows.length||!g){
    make('p','gravity-empty',!rows.length?'Nenhuma ação não concluída nos filtros atuais.':'Amplie a área visível para exibir as ações.',board);
    if(focusKey)back.focus();return;
   }
   const placements=place(g);let restore=null;
   board.style.setProperty('--gravity-dot',g.dot+'px');board.style.setProperty('--gravity-font',g.font+'px');board.style.setProperty('--gravity-track-shift',(g.labels?(2+1.1*g.font)/2:0)+'px');
   board.dataset.manyRings=String(g.rings.length>12);
   const core=make('div','gravity-core',undefined,board);core.setAttribute('aria-hidden','true');
   const laneById=new Map();
   for(const r of g.rings){
    const track=make('div','gravity-track',undefined,board);track.dataset.tier=String(r.tier);
    track.style.width=2*r.rx+'px';track.style.height=2*r.ry+'px';track.setAttribute('aria-hidden','true');
    const lane={id:r.id,tier:r.tier,hover:null,focus:null,markers:[]};
    if(!Number.isFinite(phases[r.id]))phases[r.id]=0;
    lanes.push(lane);laneById.set(r.id,lane);
   }
   for(const p of placements){
    const item=p.item,slot=make('div','gravity-slot',undefined,board),lane=laneById.get(p.laneId);
    slot.style.width=p.w+'px';slot.style.height=p.h+'px';lane.markers.push({slot,p});
    const marker=button('',slot,()=>{commitSpeed();onOpen(item);},'gravity-marker');
    marker.dataset.key=item.key;marker.dataset.tier=String(item.tier);marker.dataset.lane=p.laneId;
    // Suspend only the marker's orbit, preserving separation between points.
    marker.addEventListener('pointerenter',()=>{lane.hover=marker;refreshInspect();});
    marker.addEventListener('pointerleave',()=>{if(lane.hover===marker)lane.hover=null;refreshInspect();});
    marker.addEventListener('focus',()=>{lane.focus=marker;refreshInspect();});
    marker.addEventListener('blur',()=>{if(lane.focus===marker)lane.focus=null;refreshInspect();});
    const dot=make('i','orbit-status-dot',undefined,marker);dot.dataset.state=item.status;dot.setAttribute('aria-hidden','true');
    // Always retain the full title, even when extreme density requires a point-only view.
    const name=make('span','gravity-name',item.name,marker);name.hidden=!g.labels;
    marker.title=[item.name,item.page,statuses[item.status],zones[item.tier],item.detail,'Abrir ficha'].filter(Boolean).join(' · ');
    marker.setAttribute('aria-label',marker.title);
    if(focusKey===item.key)restore=marker;
   }
   for(const lane of lanes)moveLane(lane);
   if(focusKey)(restore||back).focus({preventScroll:true});
  }
  // Keep keyboard return available, without overriding another dialog.
  function escape(e){
   if(dead||!view.isConnected||e.key!=='Escape'||e.defaultPrevented||doc.querySelector('dialog[open], :popover-open'))return;
   e.preventDefault();commitSpeed();onBack();
  }
  doc.addEventListener('keydown',escape);
  const observer=new win.ResizeObserver(draw);observer.observe(board);
  win.addEventListener('resize',draw);
  draw();frame=win.requestAnimationFrame(tick);
  if(initial.focus!==false)back.focus({preventScroll:true});
  return {
   update(nextRows){rows=nextRows;draw();},
   snapshot(){return {paused,phases:{...phases},focus:false};},
   destroy(){if(dead)return;dead=true;if(frame!==null)win.cancelAnimationFrame(frame);observer.disconnect();win.removeEventListener('resize',draw);doc.removeEventListener('keydown',escape);view.remove();}
  };
 }
 return {tier,project,layout,place,point,advancePhase,normalizeSpeed,mount};
});
