/* Ligação do cofre ao estado Orbitar: envelope, índice operacional mínimo e tokens aleatórios; nenhum texto privado. */
(function(root,factory){'use strict';const node=typeof module==='object'&&module.exports;const api=factory(node?require('./vault.js'):root.OrbitarRessignificarVault,node?require('./store.js'):root.OrbitarRessignificarStore,node?require('./model.js'):root.OrbitarRessignificarModel);if(node)module.exports=api;else root.OrbitarRessignificarBridge=api;})(globalThis,function(Vault,Store,Model){
 'use strict';
 const FIELD='ressignificarVault',INDEX='ressignificarOrbital',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const validate=v=>v===null||v===undefined?null:Vault.validateEnvelope(v);
 function createAdapter({getState,getBaseline,readRaw,blocked,save,rewardCompletions,onReward}){
  function checkedState(){
   if(blocked()||readRaw()!==getBaseline())throw Error('Dados locais alterados ou indisponíveis. Reabra o Orbitar antes de editar.');
   const current=getState(),raw=getBaseline(),disk=raw===null?{}:JSON.parse(raw);
   const value=validate(current[FIELD]),stored=validate(disk[FIELD]);
   if(!same(value,stored))throw Error('O cofre local não corresponde à versão gravada.');
   return current;
  }
  function read(){return validate(checkedState()[FIELD]);}
  function commit(expected,next,index,tokens=[]){
   const state=checkedState(),old=validate(state[FIELD]);
   if(!same(old,validate(expected)))return false;
   const envelope=Vault.validateEnvelope(next),had=Object.hasOwn(state,FIELD),prior=state[FIELD];
   const checked=Model.validateOrbitalIndex(index,envelope);if(!checked)throw Error('Índice operacional inválido.');
   const hadIndex=Object.hasOwn(state,INDEX),priorIndex=state[INDEX];
   const hadGame=Object.hasOwn(state,'gameProfile'),priorGame=state.gameProfile;
   // A função de crédito é pura. A única gravação inclui o cofre e o saldo.
   const reward=tokens.length&&rewardCompletions?rewardCompletions(priorGame,tokens):null;
   if(reward&&(!Number.isSafeInteger(reward.awarded)||reward.awarded<0||reward.awarded>tokens.length))throw Error('Crédito de conclusão inválido.');
   state[FIELD]=envelope;state[INDEX]=checked;
   if(reward?.awarded)state.gameProfile=reward.profile;
   let accepted=false;
   try{accepted=save()===true;}catch{}
   if(!accepted){if(had)state[FIELD]=prior;else delete state[FIELD];if(hadIndex)state[INDEX]=priorIndex;else delete state[INDEX];if(hadGame)state.gameProfile=priorGame;else delete state.gameProfile;return false;}
   // Confirma a versão gravada. Não sobrescreve arquivo concorrente em caso de divergência.
   if(!same(read(),envelope)||!same(JSON.parse(getBaseline())[INDEX],checked)||(reward?.awarded&&!same(JSON.parse(getBaseline()).gameProfile,reward.profile)))throw Error('Não foi possível verificar o cofre gravado.');
   if(reward?.awarded)onReward?.(reward.awarded);
   return true;
  }
  function reconcile(envelope,index){
   const state=checkedState(),stored=JSON.parse(getBaseline()||'{}')[INDEX];
   if(same(state[INDEX],index)&&same(stored,index))return;
   if(!commit(envelope,envelope,index))throw Error('Não foi possível atualizar a representação orbital.');
  }
  return Object.freeze({read,commit,reconcile});
 }
 function create(options){
  let busy=false,generation=0,lastReward=0;const store=Store.create(createAdapter({...options,onReward:n=>{lastReward=n;}}));
  function run(fn){if(busy)return Promise.reject(Error('Aguarde a operação privada em andamento.'));if(options.canOperate&&!options.canOperate())return Promise.reject(Error('Aguarde a abertura ou o salvamento do arquivo.'));busy=true;lastReward=0;const attempt=generation;const invoke=()=>{if(attempt!==generation)throw Error('Operação privada interrompida.');if(options.canOperate&&!options.canOperate())throw Error('Aguarde a abertura ou o salvamento do arquivo.');return fn();};try{return Promise.resolve(options.withExclusive?options.withExclusive(invoke):invoke()).finally(()=>{busy=false;});}catch(e){busy=false;return Promise.reject(e);}}
  return Object.freeze({hasEnvelope:store.hasEnvelope,isUnlocked:store.isUnlocked,snapshot:store.snapshot,
   initialize:pass=>run(()=>store.initialize(pass)),unlock:pass=>run(()=>store.unlock(pass)),update:fn=>run(()=>store.update(fn)),rotate:(oldPass,newPass)=>run(()=>store.rotate(oldPass,newPass)),
   lock:()=>{generation++;lastReward=0;store.lock();},isBusy:()=>busy,lastReward:()=>lastReward});
 }
 async function authenticateImport(envelope,pass){
  const checked=Vault.validateEnvelope(envelope),opened=await Vault.open(checked,pass);
  Vault.close(opened.token);return checked;
 }
 async function authenticateImportProjection(envelope,pass){
  const checked=Vault.validateEnvelope(envelope),opened=await Vault.open(checked,pass);
  try{return {envelope:checked,index:Model.orbitalIndex(opened.domain,checked)};}finally{Vault.close(opened.token);}
 }
 return Object.freeze({FIELD,validate,createAdapter,create,authenticateImport,authenticateImportProjection});
});
