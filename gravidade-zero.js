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
 // Centros em células não sobrepostas. A margem contém o movimento inteiro
 // de cada cartão, inclusive quando vizinhos oscilam em sentidos opostos.
 function geometry(width,height,scale=1){
  width=Math.max(0,Math.floor(width));height=Math.max(0,Math.floor(height));
  const gap=26,drift=7;
  scale=Math.max(.85,Math.min(1.65,Number(scale)||1));
  const cols=Math.min(6,Math.max(1,Math.floor(width/(180*scale+gap)))),rows=Math.min(5,Math.max(1,Math.floor(height/(82*scale+gap))));
  const dx=width/cols,dy=height/rows;
  const cardW=Math.min(230*scale,dx-gap),cardH=Math.min(88*scale,dy-gap);
  if(cardW<86*scale||cardH<70*scale)return {cells:[],capacity:0,cardW:0,cardH:0,drift};
  const cells=[];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const x=(c+.5)*dx,y=(r+.5)*dy,ux=(x-width/2)/(width/2),uy=(y-height/2)/(height/2);
   cells.push({x,y,radius:Math.hypot(ux,uy),angle:Math.atan2(uy,ux)});
  }
  cells.sort((a,b)=>a.radius-b.radius||a.angle-b.angle);
  return {cells,capacity:cells.length,cardW,cardH,drift};
 }
 function place(items,g){
  if(!g.capacity)return [];
  const groups=[0,1,2].map(t=>items.filter(i=>i.tier===t));
  const n=g.capacity,u=groups[0].length,m=groups[1].length,o=groups[2].length;
  if(u+m+o>n)throw new RangeError('Número de ações maior que a capacidade da órbita.');
  const middleLimit=n-o-m;
  let mid=u,best=Infinity;
  // Use the available ring closest to the middle while keeping the outer
  // and central bands strictly ordered by distance.
  if(m)for(let j=u;j<=middleLimit;j++){
   const distance=Math.abs(g.cells.slice(j,j+m).reduce((s,c)=>s+c.radius,0)/m-.58);
   if(distance<best){best=distance;mid=j;}
  }
  const bands=[g.cells.slice(0,u),g.cells.slice(mid,mid+m),g.cells.slice(n-o)];
  return groups.flatMap((group,t)=>group.map((item,i)=>({...bands[t][i],item,w:g.cardW,h:g.cardH,drift:g.drift})));
 }
 function mount(workspace,{items=[],onBack,onOpen,initial={}}={}){
  const doc=workspace.ownerDocument,win=doc.defaultView;
  const make=(tag,cls,content,parent)=>{
   const e=doc.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;
   if(parent)parent.append(e);return e;
  };
  const button=(name,parent,action,cls)=>{
   const b=make('button',cls,name,parent);b.type='button';b.addEventListener('click',action);return b;
  };
  let page=Math.max(0,initial.page||0),paused=!!initial.paused,dead=false,signature='',rows=items;
  const view=make('section','gravity-immersive',undefined,workspace);view.setAttribute('aria-label','Gravidade Zero');
  const bar=make('div','gravity-toolbar',undefined,view);
  const back=button('← Voltar',bar,()=>onBack(),'gravity-back');back.title='Voltar à lista de Orbitar (Esc)';
  const title=make('div','gravity-title',undefined,bar);make('h2','', 'Gravidade Zero',title);
  const total=make('span','gravity-total','',title);total.setAttribute('role','status');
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
   const pages=Math.max(1,Math.ceil(rows.length/Math.max(1,g.capacity)));page=Math.max(0,Math.min(page,pages-1));
   const sig=JSON.stringify([board.clientWidth,board.clientHeight,scale,page,rows.map(x=>[x.key,x.name,x.page,x.status,x.tier,x.detail])]);
   if(sig===signature)return;signature=sig;
   const focusKey=board.contains(doc.activeElement)?doc.activeElement.dataset.key:null;
   total.textContent=rows.length+' '+(rows.length===1?'ação na órbita':'ações na órbita');
   prev.disabled=page===0||!g.capacity;next.disabled=page+1>=pages||!g.capacity;
   count.textContent=g.capacity?'Página '+(page+1)+' de '+pages:'';
   controls.dataset.single=String(pages===1||!g.capacity);
   board.replaceChildren();
   if(!rows.length||!g.capacity){
    make('p','gravity-empty',!rows.length?'Nenhuma ação não concluída nos filtros atuais.':'Amplie a janela para visualizar as ações.',board);
    if(focusKey)back.focus();return;
   }
   const placements=place(rows.slice(page*g.capacity,(page+1)*g.capacity),g);let restore=null;
   for(const [i,p] of placements.entries()){
    const item=p.item,slot=make('div','gravity-slot',undefined,board);
    slot.style.left=(p.x-p.w/2)+'px';slot.style.top=(p.y-p.h/2)+'px';slot.style.width=p.w+'px';slot.style.height=p.h+'px';
    slot.style.setProperty('--gx',((i%2?1:-1)*p.drift)+'px');slot.style.setProperty('--gy',((i%3?1:-1)*p.drift)+'px');
    slot.style.setProperty('--gd',(16+(i*7)%15)+'s');slot.style.setProperty('--gp',(-i*3)+'s');
    const card=button('',slot,()=>onOpen(item),'gravity-card');
    card.dataset.key=item.key;card.dataset.tier=String(item.tier);
    const top=make('span','gravity-card-top',undefined,card);
    const dot=make('i','orbit-status-dot',undefined,top);dot.dataset.state=item.status;dot.setAttribute('aria-hidden','true');
    make('span','gravity-type',item.page,top);
    make('strong','gravity-name',item.name,card);
    make('span','gravity-state',statuses[item.status]||'Inativo',card);
    card.title=[item.name,item.page,statuses[item.status],zones[item.tier],item.detail,'Abrir ficha'].filter(Boolean).join(' · ');
    card.setAttribute('aria-label',card.title);
    if(focusKey===item.key)restore=card;
   }
   if(focusKey)(restore||back).focus({preventScroll:true});
  }
  // Keep keyboard return available, without overriding another dialog.
  function escape(e){
   if(dead||!view.isConnected||e.key!=='Escape'||e.defaultPrevented||doc.querySelector('dialog[open], :popover-open'))return;
   e.preventDefault();onBack();
  }
  doc.addEventListener('keydown',escape);
  const observer=new win.ResizeObserver(draw);observer.observe(board);
  win.addEventListener('resize',draw);
  draw();
  if(initial.focus!==false)back.focus({preventScroll:true});
  return {
   update(nextRows){rows=nextRows;draw();},
   snapshot(){return {page,paused,focus:false};},
   destroy(){if(dead)return;dead=true;observer.disconnect();win.removeEventListener('resize',draw);doc.removeEventListener('keydown',escape);view.remove();}
  };
 }
 return {tier,project,geometry,place,mount};
});
