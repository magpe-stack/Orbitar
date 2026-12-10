'use strict';
const OrbitarOrcadora=(()=>{
 function decimal(raw,places,max){const s=String(raw).trim().replace(',','.');if(!/^\d+(?:\.\d+)?$/.test(s))throw Error('Informe um número positivo ou zero.');const [a,b='']=s.split('.');if(b.length>places)throw Error('Casas decimais em excesso.');const n=Number(a)*10**places+Number(b.padEnd(places,'0'));if(!Number.isSafeInteger(n)||n>max)throw Error('Valor acima do limite.');return n;}
 function item(name,q,p){name=String(name).trim();if(!name||name.length>120)throw Error('Informe uma descrição de até 120 caracteres.');const quantity=decimal(q,3,10000000),price=decimal(p,2,100000000);if(!quantity)throw Error('A quantidade deve ser maior que zero.');return {name,quantity,price};}
 function line(x){return Math.floor((x.quantity*x.price+500)/1000);}
 function total(items){return items.reduce((s,x)=>s+line(x),0);}
 function financial(raw){return {limit:raw.limit.trim()===''?null:decimal(raw.limit,2,1000000000000),discountType:raw.discountType,discount:decimal(raw.discount,2,raw.discountType==='percent'?10000:1000000000000),freight:decimal(raw.freight,2,1000000000000),fees:decimal(raw.fees,2,1000000000000),extra:decimal(raw.extra,2,1000000000000),realized:raw.realized.trim()===''?null:decimal(raw.realized,2,1000000000000)};}
 function summary(b){const f=b.finance||{},subtotal=total(b.items),discount=Math.min(subtotal,f.discountType==='percent'?Number((BigInt(subtotal)*BigInt(f.discount||0)+5000n)/10000n):f.discount||0),additions=(f.freight||0)+(f.fees||0)+(f.extra||0),planned=subtotal-discount+additions;return {subtotal,discount,additions,planned,realized:f.realized??null,balance:f.limit==null?null:f.limit-planned,actualBalance:f.limit==null||f.realized==null?null:f.limit-f.realized,variance:f.realized==null?null:planned-f.realized};}
 return {item,line,total,financial,summary};
})();
if(typeof module!=='undefined')module.exports=OrbitarOrcadora;
