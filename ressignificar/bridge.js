/* Ligação do cofre ao estado Orbitar: somente envelopes atravessam esta fronteira. */
(function(root,factory){'use strict';const node=typeof module==='object'&&module.exports;const api=factory(node?require('./vault.js'):root.OrbitarRessignificarVault,node?require('./store.js'):root.OrbitarRessignificarStore);if(node)module.exports=api;else root.OrbitarRessignificarBridge=api;})(globalThis,function(Vault,Store){
 'use strict';
 const FIELD='ressignificarVault',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const validate=v=>v===null||v===undefined?null:Vault.validateEnvelope(v);
 function createAdapter({getState,getBaseline,readRaw,blocked,save}){
  function checkedState(){
   if(blocked()||readRaw()!==getBaseline())throw Error('Dados locais alterados ou indisponíveis. Reabra o Orbitar antes de editar.');
   const current=getState(),raw=getBaseline(),disk=raw===null?{}:JSON.parse(raw);
   const value=validate(current[FIELD]),stored=validate(disk[FIELD]);
   if(!same(value,stored))throw Error('O cofre local não corresponde à versão gravada.');
   return current;
  }
  function read(){return validate(checkedState()[FIELD]);}
  function commit(expected,next){
   const state=checkedState(),old=validate(state[FIELD]);
   if(!same(old,validate(expected)))return false;
   const envelope=Vault.validateEnvelope(next),had=Object.hasOwn(state,FIELD),prior=state[FIELD];
   state[FIELD]=envelope;
   let accepted=false;
   try{accepted=save()===true;}catch{}
   if(!accepted){if(had)state[FIELD]=prior;else delete state[FIELD];return false;}
   // Confirma a versão gravada. Não sobrescreve arquivo concorrente em caso de divergência.
   if(!same(read(),envelope))throw Error('Não foi possível verificar o cofre gravado.');
   return true;
  }
  return Object.freeze({read,commit});
 }
 function create(options){
  const store=Store.create(createAdapter(options));let busy=false,generation=0;
  function run(fn){if(busy)return Promise.reject(Error('Aguarde a operação privada em andamento.'));if(options.canOperate&&!options.canOperate())return Promise.reject(Error('Aguarde a abertura ou o salvamento do arquivo.'));busy=true;const attempt=generation;const invoke=()=>{if(attempt!==generation)throw Error('Operação privada interrompida.');if(options.canOperate&&!options.canOperate())throw Error('Aguarde a abertura ou o salvamento do arquivo.');return fn();};try{return Promise.resolve(options.withExclusive?options.withExclusive(invoke):invoke()).finally(()=>{busy=false;});}catch(e){busy=false;return Promise.reject(e);}}
  return Object.freeze({hasEnvelope:store.hasEnvelope,isUnlocked:store.isUnlocked,snapshot:store.snapshot,
   initialize:pass=>run(()=>store.initialize(pass)),unlock:pass=>run(()=>store.unlock(pass)),update:fn=>run(()=>store.update(fn)),rotate:(oldPass,newPass)=>run(()=>store.rotate(oldPass,newPass)),
   lock:()=>{generation++;store.lock();},isBusy:()=>busy});
 }
 async function authenticateImport(envelope,pass){
  const checked=Vault.validateEnvelope(envelope),opened=await Vault.open(checked,pass);
  Vault.close(opened.token);return checked;
 }
 return Object.freeze({FIELD,validate,createAdapter,create,authenticateImport});
});
