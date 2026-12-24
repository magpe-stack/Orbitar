/* Gravidade Zero: apresentação somente leitura das linhas filtradas de Orbitar. */
(function(root){
'use strict';
const modes=[['orbital','Orbital'],['float','Flutuação'],['constellation','Constelação'],['calm','Serenidade'],['static','Estático']];
const labels={running:'Executando',paused:'Pausado',resting:'Descansando',pending:'Pendente',done:'Concluído',late:'Atrasado',inactive:'Inativo'};
const rank={late:0,running:1,paused:2,resting:3,pending:4,done:5,inactive:6};
const hiddenStates=new Set(['done','inactive']);
const compareText=(a,b)=>String(a||'').localeCompare(String(b||''),'pt-BR');
function score(x){return (x.priority==='urgent'?0:x.priority==='highlight'?1:2)*10+(rank[x.status]??7);}
function sorted(items,mode){
 const priority=(a,b)=>score(a)-score(b)||compareText(a.date,b.date)||compareText(a.name,b.name)||compareText(a.key,b.key);
 return [...items].sort(mode==='constellation'?(a,b)=>compareText(a.tagName||'Sem etiqueta',b.tagName||'Sem etiqueta')||compareText(a.tagId,b.tagId)||priority(a,b):priority);
}
function visible(items,includeClosed=false){return items.filter(x=>includeClosed||!hiddenStates.has(x.status))}
function dimensions(width,height,mode){
 if(mode==='calm')return {cols:1,rows:1,size:1};
 const cols=width>=660?3:width>=400?2:1;
 const rows=height>=405?3:height>=265?2:1;
 return {cols,rows,size:cols*rows};
}
function hash(value){let n=2166136261;for(const c of String(value)){n=Math.imul(n^c.charCodeAt(0),16777619);}return n>>>0;}
function positions(cols,rows,mode,page=0){
 const cells=Array.from({length:cols*rows},(_,i)=>({col:i%cols+1,row:Math.floor(i/cols)+1,index:i}));
 const dist=c=>(c.col-(cols+1)/2)**2+(c.row-(rows+1)/2)**2;
 if(mode==='orbital'||mode==='static')cells.sort((a,b)=>dist(a)-dist(b)||a.index-b.index);
 else if(mode==='float')cells.sort((a,b)=>hash(page+'-'+a.index)-hash(page+'-'+b.index)||a.index-b.index);
 return cells;
}
function pageView(items,{includeClosed=false,mode='orbital',page=0,width=640,height=300}={}){
 const all=sorted(visible(items,includeClosed),mode),dim=dimensions(width,height,mode),pages=Math.max(1,Math.ceil(all.length/dim.size));
 const index=Math.min(Math.max(0,Math.floor(page)||0),pages-1),slice=all.slice(index*dim.size,(index+1)*dim.size),rows=mode==='calm'?1:Math.min(dim.rows,Math.max(1,Math.ceil(slice.length/dim.cols))),cells=positions(dim.cols,rows,mode,index);
 return {total:all.length,hidden:items.length-all.length,page:index,pages,cols:dim.cols,rows,cards:slice.map((item,i)=>({item,cell:cells[i]}))};
}
function mount(host,{el,btn,present,open,workspace}){
 let mode='orbital',paused=false,includeClosed=false,page=0,items=[],shown=false,signature='',observer=null;
 host.className='zero-panel';
 const controls=el('div',undefined,host);controls.className='zero-tools';
 const modeLabel=el('label','Visualização',controls),select=el('select',undefined,modeLabel);select.setAttribute('aria-label','Visualização Gravidade Zero');
 for(const [v,t] of modes)el('option',t,select).value=v;select.value=mode;
 const pause=btn('Pausar',controls,()=>{paused=!paused;applyMotion()});
 const filter=el('label',undefined,controls),check=el('input',undefined,filter);check.type='checkbox';filter.append(' Concluídas e inativas');
 const count=el('p','',host);count.className='zero-count';count.setAttribute('role','status');
 const board=el('div',undefined,host);board.className='zero-board';board.setAttribute('role','group');board.setAttribute('aria-label','Cartões de Gravidade Zero');
 const navigation=el('div',undefined,host);navigation.className='zero-nav';
 const prev=btn('Anterior',navigation,()=>{page--;draw(true)}),pager=el('span','',navigation),next=btn('Próximo',navigation,()=>{page++;draw(true)});pager.setAttribute('aria-live','polite');
 select.onchange=()=>{mode=select.value;page=0;signature='';draw(true)};
 check.onchange=()=>{includeClosed=check.checked;page=0;signature='';draw(true)};
 function applyMotion(){
  const off=paused||mode==='static'||mode==='calm';
  board.dataset.paused=String(off);pause.disabled=mode==='static'||mode==='calm';pause.textContent=paused?'Retomar':'Pausar';pause.setAttribute('aria-pressed',String(paused));
 }
 function measure(){
  const width=Math.max(0,host.clientWidth||board.clientWidth||640),bottom=workspace?.getBoundingClientRect?.().bottom||root.innerHeight||800,top=board.getBoundingClientRect?.().top||0;
  return {width,height:Math.max(120,Math.min(440,bottom-top-62))};
 }
 function draw(force=false){
  if(!shown||!host.isConnected)return;
  const {width,height}=measure(),view=pageView(items,{mode,page,width,height,includeClosed});
  // Keep placement stable between status refreshes if the visible projection did not change.
  const key=JSON.stringify([mode,includeClosed,view,paused]);
  if(!force&&key===signature)return;signature=key;page=view.page;
  const focused=board.contains(root.document.activeElement)?root.document.activeElement?.dataset?.zeroKey:null;
  count.textContent=view.total+' ação(ões) visíveis'+(view.hidden?' · '+view.hidden+' concluída(s) ou inativa(s) ocultas':'');
  board.replaceChildren();board.dataset.mode=mode;
  board.style.setProperty('--zero-cols',String(view.cols));
  // Radial slots can occupy the outer row even with only a few cards.
  const usedRows=Math.max(view.rows,...view.cards.map(x=>x.cell.row),1);
  board.style.setProperty('--zero-rows',String(usedRows));
  applyMotion();
  if(!view.cards.length){const empty=el('p','Nenhuma ação para estes filtros.',board);empty.className='zero-empty'}
  for(const {item,cell} of view.cards){
   const slot=el('div',undefined,board);slot.className='zero-slot';slot.style.gridColumn=String(cell.col);slot.style.gridRow=String(cell.row);
   const card=btn('',slot,()=>open(item.row));card.className='zero-card';card.dataset.zeroKey=item.key;card.disabled=item.canOpen===false;
   card.style.setProperty('--zero-tag',/^#[\da-f]{6}$/i.test(item.tagColor||'')?item.tagColor:'var(--color-4)');
   card.style.setProperty('--zero-delay',(-hash(item.key)%24000/1000)+'s');card.style.setProperty('--zero-duration',(19+hash(item.key)%13)+'s');
   const top=el('div',undefined,card);top.className='zero-card-top';
   el('small',item.page,top);const dot=el('i',undefined,top);dot.className='orbit-status-dot';dot.dataset.state=item.status;dot.setAttribute('aria-hidden','true');
   el('strong',item.name,card).className='zero-name';
   const meta=el('span',labels[item.status]||'Inativo',card);meta.className='zero-status';
   if(mode==='constellation'||item.tagName)el('small',item.tagName||'Sem etiqueta',card).className='zero-tag';
   if(mode==='calm')el('span',item.detail||'',card).className='zero-detail';
   card.title=item.page+' · '+item.name+' · '+(labels[item.status]||'Inativo')+(item.tagName?' · '+item.tagName:'');
   card.setAttribute('aria-label','Abrir ficha: '+card.title);
   if(focused===item.key)card.focus({preventScroll:true});
  }
  pager.textContent=(view.page+1)+' / '+view.pages;prev.disabled=view.page===0;next.disabled=view.page>=view.pages-1;
 }
 function update(rows){items=rows.map(present);draw();}
 function show(){shown=true;signature='';draw(true);if(!observer&&typeof root.ResizeObserver==='function'){observer=new root.ResizeObserver(()=>{if(!host.isConnected){observer?.disconnect();observer=null;return}draw()});observer.observe(host);if(workspace)observer.observe(workspace);}}
 function hide(){shown=false;observer?.disconnect();observer=null;board.replaceChildren();signature='';}
 applyMotion();
 return {update,show,hide};
}
const api={modes,labels,score,sorted,visible,dimensions,positions,pageView,mount};
if(typeof module!=='undefined')module.exports=api;else root.OrbitarGravidadeZero=api;
})(typeof globalThis!=='undefined'?globalThis:this);
