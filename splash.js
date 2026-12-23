'use strict';
window.orbitarSplash=function(){
 if(navigator.onLine===false||document.documentElement.classList.contains('orbitar-phone')||document.documentElement.classList.contains('appearance-still')||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
 const d=document.createElement('dialog');d.className='orbitar-splash';d.setAttribute('aria-label','Abertura Orbitar');
 d.innerHTML='<div class="splash-stage"><div class="splash-wave"></div><div class="splash-heads"></div><div class="splash-brand"><svg viewBox="0 0 192 192" aria-hidden="true"><circle cx="96" cy="96" r="62" fill="none" stroke="currentColor" stroke-width="8"/><circle cx="96" cy="96" r="22" fill="currentColor"/><g class="splash-satellite"><circle cx="150" cy="65" r="12" fill="currentColor"/></g></svg><strong>Orbitar</strong></div></div><button type="button">Pular</button>';
 return new Promise(resolve=>{
  let timer,blink,unblink,finished=false;
  const finish=()=>{if(finished)return;finished=true;clearTimeout(timer);clearTimeout(blink);clearTimeout(unblink);window.removeEventListener('offline',finish);try{d.remove()}finally{resolve()}};
  timer=setTimeout(finish,4000);
  window.addEventListener('offline',finish,{once:true});
  try{
 const color=getComputedStyle(document.documentElement).getPropertyValue('--color-5').trim();const selected=window.orbitAIPrefs().petHead;const host=d.querySelector('.splash-heads');
 for(let i=0;i<7;i++){const c=document.createElement('canvas');c.width=c.height=512;c.className=i===6?'splash-final':'splash-piece';const angle=i*Math.PI/3;c.style.setProperty('--x',Math.cos(angle)*125+'px');c.style.setProperty('--y',Math.sin(angle)*100+'px');c.style.setProperty('--r',(i-3)*15+'deg');c.style.setProperty('--delay',i*55+'ms');host.append(c);OrbitHeads.draw(c.getContext('2d'),{head:i===6?selected:i,color,emotion:i===6?1:0});}
 d.querySelector('button').onclick=finish;d.oncancel=e=>{e.preventDefault();finish();};document.body.append(d);d.showModal();
 const c=host.lastChild;
 const paint=blink=>{try{OrbitHeads.draw(c.getContext('2d'),{head:selected,color,emotion:1,blink})}catch{finish()}};
 blink=setTimeout(()=>paint(true),2350);unblink=setTimeout(()=>paint(false),2480);
 }catch{finish()}
 });
};
