'use strict';
// Motor independente, sem avaliação de expressões ou dependências externas.
const OrbitarCalculator=(()=>{
 const initial=()=>({display:'0',left:null,op:null,fresh:true,expression:'',last:null});
 const format=n=>Number.isFinite(n)?String(Number(n.toPrecision(14))):'Erro';
 const binary=(a,b,op)=>op==='+'?a+b:op==='−'?a-b:op==='×'?a*b:a/b;
 function step(previous,key){
  let s={...previous};const n=Number(s.display);
  if(key==='C')return initial();
  if(key==='CE')return {...s,display:'0',fresh:true,last:null};
  if(/^[0-9,]$/.test(key)){
   if(s.fresh||s.display==='Erro'){if(s.display==='Erro')s=initial();s.display=key===','?'0.':key;s.fresh=false;if(!s.op){s.expression='';s.last=null}}
   else if(key===','){if(!s.display.includes('.')&&!s.display.includes('e'))s.display+='.'}
   else if(s.display.length<16)s.display=s.display==='0'?key:s.display+key;
   return s;
  }
  if(s.display==='Erro')return s;
  if(key==='⌫'){if(!s.fresh){s.display=s.display.slice(0,-1);if(!s.display||s.display==='-')s.display='0'}return s}
  if(['+','−','×','÷'].includes(key)){
   const value=s.op&&!s.fresh?binary(s.left,n,s.op):n;s.display=format(value);if(s.display==='Erro')return {...initial(),display:'Erro'};
   return {...s,left:Number(s.display),op:key,fresh:true,expression:s.display+' '+key,last:null};
  }
  if(key==='='){
   const op=s.op||s.last?.op;if(!op)return s;const a=s.op?s.left:n,b=s.op?n:s.last.b;
   return {...initial(),display:format(binary(a,b,op)),expression:`${a} ${op} ${b} =`,last:{op,b}};
  }
  const value=key==='±'?-n:key==='√x'?Math.sqrt(n):key==='x²'?n*n:key==='1/x'?1/n:key==='%'?(['+','−'].includes(s.op)?s.left*n/100:n/100):n;
  return {...s,display:format(value),fresh:key==='±'?s.fresh:false,last:null};
 }
 const session=()=>({value:initial(),memory:null,history:[]});
 function command(previous,key){
  const s={...previous};const n=Number(s.value.display);
  if(key==='MC'){s.memory=null;return s}
  if(key==='MR'){if(s.memory!==null)s.value={...s.value,display:format(s.memory),fresh:false,last:null};return s}
  if(['MS','M+','M−'].includes(key)){
   if(Number.isFinite(n)){const m=key==='MS'?n:(s.memory??0)+(key==='M+'?n:-n);if(Number.isFinite(m))s.memory=m}return s;
  }
  s.value=step(s.value,key);
  if(key==='='&&(previous.value.op||previous.value.last)&&previous.value.display!=='Erro'&&s.value.display!=='Erro')s.history=[{expression:s.value.expression,display:s.value.display},...s.history].slice(0,50);
  return s;
 }
 function paste(previous,text){const raw=text.trim();if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(raw))return previous;const n=Number(raw.replace(',','.'));if(!Number.isFinite(n))return previous;return {...previous,value:{...previous.value,display:format(n),fresh:false,last:null}}}
 function recall(previous,index){const item=previous.history[index];return item?{...previous,value:{...initial(),display:item.display,expression:item.expression}}:previous}
 function keyboard(key){return /^[0-9]$/.test(key)?key:({'Enter':'=','=':'=','+':'+','-':'−','*':'×','/':'÷','%':'%',',':',','.':',','Backspace':'⌫','Delete':'CE','F9':'±'})[key]||null}
 function restore(raw){
  const base=session();let geometry=null;
  if(raw&&typeof raw==='object'){
   const v=raw.value, ops=['+','−','×','÷'];
   const numeric=x=>typeof x==='string'&&x.length<=32&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x)&&Number.isFinite(Number(x));
   if(v&&(numeric(v.display)||v.display==='Erro')&&typeof v.fresh==='boolean'&&typeof v.expression==='string'&&v.expression.length<=120&&(v.op===null?v.left===null:ops.includes(v.op)&&Number.isFinite(v.left))&&(v.last===null||(v.last&&ops.includes(v.last.op)&&Number.isFinite(v.last.b))))base.value={display:v.display,left:v.left,op:v.op,fresh:v.fresh,expression:v.expression,last:v.last===null?null:{op:v.last.op,b:v.last.b}};
   if(Number.isFinite(raw.memory))base.memory=raw.memory;
   if(Array.isArray(raw.history))base.history=raw.history.filter(x=>x&&typeof x.expression==='string'&&x.expression.length<=120&&typeof x.display==='string'&&x.display.length<=32&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x.display)&&Number.isFinite(Number(x.display))).slice(0,50).map(x=>({expression:x.expression,display:x.display}));
   const g=raw.geometry;if(g&&['left','top','width','height'].every(k=>Number.isFinite(g[k]))&&g.width>0&&g.height>0)geometry={left:g.left,top:g.top,width:g.width,height:g.height};
  }return {session:base,geometry};
 }
 function bounds(g,w,h,top){const width=Math.min(Math.max(280,g.width),Math.max(1,w-16)),height=Math.min(Math.max(460,g.height),Math.max(1,h-top-8));return {width,height,left:Math.max(0,Math.min(w-width,g.left)),top:Math.max(top,Math.min(h-height,g.top))};}
 function historyPage(history,index){const total=Math.max(1,Math.ceil(history.length/5));index=Math.max(0,Math.min(total-1,index));return {index,total,items:history.slice(index*5,index*5+5)}}
 return {initial,step,session,command,paste,recall,keyboard,restore,bounds,historyPage};
})();
if(typeof module!=='undefined')module.exports=OrbitarCalculator;
