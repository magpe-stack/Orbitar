(function(root){'use strict';
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000'))throw Error('Data inválida.');const d=new Date(s+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==s)throw Error('Data inválida.');return +d/86400000;}
function stage(x){const name=String(x.name||'').trim();if(!name||name.length>120)throw Error('Informe uma descrição de até 120 caracteres.');const a=day(x.start),b=day(x.end),progress=Number(x.progress);if(b<a)throw Error('O término deve ser igual ou posterior ao início.');if(!Number.isInteger(progress)||progress<0||progress>100)throw Error('Progresso inválido.');return {name,start:x.start,end:x.end,progress};}
function duration(x){return day(x.end)-day(x.start)+1;}
function layout(items){if(!items.length)return {start:0,end:0,rows:[]};const start=Math.min(...items.map(x=>day(x.start))),end=Math.max(...items.map(x=>day(x.end))),span=end-start+1;return {start,end,rows:items.map(x=>({offset:(day(x.start)-start)/span*100,width:duration(x)/span*100}))};}
const api={day,stage,duration,layout};if(typeof module!=='undefined')module.exports=api;else root.OrbitarCronografadora=api;
})(globalThis);
