'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const I=require('../backup-integrity.js'),M=require('../ressignificar/model.js'),V=require('../ressignificar/vault.js'),B=require('../ressignificar/bridge.js');
const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8'),cut=(x,y)=>app.slice(app.indexOf(x),app.indexOf(y,app.indexOf(x))),copy=x=>JSON.parse(JSON.stringify(x));
const N=Date.now()-120000,secret='0042';
async function fixture(){
 const d=M.empty(),c=M.createCard(N);c.title='Título particular';c.phrase='Crença fictícia confidencial';c.context='Contexto privado';c.conviction=72;d.cards.push(c);
 c.origin.who={state:'answered',text:'Origem particular'};
 const e=M.createEvidence(N);e.fact='Fato privado';c.evidences.push(e);
 M.saveReview(d,c.id,null,{description:'Revisão particular',before:72,after:72},N+100);
 M.changeReflection(d,c.id,'start',{timed:true,now:N+200});M.changeReflection(d,c.id,'pause',{now:N+3000});M.changeReflection(d,c.id,'start',{now:N+4000});M.changeReflection(d,c.id,'complete',{now:N+5000});
 d.preferences.localAnalytics=true;
 const {envelope,token}=await V.create(d,secret);V.close(token);
 const completionCredits=c.sessions.map(s=>JSON.stringify(['private-completion',s.xpToken]));
 const state={version:1,theme:'Jade',dark:true,grade:15,records:[],tags:[],preferences:{gravitySpeed:5},ressignificarVault:envelope,ressignificarOrbital:M.orbitalIndex(d,envelope),gameProfile:{enabled:true,xp:2,xpUnits:7200000,completionCredits},orbitCredentials:{},orbitVault:null};
 return {d,c,state};
}
function exportContext(state){const ctx=vm.createContext({Date,TextEncoder,state,OrbitarBackupIntegrity:I,flushMapear(){},collectPrefs:()=>({geometry:{left:10}}),validateBackup:x=>x.state});vm.runInContext(cut('function backupPayload(','function directoryStore(')+cut('async function readOrbitarFile(','function chooseOrbitarFile('),ctx);return ctx;}
const fileOf=text=>({name:'teste.json',size:Buffer.byteLength(text),text:async()=>text});
test('new backup contains independent envelope and credits, omits derived private index and preserves state through authenticated offline roundtrip',async()=>{
 const {d,state}=await fixture(),ctx=exportContext(state);
 const text=await ctx.checkedBackupPayload(N,false),doc=JSON.parse(text);
 a.equal(await I.verify(doc),true);a.equal(doc.integrity.algorithm,'SHA-256');a.equal(doc.integrity.digest.length,64);
 a.deepEqual(doc.state.ressignificarVault,state.ressignificarVault);a.deepEqual(doc.state.gameProfile,state.gameProfile);a.equal(Object.hasOwn(doc.state,'ressignificarOrbital'),false);a.ok(state.ressignificarOrbital);a.doesNotMatch(text,/Título particular|Crença fictícia confidencial|Origem particular|Fato privado|Revisão particular|Contexto privado/);
 const {next:parsed,verified}=await ctx.readOrbitarFile(fileOf(text));a.equal(verified,true);const next=copy(parsed);
 let raw=JSON.stringify(next);
 const b=B.create({getState:()=>next,getBaseline:()=>raw,readRaw:()=>raw,blocked:()=>false,save:()=>{raw=JSON.stringify(next);return true;},rewardCompletions(){throw Error('restore must not credit');}});
 const before=raw;await a.rejects(b.unlock('1111'),/senha incorreta|inválido/);a.equal(raw,before);a.equal(b.isUnlocked(),false);
 await b.unlock(secret);a.deepEqual(b.snapshot(),d);a.deepEqual(next.ressignificarOrbital,M.orbitalIndex(d,state.ressignificarVault));a.deepEqual(next.gameProfile,state.gameProfile);a.equal(b.lastReward(),0);b.lock();
});
test('checksum detects altered ciphertext, balance, theme and date before structural validation or any password',async()=>{
 const {state}=await fixture();const ctx=exportContext(state),text=await ctx.checkedBackupPayload(N,false);let validations=0;ctx.validateBackup=()=>{validations++;throw Error('never');};
 for(const mutate of [
  d=>{const bytes=Buffer.from(d.state.ressignificarVault.data,'base64');bytes[0]^=1;d.state.ressignificarVault.data=bytes.toString('base64');},
  d=>d.state.gameProfile.xp++,d=>d.state.theme='Original',d=>d.exportedAt='2030-01-01T00:00:00Z',d=>d.integrity.algorithm='MD5',d=>d.integrity=null,d=>d.other='unexpected'
 ]){const doc=JSON.parse(text);mutate(doc);await a.rejects(ctx.readOrbitarFile(fileOf(JSON.stringify(doc))),/integridade|incompatível/i);}
 a.equal(validations,0);
});
test('whitespace and JSON property order do not invalidate content; legacy is accepted as unverified but malformed present checksum fails',async()=>{
 const doc=JSON.parse(await I.seal({format:'orbitar-backup',exportedAt:'2026-12-27T00:00:00Z',state:{b:1,a:{z:3,k:2}}}));
 a.equal(await I.verify({state:{a:{k:2,z:3},b:1},integrity:doc.integrity,exportedAt:doc.exportedAt,format:doc.format}),true);
 a.equal(await I.verify({format:doc.format,exportedAt:doc.exportedAt,state:doc.state}),false);a.equal(await I.verify(doc.state),false);
 await a.rejects(I.verify({...doc,integrity:{...doc.integrity,digest:'0'.repeat(64)}}),/não confere/);
 await a.rejects(I.verify({...doc,integrity:{...doc.integrity,version:2}}),/inválida/);
});
test('daily folder verifies the exact written copy; write or readback failure does not report successful validation',async()=>{
 const ctx=vm.createContext({dailyBackupName:()=> 'Orbitar-teste.json'});vm.runInContext(cut('async function writeDailyBackup(','function downloadBackup('),ctx);
 let wrote='',closed=0,aborts=0,mismatch=false,fail=false;
 const dir={getFileHandle:async()=>({createWritable:async()=>({write:async t=>{if(fail)throw Error('quota');wrote=t;},close:async()=>{closed++;},abort:async()=>aborts++}),getFile:async()=>({text:async()=>mismatch?wrote+'!':wrote})})};
 a.equal(await ctx.writeDailyBackup(dir,N,'arquivo'), 'Orbitar-teste.json');a.equal(closed,1);a.equal(aborts,0);
 mismatch=true;await a.rejects(ctx.writeDailyBackup(dir,N,'outro'),e=>e.code==='ORBITAR_BACKUP_UNVERIFIED');a.equal(closed,2);a.equal(aborts,0);
 fail=true;await a.rejects(ctx.writeDailyBackup(dir,N,'falha'),/quota/);a.equal(aborts,1);a.equal(closed,2);
});
function restoreHarness({failSave=false,authCancel=false,conflict=false,uiFail=false,failPref=false,verified=true}={}){
 const old={records:[{id:'original'}],tags:[],theme:'Original'},next={records:[{id:'restaurado'}],tags:[],theme:'Jade',toolPrefs:{pref:{n:2}},ressignificarVault:{fake:'encrypted'},ressignificarOrbital:{fake:true}};
 let raw=JSON.stringify(old),store=new Map([['orbitar.v1',raw],['pref','{"n":1}']]),status={textContent:''},commits=0,close=0,confirmText='',auth=0;
 let ctx;const storage={getItem:k=>store.get(k)??null,setItem(k,v){if(failPref&&k==='pref'&&v.includes('"n":2'))throw Error('quota preferências');store.set(k,v)},removeItem:k=>store.delete(k)};
 ctx=vm.createContext({state:old,storageBaseline:raw,storageInvalid:false,localStorage:storage,backupBusy:false,updateApplying:false,sessionPassword:'senha original',vaultSession:{old:true},$:()=>status,
  privateFileReady(){},chooseOrbitarFile:async()=>({name:'teste.json'}),readOrbitarFile:async()=>({next,verified}),confirm:t=>{confirmText=t;return true},preparePrivateImport:async n=>{delete n.ressignificarOrbital;},
  prepareImportedVault:async()=>{auth++;if(authCancel){ctx.sessionPassword='temporária';const e=Error('cancelada');e.code='ORBITAR_BACKUP_CANCELLED';throw e;}if(conflict)store.set('orbitar.v1','alteração concorrente');return {restored:true}},
  privateExclusive:async f=>f(),portableKeys:()=>['pref'],save:()=>{if(failSave)return false;commits++;const s=JSON.stringify(ctx.state);store.set('orbitar.v1',s);ctx.storageBaseline=s;return true},
  closeRessignificarView:()=>{close++;if(uiFail)throw Error('interface quebrada');},document:{getElementById:()=>null},window:{dispatchEvent(){}},Event:class{},current:'Orbitar'});
 // The real file selection/reader are tested separately; the actual transaction is exercised.
 vm.runInContext(cut('function replaceOrbitarState(','function fileShortcut('),ctx);
 return {ctx,old,next,status,store,get commits(){return commits},get close(){return close},get auth(){return auth},get confirmText(){return confirmText}};
}
test('failed persistence, portable preference error and stale state never replace local backup or preferences',async()=>{
 for(const opts of [{failSave:true},{failPref:true},{conflict:true},{authCancel:true}]){
  const h=restoreHarness(opts);await h.ctx.importBackup();a.equal(h.commits,0);a.equal(h.ctx.state,h.old);a.equal(h.store.get('pref'),'{"n":1}');a.equal(h.ctx.sessionPassword,'senha original');a.equal(h.ctx.vaultSession.old,true);a.equal(vm.runInContext('openBusy',h.ctx),false);
  a.match(h.status.textContent,/Não foi possível|cancelada/);a.match(h.confirmText,/integridade do arquivo passou/);
 }
});
test('interface failure after successful restoration must not roll back preferences or falsely deny committed data',async()=>{
 const h=restoreHarness({uiFail:true,verified:false});await h.ctx.importBackup();a.equal(h.commits,1);a.equal(h.ctx.state,h.next);a.equal(h.store.get('pref'),'{"n":2}');a.equal(h.ctx.vaultSession.restored,true);a.match(h.status.textContent,/Arquivo restaurado/);a.match(h.confirmText,/sem verificação de integridade/);a.equal(Object.hasOwn(h.next,'ressignificarOrbital'),false);
});
test('backup integrity script is loaded before app and included in versioned cache',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),html=read('index.html'),sw=read('service-worker.js');
 a.ok(html.indexOf('src="backup-integrity.js"')<html.indexOf('src="app.js"'));a.match(sw,/['"]\.\/backup-integrity\.js['"]/);a.match(sw,/cachedVersionMatches/);
});
