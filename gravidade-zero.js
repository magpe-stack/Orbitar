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
 // Normalize both axes by padded card dimensions. A center separation
 // of sqrt(2) in this space guarantees non-intersecting horizontal cards,
 // even when two independent orbital phases pass each other.
 const TAU=2*Math.PI,SEPARATION=Math.SQRT2+.015,MIN_RADIUS=.12;
 const PERIODS=[18000,28000,40000]; // One revolution at 100%, in ms.
 function normalizeSpeed(value){return Number.isFinite(Number(value))?Math.max(0,Math.min(100,Math.round(Number(value)))):25;}
 function geometry(width,height,scale=1){
  width=Math.max(0,Math.floor(width));height=Math.max(0,Math.floor(height));
  scale=Math.max(.85,Math.min(1.65,Number(scale)||1));
  const gap=8,edge=8,cardW=Math.round(168*scale),cardH=Math.round(60*scale);
  const ax=(width-cardW)/2-edge,ay=(height-cardH)/2-edge;
  const maxR=Math.min(ax/(cardW+gap),ay/(cardH+gap));
  if(maxR<MIN_RADIUS)return {width,height,cardW,cardH,capacity:0,maxR:0,maxRings:0};
  // Use both available axes; all concentric paths share the same aspect ratio.
  const sx=ax/maxR,sy=ay/maxR;
  const maxRings=Math.min(3,1+Math.floor((maxR-MIN_RADIUS)/SEPARATION));
  return {width,height,cardW,cardH,capacity:ringCapacity(maxR),maxR,maxRings,sx,sy};
 }
 function ringCapacity(radius){
  if(radius<SEPARATION/2)return 1;
  return Math.max(1,Math.min(24,Math.floor(Math.PI/Math.asin(SEPARATION/(2*radius)))));
 }
 function ringsFor(tiers,g){
  if(!g.capacity||!tiers.length)return [];
  const selected=tiers.slice(0,g.maxRings),n=selected.length;
  let previous=MIN_RADIUS-SEPARATION;
  return selected.map((tier,i)=>{
   const min=previous+SEPARATION,max=g.maxR-(n-1-i)*SEPARATION;
   // Keep the semantic bands near their intended radii, but reserve sufficient
   // space for the full trajectories of every other ring on this page.
   const radius=Math.max(min,Math.min(max,g.maxR*[.32,.66,1][tier]));
   previous=radius;
   return {tier,radius,rx:radius*g.sx,ry:radius*g.sy,capacity:ringCapacity(radius)};
  });
 }
 function paginate(items,g){
  if(!g.capacity||!items.length)return [];
  const queues=[0,1,2].map(t=>items.filter(i=>i.tier===t)),offsets=[0,0,0],pages=[];
  while(offsets.some((offset,t)=>offset<queues[t].length)){
   const tiers=[0,1,2].filter(t=>offsets[t]<queues[t].length);
   const rings=ringsFor(tiers,g);
   if(!rings.length)break;
   pages.push(rings.map(r=>{
    const items=queues[r.tier].slice(offsets[r.tier],offsets[r.tier]+r.capacity);
    offsets[r.tier]+=items.length;
    return {...r,items};
   }));
  }
  return pages;
 }
 function place(rings,g){
  return rings.flatMap(r=>r.items.map((item,i)=>({
   item,tier:r.tier,radius:r.radius,rx:r.rx,ry:r.ry,w:g.cardW,h:g.cardH,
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
 function mount(workspace,{items=[],onBack,onOpen,initial={},speed:initialSpeed=25,onSpeedChange=()=>true}={}){
  const doc=workspace.ownerDocument,win=doc.defaultView;
  const make=(tag,cls,content,parent)=>{
   const e=doc.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;
   if(parent)parent.append(e);return e;
  };
  const button=(name,parent,action,cls)=>{
   const b=make('button',cls,name,parent);b.type='button';b.addEventListener('click',action);return b;
  };
  let page=Math.max(0,initial.page||0),paused=!!initial.paused,dead=false,signature='',rows=items;
  let speed=normalizeSpeed(initialSpeed),savedSpeed=speed;
  const phases=[0,1,2].map(t=>Number.isFinite(initial.phases?.[t])?initial.phases[t]%TAU:0);
  let lanes=[],renderGeometry=null,frame=null,lastTime=null;
  const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
  function reducedMotion(){const classes=doc.documentElement.classList;return !!(reduced?.matches||classes?.contains('a11y-motion')||classes?.contains('appearance-still'));}
  function moveLane(lane){
   for(const {slot,p} of lane.cards){
    const q=point(p,renderGeometry,phases[lane.tier]);
    slot.style.transform='translate3d('+(q.x-p.w/2)+'px,'+(q.y-p.h/2)+'px,0)';
   }
  }
  function tick(time){
   if(dead||!view.isConnected){frame=null;return;}
   const dt=lastTime===null?0:Math.min(80,Math.max(0,time-lastTime));lastTime=time;
   if(!paused&&speed>0&&!doc.hidden&&!reducedMotion())for(const lane of lanes){
    if(lane.hover||lane.focus)continue;
    phases[lane.tier]=advancePhase(phases[lane.tier],dt,speed,lane.tier);moveLane(lane);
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
  slider.title='0% imóvel · 25% lenta · 100% máxima';
  const speedValue=make('output','gravity-speed-value','',speedControl);
  slider.addEventListener('input',()=>{speed=normalizeSpeed(slider.value);syncSpeed();});
  slider.addEventListener('change',()=>{speed=normalizeSpeed(slider.value);syncSpeed();commitSpeed();});
  syncSpeed();
  const pause=button('',bar,()=>{paused=!paused;syncPause();},'gravity-pause');
  function syncPause(){view.dataset.paused=String(paused);pause.textContent=paused?'Animar':'Pausar';pause.setAttribute('aria-pressed',String(paused));pause.title=paused?'Retomar movimento dos cartões':'Pausar movimento dos cartões';}
  syncPause();
  const legend=make('div','gravity-legend',undefined,view);
  zones.forEach((z,i)=>{const s=make('span','',z,legend);s.dataset.tier=String(i);});
  const board=make('div','gravity-board',undefined,view);board.setAttribute('aria-label','Ações em órbita');
  const controls=make('div','gravity-pagination',undefined,view);
  const prev=button('← Anterior',controls,()=>{page--;draw();});
  const count=make('span','', '',controls);count.setAttribute('aria-live','polite');
  const next=button('Próximo →',controls,()=>{page++;draw();});
  function draw(){
   if(dead||!view.isConnected)return;
   const scale=parseFloat(win.getComputedStyle(doc.documentElement).fontSize)/15;
   const g=geometry(board.clientWidth,board.clientHeight,scale);
   const pagesList=paginate(rows,g),pages=Math.max(1,pagesList.length);page=Math.max(0,Math.min(page,pages-1));
   const sig=JSON.stringify([board.clientWidth,board.clientHeight,scale,page,rows.map(x=>[x.key,x.name,x.page,x.status,x.tier,x.detail])]);
   if(sig===signature)return;signature=sig;
   const focusKey=board.contains(doc.activeElement)?doc.activeElement.dataset.key:null;
   total.textContent=rows.length+' '+(rows.length===1?'ação na órbita':'ações na órbita');
   prev.disabled=page===0||!g.capacity;next.disabled=page+1>=pages||!g.capacity;
   count.textContent=g.capacity?'Página '+(page+1)+' de '+pages:'';
   controls.dataset.single=String(pages===1||!g.capacity);
   board.replaceChildren();lanes=[];renderGeometry=g;
   if(!rows.length||!g.capacity){
    make('p','gravity-empty',!rows.length?'Nenhuma ação não concluída nos filtros atuais.':'Amplie a janela para visualizar as ações.',board);
    if(focusKey)back.focus();return;
   }
   const rings=pagesList[page],placements=place(rings,g);let restore=null;
   const core=make('div','gravity-core',undefined,board);core.setAttribute('aria-hidden','true');
   for(const r of rings){
    const track=make('div','gravity-track',undefined,board);track.dataset.tier=String(r.tier);
    track.style.width=2*r.rx+'px';track.style.height=2*r.ry+'px';track.setAttribute('aria-hidden','true');
    lanes.push({tier:r.tier,hover:null,focus:null,cards:[]});
   }
   for(const p of placements){
    const item=p.item,slot=make('div','gravity-slot',undefined,board),lane=lanes.find(l=>l.tier===p.tier);
    slot.style.width=p.w+'px';slot.style.height=p.h+'px';lane.cards.push({slot,p});
    const card=button('',slot,()=>{commitSpeed();onOpen(item);},'gravity-card');
    card.dataset.key=item.key;card.dataset.tier=String(item.tier);
    // Pause the entire ring, not just one card, so neighbors remain separated.
    card.addEventListener('pointerenter',()=>{lane.hover=card;});
    card.addEventListener('pointerleave',()=>{if(lane.hover===card)lane.hover=null;});
    card.addEventListener('focus',()=>{lane.focus=card;});
    card.addEventListener('blur',()=>{if(lane.focus===card)lane.focus=null;});
    const top=make('span','gravity-card-top',undefined,card);
    const dot=make('i','orbit-status-dot',undefined,top);dot.dataset.state=item.status;dot.setAttribute('aria-hidden','true');
    make('span','gravity-type',item.page,top);
    make('span','gravity-state',statuses[item.status]||'Inativo',top);
    make('strong','gravity-name',item.name,card);
    card.title=[item.name,item.page,statuses[item.status],zones[item.tier],item.detail,'Abrir ficha'].filter(Boolean).join(' · ');
    card.setAttribute('aria-label',card.title);
    if(focusKey===item.key)restore=card;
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
   snapshot(){return {page,paused,phases:phases.slice(),focus:false};},
   destroy(){if(dead)return;dead=true;if(frame!==null)win.cancelAnimationFrame(frame);observer.disconnect();win.removeEventListener('resize',draw);doc.removeEventListener('keydown',escape);view.remove();}
  };
 }
 return {tier,project,geometry,ringsFor,paginate,place,point,advancePhase,normalizeSpeed,mount};
});
