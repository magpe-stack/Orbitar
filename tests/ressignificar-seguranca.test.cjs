'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const M=require('../ressignificar/model.js'),V=require('../ressignificar/vault.js'),S=require('../ressignificar/store.js');
const N=Date.parse('2026-12-26T13:00:00Z'),now={now:N},pass='peras-livros-aurora-lago',other='castanhas-pontes-nuvens-porto';
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture(){const d=M.empty(),c=M.createCard(N-30000);c.title='Reflexão privada';c.phrase='Texto confidencial de teste não deve vazar';c.origin.who={state:'unknown',text:''};c.conviction=0;c.updatedAt=N;d.cards.push(c);return d;}
function tamper(v){const bytes=Buffer.from(v.data,'base64');bytes[0]^=1;return {...v,data:bytes.toString('base64')};}
function memory(value=null){let envelope=value,fail=false,writes=0;return {read:()=>copy(envelope),commit:(before,after)=>{if(fail||JSON.stringify(before)!==JSON.stringify(envelope))return false;envelope=copy(after);writes++;return true},get value(){return copy(envelope)},get writes(){return writes},fail:v=>{fail=v},external:v=>{envelope=copy(v)}};}
test('model: fresh records use unique opaque IDs and restrict preferences by default; unknown is distinct from zero',()=>{
 const d=fixture();assert.equal(M.validate(d,now).cards[0].conviction,0);d.cards[0].conviction=null;assert.equal(M.validate(d,now).cards[0].conviction,null);
 assert.notEqual(M.createCard(N).id,M.createCard(N).id);assert.deepEqual(d.preferences,{showPrivateTitles:false,localAnalytics:false,reminders:false});
 assert.deepEqual(M.validate(d,now),d);
});
test('model rejects unknown fields, duplicate entity/token IDs, invalid author-reported values, dates and timestamps',()=>{
 for(const mutate of [
  d=>d.version=99,d=>d.plaintext='not allowed',d=>d.cards[0].extra='private',
  d=>d.cards[0].createdAt=N+1,d=>d.cards[0].updatedAt=N-99999,d=>d.cards[0].conviction=101,
  d=>d.cards[0].origin.who={state:'unknown',text:'invented'},d=>d.cards[0].tagIds=['a','a'],
  d=>d.cards.push(copy(d.cards[0])),d=>d.cards[0].evidences.push({id:d.cards[0].id,recordedAt:N,factDate:null,fact:'Fato',place:'',behavior:'',conditions:'',link:null}),
  d=>{const s=M.createSession();s.xpToken=s.id;d.cards[0].sessions.push(s)},
  d=>{const s=M.createSession();s.status='completed';d.cards[0].sessions.push(s)}
 ]){const d=fixture();mutate(d);assert.throws(()=>M.validate(d,now));}
 assert.equal(M.dateOnly('2024-02-29'),'2024-02-29');assert.throws(()=>M.dateOnly('2026-02-29'));
});
test('model: timed and timeless transitions, pause gaps, completion and IDs stable; no inferred duration',()=>{
 let s=M.createSession('reflection',true);const id=s.id,xp=s.xpToken;
 s=M.transition(s,'start',N-30000);s=M.transition(s,'pause',N-20000);s=M.transition(s,'start',N-10000);s=M.transition(s,'complete',N);
 assert.deepEqual(s.intervals,[{start:N-30000,end:N-20000},{start:N-10000,end:N}]);assert.equal(s.id,id);assert.equal(s.xpToken,xp);assert.equal(s.completedAt,N);assert.throws(()=>M.transition(s,'complete',N));
 const p=M.transition(M.createSession(),'complete',N);assert.equal(p.startedAt,null);assert.deepEqual(p.intervals,[]);assert.equal(p.status,'completed');
 assert.throws(()=>M.transition(M.createSession('reflection',true),'complete',N));
 const d=fixture();d.cards[0].sessions=[s,p];assert.deepEqual(M.validate(d,now),d);
 d.cards[0].sessions[0].intervals[1].start=N-25000;assert.throws(()=>M.validate(d,now));
});
test('model: reviews correspond one-to-one with a completed revision session; evidence date and record time distinct',()=>{
 const d=fixture(),c=d.cards[0],s=M.transition(M.createSession('review'),'complete',N);
 c.sessions=[s];assert.throws(()=>M.validate(d,now));c.reviews=[{id:crypto.randomUUID(),sessionId:s.id,recordedAt:N,description:'Exemplo',before:75,after:null,nextAt:N+86400000}];
 c.evidences=[{id:crypto.randomUUID(),recordedAt:N,factDate:'2026-12-01',fact:'Fato',place:'',behavior:'',conditions:'',link:{page:'Fazer',recordId:'registro-1',occurrenceId:null}}];
 assert.deepEqual(M.validate(d,now),d);c.reviews.push({...copy(c.reviews[0]),id:crypto.randomUUID()});assert.throws(()=>M.validate(d,now));
});
test('model: cap plaintext bytes, exact structure and invalid dates; no quota assumption',()=>{
 const d=M.empty();for(let i=0;i<300;i++){const c=M.createCard(N);c.context='a'.repeat(4000);d.cards.push(c);}
 assert.throws(()=>M.validate(d,now),/Limite/);
});
test('vault encrypts private fields, authenticates header and ciphertext, rotates IV, and rejects invalid envelopes',async()=>{
 const d=fixture(),created=await V.create(d,pass,now);const e=created.envelope;
 assert.equal(e.format,V.FORMAT);assert.equal(e.iterations,600000);assert.equal(e.cipher,'AES-256-GCM');assert.deepEqual(Object.keys(e),['format','version','kdf','iterations','cipher','salt','iv','data']);
 assert.doesNotMatch(JSON.stringify(e),/Reflexão privada|Texto confidencial|phrase|cards/);
 const opened=await V.open(e,pass,now);assert.deepEqual(opened.domain,d);
 const next=await V.seal(d,opened.token,now);assert.notEqual(next.iv,e.iv);assert.equal(next.salt,e.salt);assert.notEqual(next.data,e.data);
 await assert.rejects(V.open(e,other,now),/inválido/);await assert.rejects(V.open(tamper(e),pass,now),/inválido/);
 for(const x of [{...e,version:2},{...e,iterations:1},{...e,format:'orbitar-backup'},{...e,data:'////='},{...e,unknown:'x'},{...e,salt:Buffer.alloc(15).toString('base64')}])assert.throws(()=>V.validateEnvelope(x));
 V.close(created.token);V.close(opened.token);await assert.rejects(V.seal(d,opened.token,now),/bloqueado/);
});
test('vault accepts exactly four digits or strong legacy passphrase, rejects other numeric and short strings',async()=>{
 for(const p of ['123','12345','12345678','1234567890123456','              abc','abc',' 0123','0123 ','１２３４','0.12'])await assert.rejects(V.create(M.empty(),p,now),/frase-senha/);
});
test('store persists only an authenticated envelope, serializes writes, keeps data after failed commit and checks for stale reads',async()=>{
 const a=memory(),s=S.create(a,{clock:()=>N});assert.equal(s.isUnlocked(),false);assert.throws(()=>s.snapshot(),/bloqueado/);await s.initialize(pass);
 const c=fixture().cards[0];await Promise.all([s.update(d=>{d.cards.push(c)}),s.update(d=>{d.cards[0].title='Outro título privado'})]);
 assert.equal(s.snapshot().cards[0].title,'Outro título privado');assert.equal(a.writes,3);
 assert.doesNotMatch(JSON.stringify(a.value),/Outro título privado|Texto confidencial|cards|origin|preferences/);
 let snap=s.snapshot();snap.cards[0].phrase='não deve alterar';assert.notEqual(s.snapshot().cards[0].phrase,snap.cards[0].phrase);
 const old=a.value;a.fail(true);await assert.rejects(s.update(d=>{d.cards[0].title='Falha'}),/Não foi possível gravar/);assert.deepEqual(a.value,old);assert.equal(s.snapshot().cards[0].title,'Outro título privado');a.fail(false);
 // Change envelope in a different instance and refuse stale local edits.
 const t=S.create(a,{clock:()=>N});await t.unlock(pass);await t.update(d=>{d.cards[0].title='Outra aba'});assert.throws(()=>s.snapshot(),/outra sessão/);assert.equal(s.isUnlocked(),false);t.lock();
});
test('store: lock invalidates a queued write and failed or cancelled restoration leaves previous envelope intact',async()=>{
 const a=memory(),s=S.create(a,{clock:()=>N});await s.initialize(pass);const old=a.value;const p=s.update(d=>{d.cards.push(fixture().cards[0])});s.lock();await assert.rejects(p,/interrompida/);assert.deepEqual(a.value,old);
 await assert.rejects(s.unlock(other),/inválido/);assert.equal(s.isUnlocked(),false);
 await s.unlock(pass);await assert.rejects(s.restore(old,pass),/Confirme/);await assert.rejects(s.restore(tamper(old),pass,{confirmed:true}),/inválido/);assert.deepEqual(a.value,old);assert.equal(s.isUnlocked(),true);
 await s.restore(old,pass,{confirmed:true});assert.equal(s.isUnlocked(),false);assert.deepEqual(a.value,old);
});
test('store: password rotation is atomic, requires old phrase; old backup remains decryptable with old phrase',async()=>{
 const a=memory(),s=S.create(a,{clock:()=>N});await s.initialize(pass);await s.update(d=>{d.cards.push(fixture().cards[0])});const old=a.value;
 await assert.rejects(s.rotate(other,other),/inválido/);assert.deepEqual(a.value,old);
 a.fail(true);await assert.rejects(s.rotate(pass,other),/Não foi possível gravar/);assert.deepEqual(a.value,old);assert.equal(s.snapshot().cards.length,1);a.fail(false);
 await s.rotate(pass,other);assert.notEqual(a.value.salt,old.salt);s.lock();await assert.rejects(s.unlock(pass),/inválido/);await s.unlock(other);assert.equal(s.snapshot().cards.length,1);
 const backup=await V.open(old,pass,now);assert.equal(backup.domain.cards.length,1);V.close(backup.token);s.lock();
});
test('authenticated but invalid internal data is rejected; format metadata cannot bypass model validation',async()=>{
 const value=await V.create(M.empty(),pass,now),e=value.envelope;V.close(value.token);
 const keyBase=await crypto.webcrypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 const key=await crypto.webcrypto.subtle.deriveKey({name:'PBKDF2',salt:Buffer.from(e.salt,'base64'),iterations:e.iterations,hash:'SHA-256'},keyBase,{name:'AES-GCM',length:256},false,['encrypt']);
 const iv=crypto.randomBytes(12),aad=new TextEncoder().encode(JSON.stringify([e.format,e.version,e.kdf,e.iterations,e.cipher,e.salt]));
 const ciphertext=await crypto.webcrypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,new TextEncoder().encode(JSON.stringify({version:999,cards:[],preferences:{}})));
 await assert.rejects(V.open({...e,iv:iv.toString('base64'),data:Buffer.from(ciphertext).toString('base64')},pass,now),/inválido/);
});
test('restores a different authenticated backup atomically; locks on stale source and blocks lock during active encryption',async()=>{
 const a=memory(),s=S.create(a,{clock:()=>N});await s.initialize(pass);const fresh=await V.create(fixture(),other,now);V.close(fresh.token);
 const before=a.value,p=s.update(d=>{d.cards.push(M.createCard(N));queueMicrotask(()=>s.lock());});await assert.rejects(p,/bloqueado|interrompida/);assert.deepEqual(a.value,before);
 await s.unlock(pass);await assert.rejects(s.restore(fresh.envelope,pass,{confirmed:true}),/inválido/);assert.deepEqual(a.value,before);
 await s.restore(fresh.envelope,other,{confirmed:true});assert.equal(s.isUnlocked(),false);await s.unlock(other);assert.equal(s.snapshot().cards[0].title,'Reflexão privada');s.lock();
});

test('model: reinterpretation accepts the old shape, validates optional notes, chains immutable versions and rejects empty or duplicate saves',()=>{
 const d=fixture(),c=d.cards[0];const original=c.phrase;
 assert.throws(()=>M.appendInterpretation(d,c.id,'   ','',N),/descrição contextualizada/);
 assert.throws(()=>M.appendInterpretation(d,c.id,'Descrição','',N-1),/horário/);
 const a=M.appendInterpretation(d,c.id,'Descrição contextualizada','',N);assert.equal(a.created,true);assert.equal(c.interpretations[0].previousId,null);assert.equal(Object.hasOwn(c.interpretations[0],'note'),false);
 assert.deepEqual(M.validate(d,now),d);
 assert.deepEqual(M.appendInterpretation(d,c.id,'Descrição contextualizada','',N),{id:a.id,created:false});
 const previous=copy(c.interpretations[0]);const b=M.appendInterpretation(d,c.id,'Descrição contextualizada','Observação opcional',N);
 assert.equal(b.created,true);assert.notEqual(a.id,b.id);assert.equal(c.interpretations[1].previousId,a.id);assert.deepEqual(c.interpretations[0],previous);assert.equal(c.phrase,original);assert.deepEqual(M.validate(d,now),d);
 const invalid=copy(d);invalid.cards[0].interpretations[1].note=7;assert.throws(()=>M.validate(invalid,now));
 invalid.cards[0].interpretations[1].note='x'.repeat(4001);assert.throws(()=>M.validate(invalid,now));
 invalid.cards[0].interpretations[1].note='Nota';invalid.cards[0].interpretations[1].previousId=crypto.randomUUID();assert.throws(()=>M.validate(invalid,now));
 assert.throws(()=>M.appendInterpretation(d,c.id,'Outra','x'.repeat(4001),N));assert.equal(c.interpretations.length,2);
});

test('four-digit PIN preserves leading zero, authenticates independently and remains encrypted',async()=>{
 const pin='0042',d=fixture(),created=await V.create(d,pin,now);
 V.close(created.token);const opened=await V.open(created.envelope,pin,now);assert.deepEqual(opened.domain,d);V.close(opened.token);
 await assert.rejects(V.open(created.envelope,'0043',now),/inválido/);
 await assert.rejects(V.open(created.envelope,'42',now),/inválido/);
 assert.doesNotMatch(JSON.stringify(created.envelope),/Texto confidencial|Reflexão privada|"pin"/);
});
test('migration from legacy passphrase to four-digit PIN is atomic and old backups retain original secret',async()=>{
 const a=memory(),s=S.create(a,{clock:()=>N});await s.initialize(pass);await s.update(d=>{d.cards.push(fixture().cards[0]);});
 const before=a.value;await assert.rejects(s.rotate(other,'0042'),/inválido/);assert.deepEqual(a.value,before);
 a.fail(true);await assert.rejects(s.rotate(pass,'0042'),/Não foi possível gravar/);assert.deepEqual(a.value,before);a.fail(false);
 await s.rotate(pass,'0042');assert.notEqual(a.value.salt,before.salt);assert.equal(s.snapshot().cards[0].title,'Reflexão privada');s.lock();
 await assert.rejects(s.unlock(pass),/inválido/);await s.unlock('0042');assert.equal(s.snapshot().cards[0].title,'Reflexão privada');
 const original=await V.open(before,pass,now);V.close(original.token);await assert.rejects(V.open(before,'0042',now),/inválido/);s.lock();
});
