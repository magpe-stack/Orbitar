(function(root){'use strict';
const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const aliases={bravo:'raiva',brava:'raiva',triste:'tristeza',feliz:'alegria',assustado:'medo',surpreso:'surpresa',carente:'solidao',cansado:'desanimo',irritado:'irritacao',animado:'animacao',envergonhado:'vergonha',orgulhoso:'orgulho'};
function create(catalog,clock=Date.now){const entries=new Map(catalog.map((e,i)=>[slug(e.nome),{...e,index:i}]));let current=null,until=0;return {resolve(value){return entries.get(aliases[slug(value)]||slug(value))||null;},command(text){const m=slug(text).match(/(?:^|[,.! ]+)(?:fique|finja que esta|mostre|expresse|demonstre|simule|faca uma expressao de)\s+(?:a |o |uma )?([a-z]+)(?:[.!? ]|$)/);return m?this.resolve(m[1]):null;},set(value,ms=8000){current=this.resolve(value);until=clock()+ms;return current;},get(){return clock()<until?current:null;},clear(){current=null;until=0;}};}
const api={create,slug};if(typeof module!=='undefined')module.exports=api;else root.OrbitEmotional=api;
})(globalThis);
