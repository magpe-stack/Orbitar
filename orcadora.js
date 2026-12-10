'use strict';
const OrbitarOrcadora=(()=>{
 function decimal(raw,places,max){const s=String(raw).trim().replace(',','.');if(!/^\d+(?:\.\d+)?$/.test(s))throw Error('Informe um número positivo ou zero.');const [a,b='']=s.split('.');if(b.length>places)throw Error('Casas decimais em excesso.');const n=Number(a)*10**places+Number(b.padEnd(places,'0'));if(!Number.isSafeInteger(n)||n>max)throw Error('Valor acima do limite.');return n;}
 function item(name,q,p){name=String(name).trim();if(!name||name.length>120)throw Error('Informe uma descrição de até 120 caracteres.');const quantity=decimal(q,3,10000000),price=decimal(p,2,100000000);if(!quantity)throw Error('A quantidade deve ser maior que zero.');return {name,quantity,price};}
 function line(x){return Math.floor((x.quantity*x.price+500)/1000);}
 function total(items){return items.reduce((s,x)=>s+line(x),0);}
 return {item,line,total};
})();
if(typeof module!=='undefined')module.exports=OrbitarOrcadora;
