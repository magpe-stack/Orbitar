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
 return {initial,step};
})();
if(typeof module!=='undefined')module.exports=OrbitarCalculator;
