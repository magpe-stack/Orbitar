'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const M=require('../ressignificar/model.js'),B=require('../ressignificar/bridge.js'),V=require('../ressignificar/vault.js');
const pass='teste-ficticio-lago-nuvem-ponte',bad='outra-frase-ficticia-errada';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),src=read('app.js');
function fixture(){let state={records:[{name:'Registro anterior'}],orbitVault:{encrypted:'orbit'},theme:'Original'},raw=JSON.stringify(state),baseline=raw,fail=false,blocked=false,can=true;
 const options={getState:()=>state,getBaseline:()=>baseline,readRaw:()=>raw,blocked:()=>blocked,canOperate:()=>can,save(){if(fail||raw!==baseline)return false;raw=JSON.stringify(state);baseline=raw;return true;}};
 return {options,bridge:B.create(options),get state(){return state},get raw(){return raw},setFail:v=>fail=v,setBlocked:v=>blocked=v,setCan:v=>can=v,external:v=>{raw=v},reload(){state=JSON.parse(raw);baseline=raw;return B.create(options);}};
}
function add(d){const c=M.createCard();c.title='Título particular';c.phrase='Crença confidencial fictícia';c.context='Exemplo de contexto privado';c.conviction=0;d.cards.push(c);}
test('real encrypted adapter initializes, creates and edits without exposing text to state; reload and unlock restore fields',async()=>{
 const f=fixture(),b=f.bridge;assert.equal(b.hasEnvelope(),false);await b.initialize(pass);await b.update(add);
 assert.equal(b.snapshot().cards[0].conviction,0);assert.ok(f.state.ressignificarVault);assert.equal(f.state.records.length,1);assert.equal(f.state.orbitVault.encrypted,'orbit');assert.doesNotMatch(f.raw,/Título particular|Crença confidencial|contexto privado|teste-ficticio/);
 const first=f.state.ressignificarVault.iv;await b.update(d=>{d.cards[0].conviction=null;d.cards[0].updatedAt=Date.now()});assert.notEqual(f.state.ressignificarVault.iv,first);
 b.lock();assert.throws(()=>b.snapshot());const reopened=f.reload();await assert.rejects(reopened.unlock(bad),/inválido/);await reopened.unlock(pass);assert.equal(reopened.snapshot().cards[0].phrase,'Crença confidencial fictícia');assert.equal(reopened.snapshot().cards[0].conviction,null);reopened.lock();
});
test('failed first commit, quota and stale source preserve the saved state; private operation lock prevents queued mutation',async()=>{
 const f=fixture(),b=f.bridge,old=f.raw;f.setFail(true);await assert.rejects(b.initialize(pass),/gravar/);assert.equal(f.raw,old);assert.equal(Object.hasOwn(f.state,'ressignificarVault'),false);
 f.setFail(false);await b.initialize(pass);const baseline=f.raw;f.setFail(true);await assert.rejects(b.update(add),/gravar/);assert.equal(f.raw,baseline);assert.equal(b.snapshot().cards.length,0);f.setFail(false);
 const pending=b.update(add);b.lock();await assert.rejects(pending,/interrompida|bloqueado/);assert.equal(f.raw,baseline);
 await b.unlock(pass);f.external(JSON.stringify({...JSON.parse(f.raw),theme:'Jade'}));await assert.rejects(b.update(add),/alterado|Abra novamente/);assert.equal(b.isUnlocked(),false);
});
test('authenticate incoming envelope first; wrong secret or altered ciphertext cannot be accepted',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);const raw=f.raw,env=f.state.ressignificarVault;
 await assert.rejects(B.authenticateImport(env,bad),/inválido/);
 const changes=Buffer.from(env.data,'base64');changes[0]^=1;await assert.rejects(B.authenticateImport({...env,data:changes.toString('base64')},pass),/inválido/);
 assert.deepEqual(await B.authenticateImport(env,pass),env);assert.equal(f.raw,raw);
 f.bridge.lock();assert.throws(()=>f.bridge.snapshot());
});
test('pending exclusive lock cannot commit after navigation or while file opening',async()=>{
 const f=fixture();let release;const b=B.create({...f.options,withExclusive:fn=>new Promise((resolve,reject)=>{release=()=>Promise.resolve().then(fn).then(resolve,reject);})});
 const p=b.initialize(pass);assert.equal(b.isBusy(),true);b.lock();release();await assert.rejects(p,/interrompida/);assert.equal(b.hasEnvelope(),false);
 f.setCan(false);await assert.rejects(b.initialize(pass),/Aguarde/);
});
test('real backupPayload excludes Orbit credentials on request but includes encrypted Ressignificar',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);
 const cut=src.slice(src.indexOf('function backupPayload('),src.indexOf('function directoryStore('));
 const ctx=vm.createContext({state:f.state,Date,TextEncoder,flushMapear(){},collectPrefs:()=>({}),validateBackup(){}});vm.runInContext(cut,ctx);
 const json=ctx.backupPayload(Date.now(),false),restored=JSON.parse(json).state;
 assert.deepEqual(restored.ressignificarVault,f.state.ressignificarVault);assert.equal(restored.orbitVault,null);assert.doesNotMatch(json,/Crença confidencial|Título particular|teste-ficticio/);
 const opened=await V.open(restored.ressignificarVault,pass);assert.equal(opened.domain.cards.length,1);V.close(opened.token);
});
test('app restricts state to envelope, authenticates before replace and blocks exports during unsaved changes',()=>{
 const validate=src.slice(src.indexOf('function validateBackup('),src.indexOf('function validateNetReviews('));assert.match(validate,/ressignificarVault:x\.ressignificarVault==null\?null:globalThis\.OrbitarRessignificarVault\.validateEnvelope/);
 const imp=src.slice(src.indexOf('async function importBackup('),src.indexOf('function fileShortcut('));assert.ok(imp.indexOf('await preparePrivateImport(next)')<imp.indexOf('replaceOrbitarState(next,restoredSession)'));assert.match(imp,/não contém cofre de Ressignificar/);assert.match(imp,/await privateExclusive\(replace\)/);
 assert.match(src,/function checkPrivateBackup\(\)\{privateFileReady\(\)/);assert.match(src,/if\(ressignificarMounted\?\.isDirty\(\)\|\|ressignificarBridge\?\.isBusy\(\)\)/);assert.match(src,/closeRessignificarView\(\);\}const pageChanged/);
 assert.match(src,/getRessignificarBridge\(\).*formatDate/);const html=read('index.html'),sw=read('service-worker.js');for(const f of ['model','vault','store','bridge','help','ui','records-ui']){assert.ok(html.includes('src="ressignificar/'+f+'.js"'));assert.ok(sw.includes('./ressignificar/'+f+'.js'));}
 assert.doesNotMatch(read('ressignificar/records-ui.js'),/\b(?:localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*[.(]|state\.records|awardXP/);
});
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.hidden=false;this.disabled=false;this.value='';this._text='';this.classes=new Set();this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k),add:k=>this.classes.add(k),remove:k=>this.classes.delete(k)};}
 set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ');}
 appendChild(n){n.parent=this;this.children.push(n);return n;}replaceChildren(){this.children=[];this._text='';}setAttribute(k,v){this.attrs[k]=String(v);}addEventListener(k,v){this.listeners[k]=v;}focus(){this.focused=true;}click(){if(!this.disabled)this.listeners.click?.();}reportValidity(){return true;}requestSubmit(){this.listeners.submit?.({preventDefault(){}});}
 querySelectorAll(sel){const tags=sel.split(',');return this.children.flatMap(c=>[...(tags.includes(c.tagName)?[c]:[]),...c.querySelectorAll(sel)]);}
}
const find=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>find(c,p))],settle=async(handle)=>{for(let i=0;i<500&&handle.isBusy();i++)await new Promise(r=>setTimeout(r,10));assert.equal(handle.isBusy(),false);};
test('native editor creates, edits, archives, reactivates and deletes via real encrypted bridge; lock removes plaintext DOM',async()=>{
 const f=fixture(),ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const input=key=>find(root,n=>n.id==='rs-input-'+key)[0],button=label=>find(root,n=>n.tagName==='button'&&n.textContent===label)[0];
 input('passphrase').value=pass;input('passphraseRepeat').value=pass;button('Criar cofre').click();await settle(handle);
 assert.ok(f.bridge.isUnlocked());assert.equal(input('phrase'),undefined);button('Nova').click();assert.ok(input('phrase'));input('title').value='Ficha fictícia';input('phrase').value='Crença confidencial';input('context').value='Contexto fictício';input('conviction').value='0';input('phrase').listeners.input();assert.equal(handle.isDirty(),true);
 button('Salvar').click();await settle(handle);assert.equal(handle.isDirty(),false);assert.equal(f.bridge.snapshot().cards.length,1);assert.equal(f.bridge.snapshot().cards[0].conviction,0);assert.doesNotMatch(f.raw,/Crença confidencial|Ficha fictícia/);
 input('conviction').value='';input('conviction').listeners.input();button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].conviction,null);
 button('Arquivar').click();await settle(handle);assert.notEqual(f.bridge.snapshot().cards[0].archivedAt,null);button('Reativar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].archivedAt,null);
 button('Bloquear').click();assert.equal(f.bridge.isUnlocked(),false);assert.equal(input('phrase'),undefined);assert.doesNotMatch(root.textContent,/Ficha fictícia|Crença confidencial/);
 input('passphrase').value=pass;button('Desbloquear').click();await settle(handle);find(root,n=>n.id==='rs-card-'+f.bridge.snapshot().cards[0].id)[0].click();assert.equal(input('phrase').value,'Crença confidencial');
 button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards.length,0);handle.dispose();assert.equal(f.bridge.isUnlocked(),false);
});

test('Origem is available only for a saved belief; four independent responses and all guides are persisted inside the encrypted envelope',async()=>{
 const f=fixture(),ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 await f.bridge.initialize(pass);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const input=key=>find(root,n=>n.id==='rs-input-'+key)[0],state=key=>find(root,n=>n.id==='rs-origin-state-'+key)[0],button=label=>find(root,n=>n.tagName==='button'&&n.textContent===label)[0];
 const change=(key,v)=>{const el=state(key);el.value=v;el.listeners.change();},type=(key,v)=>{const el=input(key);el.value=v;el.listeners.input();};
 button('Nova').click();assert.equal(button('Origem').disabled,true);button('Origem').click();assert.equal(input('who'),undefined);
 type('title','Crença de teste');type('phrase','Ideia original fictícia');button('Salvar').click();await settle(handle);
 assert.equal(button('Origem').disabled,false);button('Origem').click();assert.equal(button('Origem').attrs['aria-pressed'],'true');
 assert.equal(find(root,n=>n.className==='rs-origin-question').length,4);
 for(const key of ['who','age','situation','intent']){
  assert.equal(state(key).value,'unanswered');assert.equal(input(key).value,'');
  const b=find(root,n=>n.attrs['data-rs-help']===key)[0];assert.ok(b,key);b.click();const card=find(root,n=>n.className==='rs-context-guide')[0];assert.equal(card.hidden,false);assert.match(card.textContent,/Exemplo fictício/);
 }
 assert.equal(find(root,n=>n.attrs['data-rs-help']==='originState').length,4);
 type('who','Talvez um professor de teste.');assert.equal(state('who').value,'answered');
 change('age','unknown');assert.equal(input('age').disabled,true);assert.equal(input('age').value,'');
 type('situation','Situação de exemplo em uma aula.');
 type('intent','Hipótese temporária que deve desaparecer do registro');change('intent','unknown');assert.equal(input('intent').value,'');change('intent','answered');assert.match(input('intent').value,/Hipótese temporária/);
 change('intent','unanswered');assert.equal(input('intent').value,'');
 const before=f.bridge.snapshot().cards[0];assert.equal(before.origin.who.state,'unanswered');assert.equal(handle.isDirty(),true);button('Salvar').click();await settle(handle);
 const saved=f.bridge.snapshot().cards[0];assert.equal(saved.id,before.id);assert.equal(saved.phrase,before.phrase);assert.equal(saved.createdAt,before.createdAt);assert.ok(saved.updatedAt>=before.updatedAt);
 assert.deepEqual(saved.origin,{who:{state:'answered',text:'Talvez um professor de teste.'},age:{state:'unknown',text:''},situation:{state:'answered',text:'Situação de exemplo em uma aula.'},intent:{state:'unanswered',text:''}});
 assert.deepEqual(saved.evidences,[]);assert.deepEqual(saved.sessions,[]);assert.deepEqual(saved.reviews,[]);assert.equal(handle.isDirty(),false);
 assert.doesNotMatch(f.raw,/professor de teste|Situação de exemplo|Hipótese temporária|Ideia original fictícia/);
 const envelope=f.state.ressignificarVault;const reopened=await V.open(envelope,pass);assert.deepEqual(reopened.domain.cards[0].origin,saved.origin);V.close(reopened.token);
 button('Bloquear').click();assert.equal(f.bridge.isUnlocked(),false);assert.equal(input('who'),undefined);assert.doesNotMatch(root.textContent,/professor de teste|Situação de exemplo/);
 input('passphrase').value=pass;button('Desbloquear').click();await settle(handle);
 find(root,n=>n.id==='rs-card-'+saved.id)[0].click();button('Origem').click();assert.equal(input('who').value,saved.origin.who.text);assert.equal(input('age').disabled,true);
 handle.dispose();
});

test('Origem drafts are isolated per card, confirmation preserves edits on canceled navigation, and save failure does not change the prior envelope',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(d=>{add(d);const c=M.createCard();c.title='Outra crença fictícia';c.phrase='Outro exemplo';d.cards.push(c);});
 let answer=false;const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>answer,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge),ids=f.bridge.snapshot().cards.map(c=>c.id);
 const button=label=>find(root,n=>n.tagName==='button'&&n.textContent===label)[0],input=key=>find(root,n=>n.id==='rs-input-'+key)[0],choose=id=>{if(input('phrase')||input('who'))button('Fichas').click();const entry=find(root,n=>n.id==='rs-card-'+id)[0];if(entry)entry.click();};
 choose(ids[0]);button('Origem').click();input('who').value='Resposta não salva';input('who').listeners.input();
 button('Crença').click();assert.equal(input('who').value,'Resposta não salva');assert.equal(handle.isDirty(),true);
 choose(ids[1]);assert.equal(find(root,n=>n.id==='rs-card-'+ids[1])[0],undefined);assert.equal(input('who').value,'Resposta não salva');
 const old=f.raw;f.setFail(true);button('Salvar').click();await settle(handle);assert.equal(f.raw,old);assert.equal(f.bridge.snapshot().cards[0].origin.who.state,'unanswered');assert.equal(input('who').value,'Resposta não salva');assert.equal(handle.isDirty(),true);
 f.setFail(false);answer=true;choose(ids[1]);button('Origem').click();assert.equal(input('who').value,'');assert.equal(handle.isDirty(),false);
 const state=find(root,n=>n.id==='rs-origin-state-intent')[0];state.value='answered';state.listeners.change();button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[1].origin.intent.state,'unanswered');assert.equal(handle.isDirty(),false);
 assert.equal(f.bridge.snapshot().cards[0].origin.who.text,'');handle.dispose();
});

test('limiting belief guidance and defense evidence save privately, reject future dates, edit and restore without duplicating records',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const button=label=>find(root,n=>n.tagName==='button'&&n.textContent===label)[0],input=key=>find(root,n=>n.id==='rs-input-'+key)[0];
 button('Nova').click();assert.match(root.textContent,/Não é um espaço para frases soltas, citações ou tarefas/);assert.match(root.textContent,/Crença limitante original/);assert.match(root.textContent,/Possíveis impactos na vida e nos objetivos/);
 assert.equal(button('Evidências').disabled,true);
 const before=f.bridge.snapshot().cards[0];button('Voltar').click();find(root,n=>n.id==='rs-card-'+before.id)[0].click();button('Evidências').click();
 const set=(key,value)=>{input(key).value=value;input(key).listeners.input();};
 set('fact','Concluí uma tarefa fictícia');set('factDate','9999-01-01');button('Salvar').click();await settle(handle);
 assert.equal(f.bridge.snapshot().cards[0].evidences.length,0);assert.match(root.textContent,/data válida/);
 set('factDate','2000-01-01');set('place','Lugar privado de teste');set('behavior','Dividi a tarefa');set('conditions','Pude pedir ajuda');button('Salvar').click();await settle(handle);
 const first=f.bridge.snapshot().cards[0].evidences[0];assert.equal(first.factDate,'2000-01-01');assert.equal(first.fact,'Concluí uma tarefa fictícia');assert.equal(first.place,'Lugar privado de teste');
 button('Adicionar').click();set('fact','Outro acontecimento fictício');button('Salvar').click();await settle(handle);
 assert.equal(f.bridge.snapshot().cards[0].evidences.length,2);assert.equal(f.bridge.snapshot().cards[0].evidences[1].factDate,null);
 const choice=find(root,n=>n.id==='rs-evidence-select')[0];choice.value=first.id;choice.listeners.change();assert.equal(input('fact').value,first.fact);
 set('fact','Concluí e revisei a tarefa fictícia');button('Salvar').click();await settle(handle);
 const after=f.bridge.snapshot().cards[0];assert.equal(after.evidences.length,2);assert.equal(after.evidences[0].recordedAt,first.recordedAt);assert.equal(after.evidences[0].id,first.id);assert.deepEqual(after.origin,before.origin);assert.equal(after.phrase,before.phrase);assert.deepEqual(after.sessions,before.sessions);
 assert.equal(f.state.records.length,1);assert.doesNotMatch(f.raw,/Lugar privado de teste|revisei a tarefa|Outro acontecimento/);
 handle.dispose();const restored=await V.open(f.state.ressignificarVault,pass);assert.equal(restored.domain.cards[0].evidences[0].fact,'Concluí e revisei a tarefa fictícia');V.close(restored.token);
});

test('evidence library is local, paginated, searchable, can open origins and copy or delete with confirmation',async()=>{
 const f=fixture();await f.bridge.initialize(pass);
 await f.bridge.update(d=>{
  for(let j=0;j<3;j++){
   const c=M.createCard(Date.now()-10000);c.title=['Estudo de inglês','Projetos pessoais','Ficha arquivada'][j];c.phrase='Crença fictícia '+j;
   for(let i=0;i<(j===0?4:1);i++){const e=M.createEvidence(Date.now()-5000+i+j*10);e.fact=j===0?'Relatório de teste '+i:'Outra evidência '+j;e.factDate='2000-01-01';e.place='Lugar privado';e.behavior='Ação de teste';e.conditions='Contexto privado';c.evidences.push(e);}
   c.updatedAt=Date.now();if(j===2)c.archivedAt=c.updatedAt;d.cards.push(c);
  }
 });
 let consent=true;const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>consent,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge),ids=f.bridge.snapshot().cards.map(c=>c.id);
 const buttons=label=>find(root,n=>n.tagName==='button'&&n.textContent===label),button=label=>buttons(label)[0],get=id=>find(root,n=>n.id===id)[0],entries=()=>find(root,n=>n.className==='rs-library-entry');
 button('Biblioteca').click();assert.equal(entries().length,3);assert.match(root.textContent,/6 evidência\(s\) encontrada\(s\)/);assert.match(entries()[0].textContent,/Ficha arquivada/);
 button('Próximo').click();assert.equal(entries().length,3);assert.match(root.textContent,/2 \/ 2/);assert.equal(button('Próximo').disabled,true);
 let search=get('rs-input-librarySearch');search.value='RELATORIO teste';search.listeners.input();assert.match(root.textContent,/4 evidência\(s\)/);assert.equal(entries().length,3);assert.match(root.textContent,/1 \/ 2/);
 let scope=get('rs-library-scope');scope.value=ids[2];scope.listeners.change();assert.equal(entries().length,0);assert.match(root.textContent,/Nenhuma evidência corresponde/);
 scope.value=ids[0];scope.listeners.change();let sort=get('rs-library-sort');sort.value='oldest';sort.listeners.change();assert.match(entries()[0].textContent,/Relatório de teste 0/);
 button('Abrir').click();assert.equal(get('rs-input-fact').value,'Relatório de teste 0');
 button('Biblioteca').click();let target=get('rs-library-target');assert.ok(!target.children.some(n=>n.value===ids[2]));target.value=ids[1];target.listeners.change();
 consent=false;button('Reutilizar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[1].evidences.length,1);
 consent=true;const original=f.bridge.snapshot().cards[0].evidences[0];button('Reutilizar').click();await settle(handle);
 const copied=f.bridge.snapshot().cards[1].evidences[1];assert.notEqual(copied.id,original.id);assert.equal(copied.fact,original.fact);assert.equal(copied.factDate,original.factDate);assert.equal(copied.link,null);
 button('Reutilizar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[1].evidences.length,2);assert.match(root.textContent,/já existe/);
 consent=false;button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].evidences.length,4);
 consent=true;f.setFail(true);button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].evidences.length,4);
 f.setFail(false);button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].evidences.length,3);assert.equal(f.bridge.snapshot().cards[1].evidences.length,2);assert.equal(f.bridge.snapshot().cards[1].evidences[1].fact,original.fact);
 assert.equal(f.state.records.length,1);assert.doesNotMatch(f.raw,/Relatório de teste|Lugar privado|Projetos pessoais/);
 button('Bloquear').click();assert.doesNotMatch(root.textContent,/Relatório|Estudo de inglês|Lugar privado/);assert.equal(get('rs-input-librarySearch'),undefined);
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);button('Biblioteca').click();assert.equal(get('rs-input-librarySearch').value,'');assert.equal(get('rs-library-scope').value,'');assert.equal(get('rs-library-target').value,'');assert.match(root.textContent,/6 evidência\(s\)/);
 handle.dispose();const restored=await V.open(f.state.ressignificarVault,pass);assert.equal(restored.domain.cards[1].evidences[1].id,copied.id);V.close(restored.token);
});

test('pure evidence library copy preserves source and rejects duplicate, archived or same destination; deletion leaves copies untouched',()=>{
 const domain=M.empty(),now=Date.now()-100;
 for(let i=0;i<3;i++){const c=M.createCard(now);c.title='Ficha '+i;c.phrase='Exemplo '+i;domain.cards.push(c);}
 const [a,b,c]=domain.cards;c.archivedAt=now;
 const e=M.createEvidence(now);e.fact='Café e relatório';e.link={page:'Fazer',recordId:'demo',occurrenceId:null};a.evidences.push(e);
 assert.equal(M.listEvidence(domain,{query:'cafe RELATORIO'}).length,1);
 assert.throws(()=>M.copyEvidence(domain,a.id,e.id,c.id,now),/ativa/);assert.throws(()=>M.copyEvidence(domain,a.id,e.id,a.id,now),/ativa/);
 const id=M.copyEvidence(domain,a.id,e.id,b.id,now);assert.equal(b.evidences[0].id,id);assert.equal(b.evidences[0].link,null);assert.equal(a.evidences[0].link.recordId,'demo');
 assert.throws(()=>M.copyEvidence(domain,a.id,e.id,b.id,now),/já existe/);
 M.removeEvidence(domain,a.id,e.id,now);assert.equal(a.evidences.length,0);assert.equal(b.evidences.length,1);assert.doesNotThrow(()=>M.validate(domain));
});

test('new workspace navigation keeps Fichas, Biblioteca and Percurso separate, with paginated cards, guarded drafts and safe return',async()=>{
 const f=fixture();await f.bridge.initialize(pass);
 await f.bridge.update(d=>{for(let i=0;i<7;i++){const c=M.createCard(Date.now()-1000+i);c.title='Crença de teste '+i;c.phrase='Texto privado '+i;if(i===0)c.archivedAt=c.updatedAt;d.cards.push(c);}});
 let consent=false;const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>consent,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const button=label=>find(root,n=>n.tagName==='button'&&n.textContent===label)[0],get=id=>find(root,n=>n.id===id)[0],cards=()=>find(root,n=>n.className==='rs-card-open');
 assert.equal(button('Fichas').attrs['aria-current'],'page');assert.equal(cards().length,4);assert.equal(get('rs-card-select'),undefined);assert.equal(get('rs-input-title'),undefined);
 button('Próximo').click();assert.equal(cards().length,3);assert.equal(button('Próximo').disabled,true);assert.match(root.textContent,/Arquivada/);
 cards()[0].click();assert.equal(get('rs-input-title').value,'Crença de teste 2');assert.equal(cards().length,0);assert.equal(button('Fichas').attrs['aria-current'],'page');
 get('rs-input-title').value='Alteração não gravada';get('rs-input-title').listeners.input();button('Biblioteca').click();assert.equal(get('rs-input-title').value,'Alteração não gravada');assert.equal(handle.isDirty(),true);
 button('Voltar').click();assert.equal(get('rs-input-title').value,'Alteração não gravada');
 consent=true;button('Voltar').click();assert.equal(cards().length,3);assert.equal(handle.isDirty(),false);assert.equal(f.bridge.snapshot().cards[2].title,'Crença de teste 2');
 button('Biblioteca').click();assert.equal(button('Biblioteca').attrs['aria-current'],'page');assert.equal(cards().length,0);assert.ok(get('rs-input-librarySearch'));
 button('Percurso').click();assert.equal(button('Percurso').attrs['aria-current'],'page');assert.equal(get('rs-input-librarySearch'),undefined);assert.match(root.textContent,/Percurso de apresentação/);assert.equal(find(root,n=>n.className==='rs-context-guide').length,1);
 button('Fichas').click();assert.equal(cards().length,3);button('Nova').click();assert.equal(get('rs-input-title').value,'');
 button('Cancelar').click();assert.equal(cards().length,3);
 button('Bloquear').click();assert.doesNotMatch(root.textContent,/Crença de teste|Texto privado/);assert.equal(button('Biblioteca'),undefined);
 button('Percurso').click();assert.match(root.textContent,/Percurso de apresentação/);button('Voltar').click();assert.ok(get('rs-input-passphrase'));
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);assert.equal(cards().length,4);assert.equal(button('Fichas').attrs['aria-current'],'page');handle.dispose();
});
