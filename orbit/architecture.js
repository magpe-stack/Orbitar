(function(root){'use strict';
const adapters=new Map();
function normalize(raw,allowed=[]){if(!raw||typeof raw.fala!=='string'||!raw.fala.trim())throw new Error('Resposta inválida');return {fala:raw.fala.trim().slice(0,12000),emocao:allowed.includes(raw.emocao)?raw.emocao:'neutro'};}
function register(name,adapter){if(typeof adapter!=='function')throw new TypeError('Adaptador inválido');adapters.set(name,adapter);}
register('demo',async ({messages,name})=>{const t=messages.at(-1)?.text||'';return /obrigad|valeu/i.test(t)?{fala:'Que bom poder ajudar! Esta é uma resposta de demonstração.',emocao:'gratidao'}:/olá|oi\b|bom dia/i.test(t)?{fala:'Olá! Sou '+name+'. Estou em modo de demonstração.',emocao:'feliz'}:{fala:'Recebi sua mensagem. Estou em modo de demonstração, sem conexão com IA.',emocao:'atencao'};});
async function request({provider='demo',model='',name='Orbit',messages=[],allowed=[]}={}){const adapter=adapters.get(provider);if(!adapter)throw new Error('Provedor ainda não conectado. Selecione Demonstração em Configurações > Inteligência.');const clean=messages.slice(-30).map(m=>({role:m.role==='user'?'user':'assistant',text:String(m.text).slice(0,12000)}));return normalize(await adapter({model,name,messages:clean}),allowed);}
const api={register,request,normalize};if(typeof module!=='undefined')module.exports=api;else root.OrbitArchitecture=api;
})(globalThis);