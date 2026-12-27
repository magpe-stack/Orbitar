'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
if(!global.crypto)Object.defineProperty(global,'crypto',{value:require('node:crypto').webcrypto});
const Model=require('../ressignificar/model.js'),PrivateVault=require('../ressignificar/vault.js'),Bridge=require('../ressignificar/bridge.js');
require('../orbit/vault.js');
const app=fs.readFileSync('app.js','utf8'),css=fs.readFileSync('styles.css','utf8'),rsCss=fs.readFileSync('ressignificar/ui.css','utf8');
const privatePrepare=app.slice(app.indexOf('async function preparePrivateImport('),app.indexOf('// Same-origin bridge:'));
const mainPrepare=app.slice(app.indexOf('async function prepareImportedVault('),app.indexOf('// Shared compact password'));
function fixture(saved){let state=structuredClone(saved),raw=JSON.stringify(state);const bridge=Bridge.create({getState:()=>state,getBaseline:()=>raw,readRaw:()=>raw,blocked:()=>false,save:()=>{raw=JSON.stringify(state);return true;}});return {bridge,state,get raw(){return raw}};}
test('general backup preserves exact encrypted private envelope, never asks for PIN, discards external index and rebuilds only on correct private unlock',async()=>{
 const d=Model.empty(),c=Model.createCard(Date.now()-1000);c.title='Exemplo privado';c.phrase='Crença fictícia particular';d.cards.push(c);
 const {envelope,token}=await PrivateVault.create(d,'0427');PrivateVault.close(token);
 const incoming={records:[{id:'task'}],ressignificarVault:envelope,ressignificarOrbital:{...Model.orbitalIndex(d,envelope),items:[]}};
 const ctx=vm.createContext({OrbitarRessignificarVault:PrivateVault,privateImportPassword:()=>{throw Error('unexpected PIN prompt')}});
 vm.runInContext(privatePrepare,ctx);await ctx.preparePrivateImport(incoming);
 assert.deepEqual(incoming.ressignificarVault,envelope);assert.equal(Object.hasOwn(incoming,'ressignificarOrbital'),false);assert.equal(incoming.records.length,1);
 const f=fixture(incoming);assert.equal(f.bridge.isUnlocked(),false);assert.equal(f.bridge.hasEnvelope(),true);
 const before=f.raw;await assert.rejects(f.bridge.unlock('1111'),/inválido/);assert.equal(f.raw,before);assert.equal(f.bridge.isUnlocked(),false);
 await f.bridge.unlock('0427');assert.equal(f.bridge.snapshot().cards[0].title,'Exemplo privado');assert.deepEqual(f.state.ressignificarOrbital,Model.orbitalIndex(d,envelope));assert.deepEqual(f.state.ressignificarVault,envelope);assert.doesNotMatch(f.raw,/Exemplo privado|Crença fictícia/);f.bridge.lock();
});
test('malformed envelope is rejected in general import; structurally valid corrupted ciphertext remains locked and fails authenticated access',async()=>{
 const {envelope,token}=await PrivateVault.create(Model.empty(),'0427');PrivateVault.close(token);
 const ctx=vm.createContext({OrbitarRessignificarVault:PrivateVault});vm.runInContext(privatePrepare,ctx);
 await assert.rejects(ctx.preparePrivateImport({ressignificarVault:{...envelope,version:999}}),/inválido/);
 const bytes=Buffer.from(envelope.data,'base64');bytes[0]^=1;const damaged={...envelope,data:bytes.toString('base64')},incoming={ressignificarVault:damaged};
 await ctx.preparePrivateImport(incoming);const f=fixture(incoming);const before=f.raw;await assert.rejects(f.bridge.unlock('0427'),/inválido/);assert.equal(f.raw,before);assert.equal(f.bridge.hasEnvelope(),true);assert.equal(f.bridge.isUnlocked(),false);
 const legacy={ressignificarOrbital:{items:[]}};await ctx.preparePrivateImport(legacy);assert.equal(Object.hasOwn(legacy,'ressignificarOrbital'),false);
});
test('only the general credential is requested for a different Orbit backup password; cancellation never decrypts the private vault',async()=>{
 const general=await OrbitVault.create('12345678'),backup=await OrbitVault.create('87654321'),privateBackup=await PrivateVault.create(Model.empty(),'0427');PrivateVault.close(privateBackup.token);
 const generalEnvelope=await OrbitVault.seal({gemini:'fictitious'},backup.key,backup.salt);
 const incoming={orbitVault:generalEnvelope,ressignificarVault:privateBackup.envelope};let calls=[],response=null;
 const ctx=vm.createContext({OrbitVault,storageInvalid:false,sessionPassword:'12345678',ensureVault:async()=>general,vaultPassword:async(...args)=>{calls.push(args);return response},validateOrbitCredentials:x=>x||{}});
 vm.runInContext(mainPrepare,ctx);
 await assert.rejects(ctx.prepareImportedVault(incoming),/cancelada/);assert.deepEqual(incoming.orbitVault,generalEnvelope);assert.deepEqual(incoming.ressignificarVault,privateBackup.envelope);
 response='87654321';const restored=await ctx.prepareImportedVault(incoming);assert.equal(restored.keys.gemini,'fictitious');assert.ok(calls.every(x=>x[0]==='Senha do backup'&&x[2].cancellable===true));assert.deepEqual(incoming.ressignificarVault,privateBackup.envelope);assert.equal((await OrbitVault.unlock(incoming.orbitVault,'12345678')).keys.gemini,'fictitious');
});
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.value='';this.attrs={};this.listeners={};this.classes=new Set();this.classList={toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k),add:k=>this.classes.add(k)};}
 append(n){n.parent=this;this.children.push(n)} remove(){this.parent.children=this.parent.children.filter(c=>c!==this)} setAttribute(k,v){this.attrs[k]=v} addEventListener(k,v){this.listeners[k]=v} focus(){this.focused=true} showModal(){this.open=true} close(){this.open=false} querySelectorAll(selector){return this.children.flatMap(n=>[...(selector.split(',').includes(n.tagName)?[n]:[]),...n.querySelectorAll(selector)])}
}
test('shared login dialog closes, clears credentials and supports safe cancel only for the backup',async()=>{
 const body=new Node('body'),doc={body,createElement:t=>new Node(t)},ctx=vm.createContext({document:doc,el:(t,x,p)=>{const n=doc.createElement(t);n.textContent=x;p?.append(n);return n},btn:(x,p,f)=>{const n=new Node('button');n.textContent=x;n.type='button';n.onclick=f;p.append(n);return n},field:(p,x,t,v)=>{const n=new Node('input');n.type=t;n.value=v;p.append(n);return n}});
 vm.runInContext(app.slice(app.indexOf('function passwordWindow('),app.indexOf('async function newVaultSession(')),ctx);
 let pending=ctx.vaultPassword('Senha do backup',false,{cancellable:true,description:'Senha geral'}),dialog=body.children[0],input=dialog.querySelectorAll('input')[0];
 assert.equal(dialog.className,'vault-login orbitar-password-window');assert.equal(dialog.attrs['aria-label'],'Senha do backup');assert.ok(input.classes.has('orbitar-secret-pin'));input.value='uma-senha-longa';input.listeners.input();assert.ok(input.classes.has('orbitar-secret-long'));
 dialog.oncancel({preventDefault(){}});assert.equal(await pending,null);assert.equal(input.value,'');assert.equal(body.children.length,0);
 pending=ctx.vaultPassword('Entrar no Orbitar');dialog=body.children[0];input=dialog.querySelectorAll('input')[0];dialog.oncancel({preventDefault(){}});assert.equal(dialog.open,true);input.value='1234';dialog.querySelectorAll('form')[0].onsubmit({preventDefault(){}});assert.equal(await pending,'1234');assert.equal(input.value,'');assert.equal(body.children.length,0);
});
test('password window styles share compact max-width and explicit titles; general import never opens a private password dialog',()=>{
 assert.match(css,/--orbitar-password-width:480px/);assert.match(css,/dialog\.orbitar-password-window,dialog\.orbitar-password-window\.rs-context-guide\{/);assert.match(css,/max-width:min\(var\(--orbitar-password-width\),calc\(100vw - 32px\)\)/);
 const records=fs.readFileSync('ressignificar/records-ui.js','utf8');assert.match(records,/rs-credential-dialog orbitar-password-window/);assert.match(records,/Senha de Ressignificar/);assert.match(rsCss,/rs-credential-dialog\.orbitar-password-window/);assert.match(app,/passwordWindow\('Senha do Orbitar'/);
 assert.doesNotMatch(app,/function privateImportPassword\(|Cofre de Ressignificar no backup|await OrbitarRessignificarBridge\.authenticateImportProjection/);
 assert.match(app,/permanecerá bloqueado/);
});
