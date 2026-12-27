/* Transações privadas. O adaptador externo fornece CAS síncrono/atômico.
   Somente envelope, índice operacional mínimo e tokens aleatórios de novas conclusões. */
(function(root,factory){'use strict';const node=typeof module==='object'&&module.exports,api=factory(node?require('./model.js'):root.OrbitarRessignificarModel,node?require('./vault.js'):root.OrbitarRessignificarVault);if(node)module.exports=api;else root.OrbitarRessignificarStore=api;})(globalThis,function(Model,Vault){
 'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 // Somente transições efetivamente registradas nesta edição. Importar, abrir,
 // trocar senha ou alterar registros anteriores não acionam o jogo.
 function completionTokens(before,after){
  const previous=new Map(before.cards.flatMap(c=>c.sessions.map(s=>[s.xpToken,s])));
  return after.cards.flatMap(c=>c.sessions.filter(s=>{
   if(s.status!=='completed')return false;
   const old=previous.get(s.xpToken);
   return s.type==='review'?!old:!!old&&old.id===s.id&&old.type==='reflection'&&['running','paused'].includes(old.status);
  }).map(s=>s.xpToken));
 }
 function create(adapter,{clock=()=>Date.now()}={}){
  if(!adapter||typeof adapter.read!=='function'||typeof adapter.commit!=='function'||typeof clock!=='function')throw Error('Adaptador privado inválido.');
  let token=null,domain=null,expected=null,epoch=0,queue=Promise.resolve();
  const options=()=>({now:clock()});
  function read(){const x=adapter.read();return x===null?null:Vault.validateEnvelope(x);}
  function lock(){epoch++;Vault.close(token);token=null;domain=null;expected=null;}
  function assertEpoch(e){if(e!==epoch)throw Error('Operação privada interrompida pelo bloqueio.');}
  function stale(){lock();throw Error('O cofre foi alterado em outra sessão. Abra novamente antes de editar.');}
  function check(e,prior){assertEpoch(e);let actual;try{actual=read();}catch{stale();}if(!same(actual,prior))stale();}
  function run(fn){const e=epoch;const job=queue.then(()=>{assertEpoch(e);return fn(e);});queue=job.catch(()=>{});return job;}
  function adopt(next,session,value){Vault.close(token);token=session;expected=clone(next);domain=clone(value);}
  function write(e,prior,next,value,tokens=[]){check(e,prior);const accepted=adapter.commit(clone(prior),clone(next),Model.orbitalIndex(value,next),tokens);if(accepted!==true)throw Error('Não foi possível gravar o cofre; a alteração não foi confirmada.');check(e,next);}
  function snapshot(){if(!token)throw Error('Cofre de Ressignificar bloqueado.');check(epoch,expected);return clone(domain);}
  function initialize(pass){return run(async e=>{if(token||read()!==null)throw Error('Já existe um cofre de Ressignificar.');const value=Model.empty(),created=await Vault.create(value,pass,options());let used=false;try{write(e,null,created.envelope,value);adopt(created.envelope,created.token,value);used=true;return snapshot();}finally{if(!used)Vault.close(created.token);}});}
  function unlock(pass){return run(async e=>{if(token)throw Error('Bloqueie o cofre antes de abri-lo novamente.');const prior=read();if(prior===null)throw Error('Nenhum cofre de Ressignificar encontrado.');const opened=await Vault.open(prior,pass,options());let used=false;try{check(e,prior);if(adapter.reconcile)adapter.reconcile(prior,Model.orbitalIndex(opened.domain,prior));check(e,prior);adopt(prior,opened.token,opened.domain);used=true;return snapshot();}finally{if(!used)Vault.close(opened.token);}});}
  function update(mutation){if(typeof mutation!=='function')return Promise.reject(Error('Alteração inválida.'));return run(async e=>{const prior=clone(expected),draft=snapshot(),result=mutation(draft);if(result&&typeof result.then==='function'){Promise.resolve(result).catch(()=>{});throw Error('A alteração deve ser síncrona.');}const value=Model.validate(result===undefined?draft:result,options()),next=await Vault.seal(value,token,options());write(e,prior,next,value,completionTokens(domain,value));expected=clone(next);domain=clone(value);return snapshot();});}
  function rotate(oldPass,newPass){return run(async e=>{const prior=clone(expected);snapshot();const opened=await Vault.open(prior,oldPass,options());Vault.close(opened.token);check(e,prior);const created=await Vault.create(opened.domain,newPass,options());let used=false;try{write(e,prior,created.envelope,opened.domain);adopt(created.envelope,created.token,opened.domain);used=true;return snapshot();}finally{if(!used)Vault.close(created.token);}});}
  // Importação exige autenticação e validação do conteúdo antes do CAS.
  // A confirmação de substituição pertence ao chamador; o cofre fica bloqueado.
  function restore(envelope,pass,{confirmed=false}={}){if(confirmed!==true)return Promise.reject(Error('Confirme a substituição do cofre.'));return run(async e=>{if(token)snapshot();const prior=read(),next=Vault.validateEnvelope(envelope),opened=await Vault.open(next,pass,options());Vault.close(opened.token);write(e,prior,next,opened.domain);lock();return true;});}
  function pending(){return queue;}
  return Object.freeze({initialize,unlock,update,rotate,restore,lock,snapshot,pending,isUnlocked:()=>token!==null,hasEnvelope:()=>read()!==null});
 }
 return Object.freeze({create});
});
