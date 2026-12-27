'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const M=require('../ressignificar/model.js'),B=require('../ressignificar/bridge.js'),V=require('../ressignificar/vault.js'),S=require('../ressignificar/store.js'),T=require('../temporal.js');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),N=Date.now()-3600000,unit=3600000,secret='0042';
const game=vm.createContext({OrbitarTemporal:T});vm.runInContext(src.slice(src.indexOf('function gameCatalog('),src.indexOf('function gameSettingsWindow(')),game);
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(profile={enabled:true,xp:3,xpUnits:5*unit+1200,xpSpent:2,activityMs:480*unit}){
 let state={records:[],gameProfile:profile},raw=JSON.stringify(state),baseline=raw,fail=false,writes=0;
 const options={getState:()=>state,getBaseline:()=>baseline,readRaw:()=>raw,blocked:()=>false,rewardCompletions:game.rewardPrivateCompletions,save(){if(fail)return false;raw=JSON.stringify(state);baseline=raw;writes++;return true;}};
 let bridge=B.create(options);
 return {get bridge(){return bridge},get state(){return state},get raw(){return raw},get writes(){return writes},fail:v=>{fail=v},reload(){bridge.lock();state=JSON.parse(raw);return bridge=B.create(options);},patch(p){state.gameProfile={...state.gameProfile,...p};options.save();},restore(s){bridge.lock();state=clone(s);options.save();return bridge=B.create(options);},external(){raw=JSON.stringify({...state,theme:'Jade'});}};
}
async function setup(profile){const f=fixture(profile);await f.bridge.initialize(secret);let id;await f.bridge.update(d=>{const c=M.createCard(N);c.phrase='Crença confidencial de teste';c.title='Título íntimo';c.conviction=75;d.cards.push(c);id=c.id;});return {f,id};}
const act=(f,id,kind,t, timed=false)=>f.bridge.update(d=>{M.changeReflection(d,id,kind,{timed,now:N+t});});
const review=(f,id,t,prior=null,after=75)=>f.bridge.update(d=>{M.saveReview(d,id,prior,{description:'Observação sigilosa',before:75,after},N+t);});
test('reflection earns one point only after real untimed completion, preserving pre-existing balance, fraction, spending and phase hours',async()=>{
 const {f,id}=await setup();a.equal(f.state.gameProfile.xp,3);
 await act(f,id,'start',100);a.equal(f.state.gameProfile.xp,3);await act(f,id,'pause',200);a.equal(f.bridge.lastReward(),0);
 await act(f,id,'start',300);const writes=f.writes;await act(f,id,'complete',400);
 const p=f.state.gameProfile,s=f.bridge.snapshot().cards[0].sessions[0];a.equal(f.writes,writes+1);a.equal(f.bridge.lastReward(),1);
 a.equal(p.xp,4);a.equal(p.xpUnits,6*unit+1200);a.equal(p.xpSpent,2);a.equal(p.activityMs,480*unit);a.equal(game.gameProgress(p).phases,1);a.deepEqual(clone(p.credits),[]);
 a.deepEqual(clone(p.completionCredits),[JSON.stringify(['private-completion',s.xpToken])]);a.equal(s.intervals.length,0);
 a.doesNotMatch(JSON.stringify(p),/Título íntimo|Observação|conviction|completedAt|duration|reflection|review/);a.ok(!JSON.stringify(p).includes(id));a.ok(!JSON.stringify(p).includes(s.id));a.ok(!f.raw.includes('Crença confidencial'));
 await f.bridge.update(d=>{d.cards[0].title='Outro título privado';});a.equal(f.bridge.lastReward(),0);a.equal(f.state.gameProfile.xp,4);
});
test('timed reflection and one review each earn exactly one point; no duplicate token, no bonus for a conviction decrease',async()=>{
 const {f,id}=await setup({enabled:true});await act(f,id,'start',100,true);await act(f,id,'pause',10000);await act(f,id,'start',15000);await act(f,id,'complete',30000);
 a.equal(f.state.gameProfile.xp,1);a.equal(f.state.gameProfile.activityMs,0);a.equal(f.bridge.snapshot().cards[0].sessions[0].intervals.length,2);
 await review(f,id,31000);a.equal(f.state.gameProfile.xp,2);const entry=f.bridge.snapshot().cards[0].reviews[0];
 await review(f,id,32000,entry.id,0);a.equal(f.state.gameProfile.xp,2);a.equal(f.bridge.lastReward(),0);
 await review(f,id,33000,null,100);a.equal(f.state.gameProfile.xp,3);a.equal(f.state.gameProfile.completionCredits.length,3);a.equal(f.bridge.snapshot().cards[0].sessions.length,3);
 await f.bridge.update(d=>{M.removeReview(d,id,entry.id,N+34000);});a.equal(f.state.gameProfile.xp,3);a.equal(f.state.gameProfile.completionCredits.length,3);
});
test('cancellation, disabled game, historical sessions, unlocking and re-enabling never back-credit',async()=>{
 const {f,id}=await setup({enabled:false,xp:10,xpUnits:10*unit});await act(f,id,'start',100);await act(f,id,'complete',200);await review(f,id,300);a.equal(f.state.gameProfile.xp,10);
 f.patch({enabled:true});await f.reload().unlock(secret);a.equal(f.state.gameProfile.xp,10);a.equal(f.bridge.lastReward(),0);
 const entry=f.bridge.snapshot().cards[0].reviews[0];await review(f,id,400,entry.id,50);a.equal(f.state.gameProfile.xp,10);
 await act(f,id,'start',500);await act(f,id,'cancel',600);a.equal(f.state.gameProfile.xp,10);
 await act(f,id,'start',700);await act(f,id,'complete',800);a.equal(f.state.gameProfile.xp,11);a.equal(f.state.gameProfile.completionCredits.length,1);
});
test('storage and simultaneous edit failure roll back encrypted completion, orbital index, and game as one unit; retry awards once',async()=>{
 const {f,id}=await setup({enabled:true,xp:2,xpUnits:2*unit});await act(f,id,'start',100);const prev=f.raw,old=f.state.gameProfile,w=f.writes;
 f.fail(true);await a.rejects(act(f,id,'complete',200),/gravar/);a.equal(f.raw,prev);a.equal(f.state.gameProfile,old);a.equal(f.writes,w);a.equal(f.bridge.lastReward(),0);a.equal(M.activeReflection(f.bridge.snapshot().cards[0]).status,'running');a.equal(f.state.ressignificarOrbital.items[0].status,'running');
 f.fail(false);await act(f,id,'complete',300);a.equal(f.state.gameProfile.xp,3);a.equal(f.state.ressignificarOrbital.items[0].status,'done');a.equal(f.writes,w+1);
 await act(f,id,'start',400);f.external();await a.rejects(act(f,id,'complete',500),/alterado|reabra/i);a.equal(f.state.gameProfile.xp,3);a.equal(f.bridge.isUnlocked(),false);
});
test('backup restore and credential rotation preserve existing balance, ledger and historical sessions without rewarding again',async()=>{
 const {f,id}=await setup({enabled:true});await review(f,id,100);const backup=clone(f.state),env=backup.ressignificarVault;
 await B.authenticateImportProjection(env,secret);a.equal(f.state.gameProfile.xp,1);
 await f.bridge.rotate(secret,'0073');a.equal(f.state.gameProfile.xp,1);a.equal(f.bridge.lastReward(),0);
 delete backup.ressignificarOrbital;await f.restore(backup).unlock(secret);a.equal(f.state.gameProfile.xp,1);a.equal(f.bridge.lastReward(),0);a.equal(f.bridge.snapshot().cards[0].reviews.length,1);
 const prior=f.bridge.snapshot().cards[0].reviews[0];await review(f,id,200,prior.id);a.equal(f.state.gameProfile.xp,1);await review(f,id,300);a.equal(f.state.gameProfile.xp,2);
});
test('same token is idempotent, opaque and never adds hours even at max phase; corrupt tokens fail closed',()=>{
 const token=M.createSession().xpToken,p={enabled:true,xp:482,xpUnits:482*unit,activityMs:5760*unit};
 const first=game.rewardPrivateCompletions(p,[token,token]);a.equal(first.awarded,1);a.equal(first.profile.xp,483);a.equal(first.profile.activityMs,p.activityMs);a.equal(game.gameProgress(first.profile).phases,12);
 const next=game.rewardPrivateCompletions(first.profile,[token]);a.equal(next.awarded,0);a.equal(next.profile,first.profile);
 a.throws(()=>game.rewardPrivateCompletions(p,['Título privado']),/Token/);a.throws(()=>game.rewardPrivateCompletions({...p,xpUnits:Number.MAX_SAFE_INTEGER},[token]),/Limite/);
});
test('unlocking or restoring a prior-version envelope with finished sessions generates no candidates',async()=>{
 const {f,id}=await setup({enabled:true});await review(f,id,100);const previous=clone(f.state);previous.gameProfile={enabled:true,xp:0};delete previous.ressignificarOrbital;
 await f.restore(previous).unlock(secret);a.equal(f.state.gameProfile.xp,0);await f.bridge.update(d=>{d.cards[0].conviction=40;});a.equal(f.state.gameProfile.xp,0);
 await review(f,id,200);a.equal(f.state.gameProfile.xp,1);
});
test('app wiring and help describe real one-point credit, independent PIN and phase hours; no XP during rendering',()=>{
 a.match(src,/withExclusive:privateExclusive,rewardCompletions:rewardPrivateCompletions/);
 const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
 a.match(read('ressignificar/records-ui.js'),/bridge.lastReward\?\.\(\)/);a.match(read('ressignificar/help.js'),/1 XP/);
 a.match(read('manual.html'),/id="ressignificar-xp"/);a.match(read('faq.html'),/Ressignificar gera XP\?/);a.match(read('README.md'),/1 XP/);
 a.equal(Object.hasOwn(T.rates,'Ressignificar'),false);
});
