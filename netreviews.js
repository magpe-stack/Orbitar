/* Adaptado de NetReviews, Magpe, MIT. */
(()=>{
const LAT_BEST=80,LAT_WORST=2000,JIT_WORST=300;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),round1=x=>Math.round(x*10)/10;
const DEFAULT_ENDPOINTS = [
  { name: 'Cloudflare',        url: 'https://www.cloudflare.com/cdn-cgi/trace' },
  { name: 'Cloudflare 1.1.1.1', url: 'https://1.1.1.1/cdn-cgi/trace' },
  { name: 'Google',            url: 'https://www.google.com/generate_204' },
  { name: 'Google Static',     url: 'https://www.gstatic.com/generate_204' },
  { name: 'Wikipedia',         url: 'https://www.wikipedia.org/static/favicon/wikipedia.ico' },
  { name: 'GitHub',            url: 'https://github.com/favicon.ico' },
  { name: 'AWS (Amazon)',      url: 'https://aws.amazon.com/favicon.ico' },
  { name: 'jsDelivr CDN',      url: 'https://cdn.jsdelivr.net/npm/jquery@3.7.1/package.json' },
  { name: 'Microsoft',         url: 'https://www.microsoft.com/favicon.ico' },
  { name: 'Apple',             url: 'https://www.apple.com/favicon.ico' },
  { name: 'Fastly',            url: 'https://www.fastly.com/favicon.ico' },
  { name: 'Mozilla',           url: 'https://www.mozilla.org/favicon.ico' },
];

function computeScore(win) {
  if (!win || !win.length) return null;
  let wSum = 0, okW = 0, latSum = 0, jitSum = 0, jitW = 0;
  win.forEach((r, i) => {
    const w = Math.pow(1.15, i);
    wSum += w;
    if (r.st === 'ok' && r.ms != null) {
      okW += w; latSum += r.ms * w;
      if (r.d != null) { jitSum += r.d * w; jitW += w; }
    }
  });
  const success = okW / wSum;
  if (!okW) return { score: 0, success: 0, latency: null, jitter: null, n: win.length };
  const latency = latSum / okW;
  const jitter = jitW ? jitSum / jitW : null;
  const latS = clamp(1 - Math.log(Math.max(latency, LAT_BEST) / LAT_BEST) / Math.log(LAT_WORST / LAT_BEST), 0, 1);
  const jitS = jitter == null ? 1 : clamp(1 - jitter / JIT_WORST, 0, 1);
  const score = round1(clamp(10 * success * success * (0.7 * latS + 0.3 * jitS), 0, 10));
  return { score, success, latency, jitter, n: win.length };
}

function levelOf(score, success) {
  if (score == null) return ['none', 'Aguardando medições'];
  if (success === 0) return ['off', 'Sem conexão'];
  if (score < 4) return ['bad', 'Ruim'];
  if (score < 6.5) return ['reg', 'Regular'];
  if (score < 8.5) return ['good', 'Boa'];
  return ['exc', 'Excelente'];
}

async function measure(ep){if(!navigator.onLine)return {st:'offline',ms:null};const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),3000),start=performance.now();try{await fetch(ep.url+(ep.url.includes('?')?'&':'?')+'_nr='+Date.now(),{mode:'no-cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});return {st:'ok',ms:Math.round(performance.now()-start)}}catch(e){return {st:e.name==='AbortError'?'timeout':'erro',ms:null}}finally{clearTimeout(timer)}}
function mount(root,read,write){
 const make=(tag,text,parent=root)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;parent.append(e);return e};
 const card=()=>{const e=make('section');e.className='nr-card';return e};
 const overview=make('section');overview.className='nr-card nr-overview';const scoreCard=make('div',null,overview);scoreCard.className='nr-score-panel';const value=make('div','—',scoreCard);value.className='nr-score';const label=make('div','Aguardando medições',scoreCard);label.className='nr-label';const bar=make('progress',null,scoreCard);bar.max=10;bar.value=0;const stats=make('div');stats.className='nr-stats';const metrics=['Latência','Perda','Jitter','Média hoje'].map(n=>{const x=make('div',null,stats);make('small',n,x);return make('strong','—',x)});
 const now=card();make('h3','Agora',now);const boxes=make('div',null,now);boxes.className='nr-stats';const fields=['Testando agora','Próxima medição','Este servidor volta em'].map(n=>{const x=make('div',null,boxes);make('small',n,x);return make('strong','—',x)});const progress=make('progress',null,now);progress.max=5;const queue=make('div',null,now);queue.className='nr-queue';const rows=DEFAULT_ENDPOINTS.map(e=>make('div',e.name,queue));
 const graph=make('div',null,overview);graph.className='nr-graph';make('h3','Latência e nota',graph);make('small','Últimas 60 medições · barras: ms · linha: nota (0–10) · vermelho: falha',graph);const cv=make('canvas',null,graph);cv.setAttribute('role','img');cv.setAttribute('aria-label','Gráfico de latência e nota das últimas 60 medições');const hint=make('p','Medições HTTP aproximadas, não ping ICMP. Os servidores externos recebem requisições durante o monitoramento.',root);hint.className='muted';
 let running=false,busy=false,index=0,next=0,generation=0;const fmt=n=>n==null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:1});
 function draw(data){const w=cv.clientWidth,h=cv.clientHeight;if(w<80||!h)return;const dpr=devicePixelRatio||1;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const c=cv.getContext('2d');c.scale(dpr,dpr);const css=getComputedStyle(root),col=n=>css.getPropertyValue(n).trim();const a=data.slice(-60),max=Math.max(200,...a.map(r=>r.ms||0)),left=42,right=w-30,top=12,bottom=h-25,slot=(right-left)/60; c.font='11px system-ui';c.fillStyle=col('--ink');c.strokeStyle=col('--line');for(let i=0;i<=4;i++){const y=top+(bottom-top)*i/4;c.beginPath();c.moveTo(left,y);c.lineTo(right,y);c.stroke();c.fillText(Math.round(max*(1-i/4)),2,y+4);c.fillText(fmt(10*(1-i/4)),right+4,y+4)}a.forEach((r,i)=>{const x=left+(60-a.length+i)*slot;const bh=r.ms==null?5:Math.max(2,(bottom-top)*r.ms/max);c.fillStyle=r.ms==null?'#c43b3b':col('--color-3');c.fillRect(x,bottom-bh,Math.max(1,slot*.75),bh)});c.strokeStyle=col('--accent');c.lineWidth=2;c.beginPath();a.forEach((r,i)=>{const x=left+(60-a.length+i+.4)*slot,y=bottom-(bottom-top)*r.sc/10;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke();if(a.length){c.fillStyle=col('--ink');c.fillText(new Date(a[0].ts).toLocaleTimeString('pt-BR'),left,h-5);c.textAlign='right';c.fillText(new Date(a.at(-1).ts).toLocaleTimeString('pt-BR'),right,h-5)}}
 function render(){const data=read()?.records||[],s=computeScore(data.slice(-12)),today=new Date().toDateString(),daily=data.filter(r=>new Date(r.ts).toDateString()===today);value.textContent=fmt(s?.score);label.textContent=levelOf(s?.score,s?.success)[1];bar.value=s?.score||0;metrics[0].textContent=s?.latency==null?'—':fmt(s.latency)+' ms';metrics[1].textContent=s?fmt((1-s.success)*100)+'%':'—';metrics[2].textContent=s?.jitter==null?'—':fmt(s.jitter)+' ms';metrics[3].textContent=fmt(daily.length?daily.reduce((a,r)=>a+r.sc,0)/daily.length:null);rows.forEach((row,i)=>{const r=data.findLast(r=>r.server===i);row.textContent=DEFAULT_ENDPOINTS[i].name+' · '+(r?r.ms==null?'Falha':r.ms+' ms':'—')+(running?' · em '+Math.max(0,Math.ceil((next-Date.now())/1000)+((i-index+12)%12)*5)+' s':'');row.classList.toggle('nr-active',running&&i===index)});draw(data)}
 function stop(){running=false;generation++;fields.forEach(x=>x.textContent='—');progress.value=0;render()}
 async function tick(){if(!running||busy||Date.now()<next)return;busy=true;const g=generation,i=index;if(i===0)root.dispatchEvent(new CustomEvent('nr-cycle-start',{bubbles:true}));fields[0].textContent=DEFAULT_ENDPOINTS[i].name;next=Date.now()+5000;try{const res=await measure(DEFAULT_ENDPOINTS[i]);if(!running||g!==generation)return;const data=read()?.records||[],prev=data.findLast(r=>r.server===i&&r.ms!=null);const r={ts:Date.now(),server:i,st:res.st,ms:res.ms,d:res.ms!=null&&prev?Math.abs(res.ms-prev.ms):null,sc:0};r.sc=computeScore([...data.slice(-11),r]).score;if(!write({records:[...data,r].slice(-2000)})){stop();hint.textContent='Gravação bloqueada. Monitoramento interrompido.';return}index=(i+1)%DEFAULT_ENDPOINTS.length;root.dispatchEvent(new CustomEvent('nr-measurement',{bubbles:true,detail:{score:r.sc,completed:i+1,total:DEFAULT_ENDPOINTS.length}}));render()}finally{busy=false}}
 function start(){if(running||root.closest('[hidden]'))return;running=true;generation++;next=Date.now();tick()}
 root.parentElement.addEventListener('floating-restore',start);
 const timer=setInterval(()=>{if(!root.isConnected){clearInterval(timer);observer.disconnect();resize.disconnect();return}if(root.closest('[hidden]')){if(running)stop();return}if(running){const sec=Math.max(0,Math.ceil((next-Date.now())/1000));fields[1].textContent=sec+' s · '+DEFAULT_ENDPOINTS[index].name;fields[2].textContent=(sec+55)+' s';progress.value=5-sec;tick()}render()},1000);const observer=new MutationObserver(()=>{if(root.closest('[hidden]')&&running)stop();else render()});observer.observe(root.parentElement,{attributes:true,attributeFilter:['hidden']});observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','style']});const resize=new ResizeObserver(render);resize.observe(cv);root.addEventListener('nr-reload',()=>{stop();start()});render();start();return {stop};
}
const api={mount,computeScore,levelOf,DEFAULT_ENDPOINTS};if(typeof module!=='undefined')module.exports=api;else window.OrbitarNetReviews=api;
})();
