'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const M=require('../ressignificar/model.js'),B=require('../ressignificar/bridge.js'),V=require('../ressignificar/vault.js');
const pass='teste-ficticio-lago-nuvem-ponte',bad='outra-frase-ficticia-errada';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),src=read('app.js');
function fixture(game=false){let state={records:[{name:'Registro anterior'}],orbitVault:{encrypted:'orbit'},theme:'Original',...(game?{gameProfile:{enabled:true}}:{})},raw=JSON.stringify(state),baseline=raw,fail=false,blocked=false,can=true;
 const options={getState:()=>state,getBaseline:()=>baseline,readRaw:()=>raw,blocked:()=>blocked,canOperate:()=>can,save(){if(fail||raw!==baseline)return false;raw=JSON.stringify(state);baseline=raw;return true;}};
 if(game){const c=vm.createContext({});vm.runInContext(src.slice(src.indexOf('function gameCatalog('),src.indexOf('function gameSettingsWindow(')),c);options.rewardCompletions=c.rewardPrivateCompletions;}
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
test('app restricts state to envelope, validates before replace and blocks exports during unsaved changes',()=>{
 const validate=src.slice(src.indexOf('function validateBackup('),src.indexOf('function validateNetReviews('));assert.match(validate,/ressignificarVault:x\.ressignificarVault==null\?null:globalThis\.OrbitarRessignificarVault\.validateEnvelope/);
 const imp=src.slice(src.indexOf('async function importBackup('),src.indexOf('function fileShortcut('));assert.ok(imp.indexOf('await preparePrivateImport(next)')<imp.indexOf('replaceOrbitarState(next,restoredSession)'));assert.match(imp,/não contém cofre de Ressignificar/);assert.match(imp,/await privateExclusive\(replace\)/);
 assert.match(src,/function checkPrivateBackup\(\)\{privateFileReady\(\)/);assert.match(src,/if\(ressignificarMounted\?\.isDirty\(\)\|\|ressignificarBridge\?\.isBusy\(\)\)/);assert.match(src,/closeRessignificarView\(\);\}if\(typeof ressignificarDiaryClose===\x27function\x27\)closeRessignificarView\(\);const pageChanged/);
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
test('Ferramentas dialog associates and removes references using real encrypted bridge, guards drafts and passes only external IDs on launch',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);
 class DialogNode extends Node{showModal(){this.open=true;}close(){this.open=false;}remove(){const n=this.parent;if(n)n.children=n.children.filter(x=>x!==this);}removeAttribute(k){delete this.attrs[k];}}
 const ref={tool:'Memorizadora',containerId:'deck-test',itemId:'card-test'},calls=[],notices=[];
 const ctx=vm.createContext({document:{createElement:t=>new DialogNode(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new DialogNode('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge,{listTools:()=>[{ref,label:'Cartão fictício'}],openTool:req=>{calls.push(JSON.parse(JSON.stringify(req)));return false;},onNotice:t=>notices.push(t)});
 const card=f.bridge.snapshot().cards[0],button=label=>find(root,n=>n.tagName==='button'&&n.textContent===label)[0],input=key=>find(root,n=>n.id==='rs-input-'+key)[0];
 find(root,n=>n.id==='rs-card-'+card.id)[0].click();input('phrase').value='Rascunho';input('phrase').listeners.input();button('Ferramentas').click();assert.match(notices.at(-1),/Salve ou cancele/);assert.equal(find(root,n=>n.className==='rs-context-guide rs-tools-dialog').length,0);
 button('Cancelar').click();button('Ferramentas').click();
 const dialog=find(root,n=>n.className==='rs-context-guide rs-tools-dialog')[0],selects=find(dialog,n=>n.tagName==='select');
 assert.equal(dialog.open,true);selects[0].value='Memorizadora';selects[0].listeners.change();selects[1].value='0';selects[1].listeners.change();
 button('Relacionar').click();await settle(handle);assert.deepEqual(f.bridge.snapshot().cards[0].toolLinks,[ref]);assert.doesNotMatch(f.raw,/deck-test|card-test/);
 button('Ir para').click();assert.deepEqual(calls,[{tool:'Memorizadora',mode:'open',ref}]);
 button('Desvincular').click();await settle(handle);assert.deepEqual(f.bridge.snapshot().cards[0].toolLinks,[]);
 handle.dispose();
});

test('Sessão controla a reflexão real, e Ir para exige desbloqueio antes de abrir a ficha correta',async()=>{
 const f=fixture(true);await f.bridge.initialize(pass);await f.bridge.update(add);const id=f.bridge.snapshot().cards[0].id;
 class DialogNode extends Node{showModal(){this.open=true;}close(){this.open=false;}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}removeAttribute(k){delete this.attrs[k];}}
 const ctx=vm.createContext({document:{createElement:t=>new DialogNode(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});
 for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new DialogNode('main'),notices=[];let handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge,{onNotice:t=>notices.push(t)});
 const button=label=>find(root,n=>n.tagName==='button'&&n.textContent===label)[0];
 const input=key=>find(root,n=>n.id==='rs-input-'+key)[0];
 assert.equal(handle.openOrbital(id),true);assert.equal(input('phrase').value,'Crença confidencial fictícia');
 button('Sessão').click();button('Iniciar').click();await settle(handle);assert.equal(f.state.ressignificarOrbital.items[0].status,'running');
 button('Pausar').click();await settle(handle);assert.equal(f.state.ressignificarOrbital.items[0].status,'paused');
 handle.dispose();assert.equal(f.bridge.isUnlocked(),false);assert.doesNotMatch(root.textContent,/Crença confidencial/);
 handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge,{initialCardId:id,onNotice:t=>notices.push(t)});
 assert.equal(input('phrase'),undefined);assert.equal(button('Concluir'),undefined);
 input('passphrase').value=pass;button('Desbloquear').click();await settle(handle);
 assert.equal(input('phrase').value,'Crença confidencial fictícia');assert.ok(button('Retomar'));
 button('Retomar').click();await settle(handle);assert.equal(f.state.ressignificarOrbital.items[0].status,'running');
 button('Concluir').click();await settle(handle);assert.equal(f.state.ressignificarOrbital.items[0].status,'done');
 assert.equal(f.state.gameProfile.xp,1);assert.match(notices.at(-1),/\+1 XP/);assert.equal(f.bridge.snapshot().cards[0].sessions.length,1);assert.deepEqual(f.bridge.snapshot().cards[0].sessions[0].intervals,[]);
 handle.dispose();
});

test('private tag selector creates directly, confirms draft association, library filter and settings reset preserve encrypted records',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);const id=f.bridge.snapshot().cards[0].id;
 class DialogNode extends Node{showModal(){this.open=true;}close(){this.open=false;}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}removeAttribute(k){delete this.attrs[k];}}
 const ctx=vm.createContext({document:{createElement:t=>new DialogNode(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});
 for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new DialogNode('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const button=(label,scope=root)=>find(scope,n=>n.tagName==='button'&&n.textContent===label)[0];
 const input=key=>find(root,n=>n.id==='rs-input-'+key)[0],dialog=cls=>find(root,n=>n.className==='rs-context-guide '+cls)[0];
 find(root,n=>n.id==='rs-card-'+id)[0].click();
 input('phrase').value='Rascunho preservado';input('phrase').listeners.input();button('Etiquetas (0)').click();
 let modal=dialog('rs-tags-dialog');button('Adicionar',modal).click();input('privateTagName').value='Etiqueta confidencial';button('Salvar',modal).click();await settle(handle);
 assert.equal(f.bridge.snapshot().privateTags[0].name,'Etiqueta confidencial');const tag=f.bridge.snapshot().privateTags[0].id;
 assert.deepEqual(f.bridge.snapshot().cards[0].tagIds,[]);assert.equal(input('phrase').value,'Rascunho preservado');
 button('Confirmar',modal).click();assert.ok(button('Etiquetas (1)'));assert.ok(handle.isDirty());assert.deepEqual(f.bridge.snapshot().cards[0].tagIds,[]);
 button('Salvar').click();await settle(handle);assert.deepEqual(f.bridge.snapshot().cards[0].tagIds,[tag]);assert.equal(f.bridge.snapshot().cards[0].phrase,'Rascunho preservado');
 assert.doesNotMatch(f.raw,/Etiqueta confidencial|Rascunho preservado/);
 button('Voltar').click();button('Filtros').click();const filter=find(root,n=>n.id==='rs-card-tag')[0];filter.value=tag;filter.listeners.change();assert.ok(find(root,n=>n.id==='rs-card-'+id)[0]);
 filter.value='@untagged';filter.listeners.change();assert.equal(find(root,n=>n.id==='rs-card-'+id)[0],undefined);
 button('Fechar filtros',dialog('rs-filters-dialog'))?.click();const x=find(root,n=>n.attrs['aria-label']==='Fechar filtros')[0];if(x)x.click();
 button('Configurações').click();modal=dialog('rs-settings-dialog');const reminders=find(modal,n=>n.id==='rs-pref-reminders')[0],lead=find(modal,n=>n.id==='rs-pref-reminderLead')[0];reminders.checked=true;reminders.listeners.change();lead.value='30';button('Salvar',modal).click();await settle(handle);assert.equal(f.bridge.snapshot().preferences.reminderLead,30);assert.equal(f.state.ressignificarOrbital.reminderLead,30);
 button('Configurações').click();modal=dialog('rs-settings-dialog');button('Redefinir',modal).click();await settle(handle);assert.deepEqual(f.bridge.snapshot().preferences,M.defaultPreferences());assert.deepEqual(f.bridge.snapshot().cards[0].tagIds,[tag]);
 button('Etiquetas').click();modal=dialog('rs-tags-dialog');button('Excluir',modal).click();await settle(handle);assert.deepEqual(f.bridge.snapshot().cards[0].tagIds,[]);assert.equal(f.bridge.snapshot().privateTags.length,0);button('Fechar',modal).click();
 handle.dispose();assert.doesNotMatch(root.textContent,/Etiqueta confidencial|Rascunho preservado/);
});

test('native editor creates, edits, archives, reactivates and deletes via real encrypted bridge; lock removes plaintext DOM',async()=>{
 const f=fixture(),ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const input=key=>find(root,n=>n.id==='rs-input-'+key)[0],button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0];
 const mode=find(root,n=>n.id==='rs-use-passphrase')[0];mode.checked=true;mode.listeners.change();input('passphrase').value=pass;input('passphraseRepeat').value=pass;button('Criar cofre').click();await settle(handle);
 assert.ok(f.bridge.isUnlocked());assert.equal(input('phrase'),undefined);button('Nova').click();assert.ok(input('phrase'));input('title').value='Ficha fictícia';input('phrase').value='Crença confidencial';input('context').value='Contexto fictício';const useConviction=find(root,n=>n.id==='rs-use-conviction')[0];useConviction.checked=true;useConviction.listeners.change();input('conviction').value='0';input('conviction').listeners.input();input('phrase').listeners.input();assert.equal(handle.isDirty(),true);
 button('Salvar').click();await settle(handle);assert.equal(handle.isDirty(),false);assert.equal(f.bridge.snapshot().cards.length,1);assert.equal(f.bridge.snapshot().cards[0].conviction,0);assert.doesNotMatch(f.raw,/Crença confidencial|Ficha fictícia/);
 const unset=find(root,n=>n.id==='rs-use-conviction')[0];unset.checked=false;unset.listeners.change();button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].conviction,null);
 button('Arquivar').click();await settle(handle);assert.notEqual(f.bridge.snapshot().cards[0].archivedAt,null);button('Reativar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].archivedAt,null);
 button('Bloquear').click();assert.equal(f.bridge.isUnlocked(),false);assert.equal(input('phrase'),undefined);assert.doesNotMatch(root.textContent,/Ficha fictícia|Crença confidencial/);
 input('passphrase').value=pass;button('Desbloquear').click();await settle(handle);find(root,n=>n.id==='rs-card-'+f.bridge.snapshot().cards[0].id)[0].click();assert.equal(input('phrase').value,'Crença confidencial');
 button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards.length,0);handle.dispose();assert.equal(f.bridge.isUnlocked(),false);
});

test('Origem is available only for a saved belief; four independent responses and all guides are persisted inside the encrypted envelope',async()=>{
 const f=fixture(),ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 await f.bridge.initialize(pass);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const input=key=>find(root,n=>n.id==='rs-input-'+key)[0],state=key=>find(root,n=>n.id==='rs-origin-state-'+key)[0],button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0];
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
 const button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],input=key=>find(root,n=>n.id==='rs-input-'+key)[0],choose=id=>{if(input('phrase')||input('who'))button('Biblioteca').click();const entry=find(root,n=>n.id==='rs-card-'+id)[0];if(entry)entry.click();};
 choose(ids[0]);button('Origem').click();input('who').value='Resposta não salva';input('who').listeners.input();
 button('Crença').click();assert.equal(input('who').value,'Resposta não salva');assert.equal(handle.isDirty(),true);
 choose(ids[1]);assert.equal(find(root,n=>n.id==='rs-card-'+ids[1]).length,0);assert.equal(input('who').value,'Resposta não salva');
 const old=f.raw;f.setFail(true);button('Salvar').click();await settle(handle);assert.equal(f.raw,old);assert.equal(f.bridge.snapshot().cards[0].origin.who.state,'unanswered');assert.equal(input('who').value,'Resposta não salva');assert.equal(handle.isDirty(),true);
 f.setFail(false);answer=true;choose(ids[1]);button('Origem').click();assert.equal(input('who').value,'');assert.equal(handle.isDirty(),false);
 const state=find(root,n=>n.id==='rs-origin-state-intent')[0];state.value='answered';state.listeners.change();button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[1].origin.intent.state,'unanswered');assert.equal(handle.isDirty(),false);
 assert.equal(f.bridge.snapshot().cards[0].origin.who.text,'');handle.dispose();
});

test('limiting belief guidance and defense evidence save privately, reject future dates, edit and restore without duplicating records',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],input=key=>find(root,n=>n.id==='rs-input-'+key)[0];
 button('Nova').click();assert.doesNotMatch(root.textContent,/Não é um espaço para frases soltas, citações ou tarefas/);const guides=find(root,n=>n.attrs['data-rs-help']==='crença');assert.equal(guides.length,1);const beliefGuide=guides[0];assert.equal(beliefGuide.parent.children[0].textContent,'Crença');const header=find(root,n=>n.className==='rs-editor-heading')[0];assert.equal(find(header,n=>n.attrs['data-rs-help']==='crença').length,0);beliefGuide.click();assert.match(root.textContent,/Não é um espaço para frases soltas, citações ou tarefas/);beliefGuide.click();assert.match(root.textContent,/Crença limitante original/);assert.match(root.textContent,/Possíveis impactos na vida e nos objetivos/);
 assert.equal(button('Evidências').disabled,true);
 const before=f.bridge.snapshot().cards[0];button('Voltar').click();find(root,n=>n.id==='rs-card-'+before.id)[0].click();const savedHeader=find(root,n=>n.className==='rs-editor-heading')[0];assert.equal(find(savedHeader,n=>n.attrs['data-rs-help']==='crença').length,0);assert.equal(find(root,n=>n.attrs['data-rs-help']==='crença').length,1);button('Evidências').click();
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
 button('Evidências').click();assert.equal(entries().length,3);assert.match(root.textContent,/6 evidência\(s\) encontrada\(s\)/);assert.match(entries()[0].textContent,/Ficha arquivada/);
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
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);button('Evidências').click();assert.equal(get('rs-input-librarySearch').value,'');assert.equal(get('rs-library-scope').value,'');assert.equal(get('rs-library-target').value,'');assert.match(root.textContent,/6 evidência\(s\)/);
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

test('Biblioteca is the initial and return view, Nova opens a blank full-width editor, preserving guarded drafts and independent library searches',async()=>{
 const f=fixture();await f.bridge.initialize(pass);
 await f.bridge.update(d=>{for(let i=0;i<7;i++){const c=M.createCard(Date.now()-1000+i);c.title='Crença de teste '+i;c.phrase='Texto privado '+i;if(i===0)c.archivedAt=c.updatedAt;d.cards.push(c);}});
 let consent=false;const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>consent,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],get=id=>find(root,n=>n.id===id)[0],cards=()=>find(root,n=>n.className==='rs-card-open');
 assert.equal(button('Fichas'),undefined);assert.equal(button('Biblioteca').attrs['aria-current'],'page');assert.equal(button('Crenças').attrs['aria-pressed'],'true');assert.equal(cards().length,6);assert.equal(get('rs-input-title'),undefined);
 button('Próximo').click();assert.equal(cards().length,1);assert.equal(button('Próximo').disabled,true);assert.match(root.textContent,/Arquivada/);
 cards()[0].click();assert.equal(get('rs-input-title').value,'Crença de teste 0');assert.equal(cards().length,0);assert.equal(find(root,n=>n.className==='rs-side-panel').length,0);
 get('rs-input-title').value='Alteração não gravada';get('rs-input-title').listeners.input();button('Biblioteca').click();assert.equal(get('rs-input-title').value,'Alteração não gravada');assert.equal(handle.isDirty(),true);
 button('Nova').click();assert.equal(get('rs-input-title').value,'Alteração não gravada');button('Voltar').click();assert.equal(get('rs-input-title').value,'Alteração não gravada');
 consent=true;button('Voltar').click();assert.equal(cards().length,1);assert.equal(handle.isDirty(),false);assert.equal(f.bridge.snapshot().cards[0].title,'Crença de teste 0');
 get('rs-input-cardSearch').value='teste 4';get('rs-input-cardSearch').listeners.input();assert.equal(cards().length,1);
 button('Evidências').click();assert.equal(cards().length,0);assert.ok(get('rs-input-librarySearch'));get('rs-input-librarySearch').value='fato';get('rs-input-librarySearch').listeners.input();
 button('Crenças').click();assert.equal(get('rs-input-cardSearch').value,'teste 4');assert.equal(cards().length,1);button('Evidências').click();assert.equal(get('rs-input-librarySearch').value,'fato');
 button('Percurso').click();assert.equal(button('Percurso').attrs['aria-current'],'page');assert.equal(get('rs-input-librarySearch'),undefined);assert.match(root.textContent,/Percurso de apresentação/);assert.equal(find(root,n=>n.className==='rs-context-guide').length,1);
 button('Biblioteca').click();assert.equal(get('rs-input-librarySearch').value,'fato');button('Nova').click();assert.equal(get('rs-input-title').value,'');assert.equal(button('Nova').attrs['aria-current'],'page');assert.equal(find(root,n=>n.className==='rs-card-open').length,0);
 button('Cancelar').click();assert.equal(get('rs-input-librarySearch').value,'fato');
 button('Bloquear').click();assert.doesNotMatch(root.textContent,/Crença de teste|Texto privado/);assert.equal(button('Biblioteca'),undefined);
 button('Percurso').click();assert.match(root.textContent,/Percurso de apresentação/);button('Voltar').click();assert.ok(get('rs-input-passphrase'));
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);assert.equal(cards().length,6);assert.equal(button('Biblioteca').attrs['aria-current'],'page');assert.equal(button('Crenças').attrs['aria-pressed'],'true');assert.equal(get('rs-input-cardSearch').value,'');handle.dispose();
});

test('Library belief management searches private content accent-insensitively, filters active and archived, sorts, and mutates only explicitly selected cards',async()=>{
 const f=fixture();await f.bridge.initialize(pass);
 await f.bridge.update(d=>{
  for(const [i,title,phrase,context,archived] of [[0,'Zelo','Quero examinar uma crença','Rotina de inglês',false],[1,'Álgebra','Não consigo matemática','Prova de cálculo',false],[2,'Disciplina','Nunca termino o que começo','Projetos pessoais',true],[3,'Bicicleta','Não consigo aprender','Exercício',false],[4,'Curso','Não consigo fazer um relatório','Cálculo e inglês',false]]){
   const c=M.createCard(Date.now()-2000+i);c.title=title;c.phrase=phrase;c.context=context;c.consequences='Possível impacto '+i;
   if(archived)c.archivedAt=c.updatedAt;d.cards.push(c);
  }
 });
 let consent=false;const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>consent,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge),ids=f.bridge.snapshot().cards.map(c=>c.id);
 const get=id=>find(root,n=>n.id===id)[0],button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],cards=()=>find(root,n=>n.className==='rs-card-open');
 const search=()=>get('rs-input-cardSearch'),status=()=>get('rs-card-status'),sort=()=>get('rs-card-sort');
 const setSearch=value=>{const el=search();el.value=value;el.listeners.input();},set=(input,value)=>{const el=input();el.value=value;el.listeners.change();};
 assert.equal(cards().length,5);assert.match(find(root,n=>n.attrs['aria-label']?.includes('5 de 5 crença'))[0].attrs['aria-label'],/5 de 5 crença/);
 setSearch('CALCULO ingles');assert.deepEqual(cards().map(c=>find(c,n=>n.className==='rs-card-title')[0].textContent),['Curso']);assert.equal(handle.isDirty(),false);
 const raw=f.raw;setSearch('disciplina');assert.equal(cards().length,1);button('Filtros').click();set(status,'active');assert.equal(cards().length,0);set(status,'archived');assert.equal(cards().length,1);assert.equal(f.raw,raw);
 button('Fechar filtros').click();cards()[0].click();button('Reativar').click();await settle(handle);assert.equal(cards().length,0);assert.equal(f.bridge.snapshot().cards[2].archivedAt,null);
 button('Voltar').click();button('Filtros').click();button('Limpar').click();assert.equal(search().value,'');assert.equal(status().value,'all');assert.equal(sort().value,'newest');set(sort,'alphabetical');assert.deepEqual(cards().map(c=>find(c,n=>n.className==='rs-card-title')[0].textContent),['Álgebra','Bicicleta','Curso','Disciplina','Zelo']);button('Fechar filtros').click();
 setSearch('Zelo');assert.equal(cards().length,1);cards()[0].click();button('Arquivar').click();await settle(handle);assert.notEqual(f.bridge.snapshot().cards[0].archivedAt,null);
 button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards.length,5);
 consent=true;f.setFail(true);button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards.length,5);assert.match(root.textContent,/Não foi possível/);
 f.setFail(false);button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards.length,4);assert.equal(f.bridge.snapshot().cards.some(c=>c.id===ids[0]),false);
 setSearch('cálculo');set(status,'active');set(sort,'oldest');assert.equal(cards().length,2);
 cards()[0].click();assert.ok(get('rs-input-title'));assert.equal(search(),undefined);button('Voltar').click();assert.equal(search().value,'cálculo');assert.equal(status().value,'active');assert.equal(sort().value,'oldest');
 button('Bloquear').click();assert.equal(search(),undefined);assert.doesNotMatch(root.textContent,/Cálculo e inglês|Disciplina|Álgebra/);
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);assert.equal(search().value,'');assert.equal(status().value,'all');assert.equal(sort().value,'newest');assert.equal(cards().length,4);assert.doesNotMatch(f.raw,/Cálculo e inglês|Não consigo matemática/);
 handle.dispose();
});

test('floating help never changes a private draft and is explicitly closed before workspace lock or disposal',async()=>{
 const f=fixture();await f.bridge.initialize(pass);
 const ctx=vm.createContext({document:{createElement:t=>{const n=new Node(t);if(t==='dialog'){n.showModal=()=>{n.open=true};n.close=()=>{n.open=false;n.listeners.close?.()}}return n;}},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],input=key=>find(root,n=>n.id==='rs-input-'+key)[0];
 button('Nova').click();input('phrase').value='Rascunho privado de teste';input('phrase').listeners.input();const raw=f.raw;
 const toggle=find(root,n=>n.attrs['data-rs-help']==='phrase')[0],dialog=find(root,n=>n.className==='rs-context-guide')[0];toggle.click();assert.equal(dialog.open,true);assert.equal(handle.isDirty(),true);
 button('×').click();assert.equal(dialog.open,false);assert.equal(input('phrase').value,'Rascunho privado de teste');assert.equal(f.raw,raw);assert.equal(handle.isDirty(),true);
 toggle.click();assert.equal(dialog.open,true);handle.lock({force:true});assert.equal(dialog.open,false);assert.equal(dialog.hidden,true);assert.equal(toggle.attrs['aria-expanded'],'false');assert.doesNotMatch(root.textContent,/Rascunho privado/);assert.equal(f.raw,raw);
 handle.dispose();
});

test('adaptive pages retain the original input nodes, reveal invalid fields and restore capacity on resize',async()=>{
 const f=fixture();await f.bridge.initialize(pass);
 await f.bridge.update(d=>{for(let i=0;i<7;i++){const c=M.createCard();c.title='Ficha '+i;c.phrase='Crença fictícia '+i;d.cards.push(c);}});
 let resize,detached=false,host,doc;
 class LayoutNode extends Node{
  constructor(t){super(t);this.style={};}
  contains(n){return n===this||this.children.some(c=>c.contains(n));}
  focus(){super.focus();doc.activeElement=this;}
  get clientWidth(){return 840;}
  get clientHeight(){return this===host?host.height:0;}
  getBoundingClientRect(){
   if(this.hidden)return {top:0,height:0};
   if(this===host)return {top:0,height:host.height};
   if(this.className==='rs-intro rs-records'){
    const editor=find(this,n=>n.className?.includes('rs-edit-grid'))[0];
    const list=find(this,n=>n.className==='rs-card-list'||n.className==='rs-library-list')[0];
    return {top:35,height:editor?250+editor.getBoundingClientRect().height:170+(list?.getBoundingClientRect().height||0)};
   }
   if(this.className==='rs-library-content'){const list=find(this,n=>n.className==='rs-card-list')[0];return {top:35,height:170+(list?.getBoundingClientRect().height||0)};}
   if(this.className==='rs-editor-panel'){const grid=find(this,n=>n.className?.includes('rs-edit-grid'))[0];return {top:35,height:250+(grid?.getBoundingClientRect().height||0)};}
   if(this.className?.includes('rs-edit-grid')){let rows=0,half=false;for(const field of this.children.filter(c=>!c.hidden)){if(field.classes.has('rs-wide')){if(half){rows++;half=false;}rows++;}else if(half){rows++;half=false;}else half=true;}return {top:0,height:(rows+Number(half))*80};}
   if(this.className==='rs-card-list'||this.className==='rs-library-list')return {top:0,height:this.children.length*55};
   return {top:0,height:this.className==='rs-card-list-row'||this.className==='rs-library-entry'?55:80};
  }
 }
 doc={createElement:t=>new LayoutNode(t),activeElement:null};
 const ctx=vm.createContext({document:doc,confirm:()=>true,OrbitarRessignificarModel:M,Date,getComputedStyle:()=>({paddingBottom:'0',rowGap:'6'}),ResizeObserver:class{constructor(fn){resize=fn}observe(){}disconnect(){detached=true}}});
 for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 host=new LayoutNode('main');host.height=350;const handle=ctx.OrbitarRessignificarRecordsUI.mount(host,f.bridge);
 const rows=()=>find(host,n=>n.className==='rs-card-list-row');
 const button=label=>find(host,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0];
 const input=key=>find(host,n=>n.id==='rs-input-'+key)[0];
 const stepNext=()=>find(find(host,n=>n.className==='rs-editor-pager rs-library-pager')[0],n=>n.attrs['aria-label']==='Próximo')[0];
 assert.equal(rows().length,2);button('Próximo').click();assert.equal(rows().length,2);
 host.height=850;resize();assert.equal(rows().length,6);
 button('Nova').click();const title=input('title'),phrase=input('phrase'),effect=input('effect');
 host.height=405;resize();assert.equal(title.parent.hidden,false);assert.equal(phrase.parent.hidden,true);
 title.value='Nova ficha';title.listeners.input();stepNext().click();assert.equal(phrase.parent.hidden,false);
 phrase.value='Crença fictícia completa';phrase.listeners.input();while(effect.parent.hidden&&!stepNext().disabled)stepNext().click();assert.equal(effect.parent.hidden,false);
 effect.value='Impacto fictício';effect.listeners.input();
 assert.equal(handle.isDirty(),true);host.height=850;resize();
 assert.equal(input('title'),title);assert.equal(input('phrase'),phrase);assert.equal(input('effect'),effect);
 assert.equal(title.parent.hidden,true);assert.equal(effect.parent.hidden,false);assert.equal(effect.value,'Impacto fictício');
 host.height=405;resize();phrase.value='';phrase.listeners.input();button('Salvar').click();assert.equal(phrase.parent.hidden,false);assert.equal(handle.isDirty(),true);
 phrase.value='Crença fictícia completa';phrase.listeners.input();button('Salvar').click();await settle(handle);
 assert.equal(f.bridge.snapshot().cards.length,8);const card=f.bridge.snapshot().cards.find(c=>c.title==='Nova ficha');assert.equal(card.consequences,'Impacto fictício');assert.doesNotMatch(f.raw,/Impacto fictício/);
 handle.dispose();assert.equal(detached,true);
});

test('original belief reader is separate and clears its private content when closed or locked',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(d=>{const c=M.createCard();c.title='Teste';c.phrase='0123456789'.repeat(90);d.cards.push(c);});
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0];
 find(root,n=>n.className==='rs-card-open')[0].click();button('Origem').click();
 const reader=find(root,n=>n.className==='rs-context-guide rs-private-reference')[0];
 const content=find(reader,n=>n.className==='rs-reference-text')[0];
 assert.equal(reader.hidden,true);assert.equal(content.textContent,'');
 button('Consultar crença limitante original').click();assert.equal(reader.hidden,false);assert.equal(content.textContent.length,300);
 const next=find(reader,n=>n.tagName==='button'&&n.textContent==='Próximo')[0];next.click();assert.match(reader.textContent,/2 \/ 3/);
 find(reader,n=>n.attrs['aria-label']==='Fechar crença original')[0].click();assert.equal(reader.hidden,true);assert.equal(content.textContent,'');
 button('Consultar crença limitante original').click();handle.lock({force:true});assert.equal(find(root,n=>n.className==='rs-reference-text').length,0);
 assert.doesNotMatch(root.textContent,/01234567890123456789/);
});

test('full-width editor preserves fixed semantic groups, tabs and optional conviction',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(d=>{add(d);});
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const host=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(host,f.bridge,{formatDay:()=> '23/12/2026'});
 const get=id=>find(host,n=>n.id===id)[0],byClass=c=>find(host,n=>n.className===c)[0],button=label=>find(host,n=>n.tagName==='button'&&n.textContent===label)[0];
 byClass('rs-card-open').click();
 assert.equal(byClass('rs-side-panel'),undefined);assert.ok(byClass('rs-editor-panel'));assert.equal(byClass('rs-card-open'),undefined);
 assert.match(byClass('rs-editor-name').textContent,/23\/12\/2026/);
 assert.match(byClass('rs-section-bar').textContent,/Identificar a crença limitante/);
 assert.equal(get('rs-input-title').parent.hidden,false);assert.equal(get('rs-input-context').parent.hidden,true);
 assert.equal(button('Reinterpretação').disabled,false);assert.equal(button('Experiências').disabled,false);assert.equal(button('Evolução').disabled,false);
 assert.equal(get('rs-use-conviction').checked,true);assert.equal(get('rs-input-conviction').value,0);
 const next=()=>find(byClass('rs-editor-pager rs-library-pager'),n=>n.attrs['aria-label']==='Próximo')[0];
 next().click();assert.match(byClass('rs-section-bar').textContent,/Contextualizar/);assert.equal(get('rs-input-context').parent.hidden,false);
 get('rs-input-context').value='Contexto do segundo grupo';get('rs-input-context').listeners.input();button('Salvar').click();await settle(handle);
 assert.equal(f.bridge.snapshot().cards[0].context,'Contexto do segundo grupo');assert.match(byClass('rs-section-bar').textContent,/Contextualizar/);
 button('Origem').click();assert.match(byClass('rs-section-bar').textContent,/Rastrear a origem/);
 button('Evidências').click();assert.match(byClass('rs-section-bar').textContent,/Testemunha de defesa/);assert.equal(get('rs-input-behavior').parent.hidden,true);
 next().click();assert.match(byClass('rs-section-bar').textContent,/Detalhes e condições/);assert.equal(get('rs-input-behavior').parent.hidden,false);
 assert.deepEqual(f.bridge.snapshot().cards[0].sessions,[]);assert.equal(f.state.records.length,1);handle.dispose();assert.doesNotMatch(host.textContent,/Contexto do segundo grupo/);
});

test('reinterpretation appends encrypted versions, keeps the original, opens paginated historical text without discarding a draft',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);
 let consent=false;const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>consent,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const host=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(host,f.bridge);
 const get=id=>find(host,n=>n.id===id)[0],byClass=c=>find(host,n=>n.className===c)[0],button=label=>find(host,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],set=(id,value)=>{const input=get(id);input.value=value;input.listeners.input();};
 button('Nova').click();assert.equal(button('Reinterpretação').disabled,true);button('Cancelar').click();byClass('rs-card-open').click();
 const original=f.bridge.snapshot().cards[0];button('Reinterpretação').click();
 assert.match(byClass('rs-section-bar').textContent,/Do rótulo ao contexto/);assert.match(byClass('rs-original-excerpt').textContent,/Crença confidencial fictícia/);assert.equal(button('Histórico (0)').disabled,true);
 set('rs-input-revised','   ');button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].interpretations.length,0);
 set('rs-input-revised','Episódio fictício contextualizado');set('rs-input-note','Observação privada inicial');button('Salvar').click();await settle(handle);
 const first=f.bridge.snapshot().cards[0].interpretations[0];assert.equal(first.previousId,null);assert.equal(first.note,'Observação privada inicial');assert.equal(first.description,'Episódio fictício contextualizado');
 const committed=f.raw;button('Salvar').click();await settle(handle);assert.equal(f.raw,committed);assert.equal(f.bridge.snapshot().cards[0].interpretations.length,1);
 set('rs-input-revised','Nova descrição contextualizada');set('rs-input-note','Novas circunstâncias');
 f.setFail(true);button('Salvar').click();await settle(handle);assert.equal(f.raw,committed);assert.equal(handle.isDirty(),true);
 f.setFail(false);button('Salvar').click();await settle(handle);
 const after=f.bridge.snapshot().cards[0];assert.equal(after.interpretations.length,2);assert.deepEqual(after.interpretations[0],first);assert.equal(after.interpretations[1].previousId,first.id);assert.equal(after.phrase,original.phrase);assert.deepEqual(after.origin,original.origin);assert.deepEqual(after.evidences,original.evidences);assert.deepEqual(after.sessions,[]);assert.equal(f.state.records.length,1);
 set('rs-input-revised','Rascunho privado não salvo');button('Histórico (2)').click();
 const dialog=byClass('rs-context-guide rs-interpret-history');assert.equal(dialog.hidden,false);
 const version=get('rs-interpret-version');version.value='0';version.listeners.change();assert.equal(byClass('rs-history-text').textContent,first.description);find(dialog,n=>n.tagName==='button'&&n.textContent==='Próximo')[0].click();assert.equal(byClass('rs-history-text').textContent,first.note);
 button('Fechar histórico de reinterpretações').click();assert.equal(dialog.hidden,true);assert.equal(byClass('rs-history-text').textContent,'');assert.equal(get('rs-input-revised').value,'Rascunho privado não salvo');
 button('Crença').click();assert.equal(get('rs-input-revised').value,'Rascunho privado não salvo');assert.equal(handle.isDirty(),true);
 consent=true;button('Bloquear').click();assert.doesNotMatch(host.textContent,/Rascunho privado|Observação privada|Episódio fictício/);
 assert.doesNotMatch(f.raw,/Nova descrição|Observação privada|Rascunho privado/);
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);byClass('rs-card-open').click();button('Reinterpretação').click();
 assert.equal(get('rs-input-revised').value,'Nova descrição contextualizada');assert.equal(get('rs-input-note').value,'Novas circunstâncias');assert.equal(f.bridge.snapshot().cards[0].interpretations.length,2);
 handle.dispose();
});

test('experience domain preserves old schema, optional dates, links, observation timestamps and independent IDs',()=>{
 const d=M.empty(),c=M.createCard(100);c.title='Teste';d.cards.push(c);
 const link={page:'Fazer',recordId:'acao-1',occurrenceId:null};
 const id=M.saveExperience(d,c.id,null,{description:'Ler uma página',link,reviewDate:'2027-01-02',result:''},110);
 assert.equal(c.experiences[0].observedAt,null);assert.equal(c.experiences[0].reviewDate,'2027-01-02');assert.equal(M.validate(d,{now:110}).cards[0].experiences[0].id,id);
 assert.throws(()=>M.saveExperience(d,c.id,id,{description:'Teste',reviewDate:'2027-02-30'},120));
 assert.throws(()=>M.saveExperience(d,c.id,id,{description:'Teste',link:{...link,page:'Ressignificar'}},120));
 assert.throws(()=>M.saveExperience(d,c.id,id,{description:'  '},120));
 assert.equal(M.saveExperience(d,c.id,id,{description:'Ler uma página',link,result:'Observei o ambiente'},120),id);
 assert.equal(c.experiences[0].recordedAt,110);assert.equal(c.experiences[0].observedAt,120);assert.equal('reviewDate' in c.experiences[0],false);
 const validated=M.validate(d,{now:120});assert.equal(validated.cards[0].experiences[0].result,'Observei o ambiente');
 M.saveExperience(d,c.id,id,{description:'Ler uma página',link,result:'Observei o ambiente'},130);assert.equal(c.experiences[0].observedAt,120);
 M.saveExperience(d,c.id,id,{description:'Ler uma página',link:null,result:''},140);assert.equal(c.experiences[0].observedAt,null);assert.equal(c.experiences[0].link,null);assert.deepEqual(c.sessions,[]);
 M.removeExperience(d,c.id,id,150);assert.equal(c.experiences.length,0);assert.throws(()=>M.removeExperience(d,c.id,id,151));
});
test('experience UI saves confidential plans and optional observations without modifying linked action; preserves draft on failure and restores after lock',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);
 let confirm=false,candidates=[{page:'Fazer',recordId:'acao-1',name:'Ler um livro'},{page:'Ressignificar',recordId:'privada',name:'Não oferecer'}];
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>confirm,OrbitarRessignificarModel:{...M,saveExperience:(d,c,id,values)=>M.saveExperience(d,c,id,JSON.parse(JSON.stringify(values)))},Date});
 for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const host=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(host,f.bridge,{listActions:()=>candidates});
 const get=id=>find(host,n=>n.id===id)[0],byClass=c=>find(host,n=>n.className===c)[0],button=label=>find(host,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],set=(id,value)=>{const input=get(id);input.value=value;input.listeners.input();};
 button('Nova').click();assert.equal(button('Experiências').disabled,true);button('Cancelar').click();byClass('rs-card-open').click();button('Experiências').click();
 assert.match(byClass('rs-section-bar').textContent,/Planejar uma experiência voluntária/);assert.equal(get('rs-input-result').parent.hidden,true);
 set('rs-input-experiment','Experiência particular fictícia');set('rs-input-planned','2027-01-02');const select=get('rs-input-related');
 assert.equal(select.children.length,2);select.value=select.children[1].value;select.listeners.change();
 button('Salvar').click();await settle(handle);
 let e=f.bridge.snapshot().cards[0].experiences[0];const id=e.id;assert.equal(e.link.recordId,'acao-1');assert.equal(e.reviewDate,'2027-01-02');assert.equal(e.observedAt,null);assert.equal(e.result,'');
 find(byClass('rs-editor-pager rs-library-pager'),n=>n.attrs['aria-label']==='Próximo')[0].click();assert.match(byClass('rs-section-bar').textContent,/Observar o que aconteceu/);set('rs-input-result','Resultado particular fictício');
 button('Crença').click();assert.equal(get('rs-input-result').value,'Resultado particular fictício');
 const raw=f.raw;f.setFail(true);button('Salvar').click();await settle(handle);assert.equal(f.raw,raw);assert.equal(handle.isDirty(),true);
 f.setFail(false);button('Salvar').click();await settle(handle);
 e=f.bridge.snapshot().cards[0].experiences[0];assert.equal(e.id,id);assert.equal(e.result,'Resultado particular fictício');assert.ok(e.observedAt>=e.recordedAt);
 button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].experiences.length,1);
 candidates=[];confirm=true;button('Bloquear').click();assert.doesNotMatch(host.textContent,/Experiência particular|Resultado particular/);assert.doesNotMatch(f.raw,/Experiência particular|Resultado particular|acao-1/);
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);byClass('rs-card-open').click();button('Experiências').click();
 assert.equal(get('rs-input-experiment').value,'Experiência particular fictícia');assert.equal(get('rs-input-related').children.length,2);assert.match(get('rs-input-related').children[1].textContent,/Vínculo salvo/);
 button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].experiences[0].link.recordId,'acao-1');
 button('Adicionar').click();assert.equal(get('rs-input-experiment').value,'');set('rs-input-experiment','Outra experiência');button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].experiences.length,2);
 button('Excluir').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].experiences.length,1);assert.deepEqual(f.bridge.snapshot().cards[0].sessions,[]);assert.equal(f.state.records.length,1);
 handle.dispose();
});

test('review domain creates exactly one completed untimed session and preserves ID, token, date, optional 0 and independent beliefs',()=>{
 const d=M.empty(),c=M.createCard(100);c.title='Teste';c.conviction=80;d.cards.push(c);
 const id=M.saveReview(d,c.id,null,{description:'Reflexão inicial',before:0,after:null,nextAt:180},110);
 const first=c.reviews[0],session=c.sessions[0];
 assert.equal(first.id,id);assert.equal(first.recordedAt,110);assert.equal(first.before,0);assert.equal(first.after,null);assert.equal(first.sessionId,session.id);assert.equal(session.completedAt,110);assert.equal(session.status,'completed');assert.equal(session.timed,false);assert.equal(session.startedAt,null);assert.deepEqual(session.intervals,[]);assert.equal(c.conviction,80);
 assert.deepEqual(M.validate(d,{now:110}),d);
 assert.throws(()=>M.saveReview(d,c.id,null,{description:' ',after:0},120));assert.throws(()=>M.saveReview(d,c.id,null,{description:'Teste',before:101},120));assert.throws(()=>M.saveReview(d,c.id,null,{description:'Teste',nextAt:119},120));
 const saved=M.saveReview(d,c.id,id,{description:'Correção de texto',before:0,after:95,nextAt:180},190);
 assert.equal(saved,id);assert.equal(c.reviews[0].recordedAt,110);assert.deepEqual(c.sessions[0],session);assert.equal(c.conviction,80);assert.equal(c.reviews[0].after,95);
 const snapshot=JSON.stringify(d);M.saveReview(d,c.id,id,{description:'Correção de texto',before:0,after:95,nextAt:180},200);assert.equal(JSON.stringify(d),snapshot);
 assert.throws(()=>M.saveReview(d,c.id,id,{description:'Outro',nextAt:179},200));
 const second=M.saveReview(d,c.id,null,{description:'Segunda reflexão',before:null,after:95,nextAt:null},200);
 assert.notEqual(second,id);assert.equal(c.reviews.length,2);assert.equal(c.sessions.length,2);assert.notEqual(c.sessions[1].xpToken,session.xpToken);assert.deepEqual(M.validate(d,{now:200}),d);
 M.removeReview(d,c.id,id,210);assert.equal(c.sessions.length,1);assert.equal(c.reviews.length,1);assert.equal(c.reviews[0].id,second);assert.deepEqual(M.validate(d,{now:210}),d);assert.throws(()=>M.removeReview(d,c.id,id,220));
});

test('Evolução UI records optional conviction, real timestamps, planned date, history correction without duplicating, and encrypted persistence',async()=>{
 const f=fixture(true);await f.bridge.initialize(pass);await f.bridge.update(add);
 let consent=false;const notices=[];
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>consent,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const host=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(host,f.bridge,{formatDate:t=>'DATA '+t,onNotice:t=>notices.push(t)});
 const get=id=>find(host,n=>n.id===id)[0],byClass=c=>find(host,n=>n.className===c)[0],button=label=>find(host,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],set=(id,value)=>{const input=get(id);input.value=value;input.listeners.input();};
 const nextPage=()=>find(byClass('rs-editor-pager rs-library-pager'),n=>n.attrs['aria-label']==='Próximo')[0].click();
 button('Nova').click();assert.equal(button('Evolução').disabled,true);button('Cancelar').click();byClass('rs-card-open').click();button('Evolução').click();
 assert.match(byClass('rs-section-bar').textContent,/Registrar revisão/);assert.equal(get('rs-input-reviewBefore').parent.hidden,true);
 set('rs-input-review','   ');button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].reviews.length,0);
 set('rs-input-review','Reflexão confidencial fictícia');nextPage();assert.match(byClass('rs-section-bar').textContent,/Convicção e próxima revisão/);
 set('rs-input-reviewBefore','0');set('rs-input-reviewAfter','100.5');button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].reviews.length,0);
 set('rs-input-reviewAfter','');set('rs-input-nextReview','2000-01-01T12:00');button('Salvar').click();await settle(handle);assert.equal(f.bridge.snapshot().cards[0].reviews.length,0);
 const future=new Date(Date.now()+86400000*2),pad=n=>String(n).padStart(2,'0'),date=future.getFullYear()+'-'+pad(future.getMonth()+1)+'-'+pad(future.getDate())+'T'+pad(future.getHours())+':'+pad(future.getMinutes());
 set('rs-input-nextReview',date);
 f.setFail(true);const old=f.raw;button('Salvar').click();await settle(handle);assert.equal(f.raw,old);assert.equal(handle.isDirty(),true);assert.equal(f.bridge.snapshot().cards[0].sessions.length,0);
 f.setFail(false);button('Salvar').click();await settle(handle);
 assert.equal(f.state.gameProfile.xp,1);assert.match(notices.at(-1),/\+1 XP/);
 let card=f.bridge.snapshot().cards[0],first=card.reviews[0],session=card.sessions[0];
 assert.equal(first.before,0);assert.equal(first.after,null);assert.equal(first.nextAt,new Date(date).getTime());assert.equal(first.sessionId,session.id);assert.equal(first.recordedAt,session.completedAt);assert.equal(session.timed,false);assert.equal(card.conviction,0);assert.deepEqual(session.intervals,[]);assert.equal(f.state.records.length,1);
 assert.match(get('rs-review-select').children[1].textContent,/DATA .*Atual: Não informado/);
 const committed=f.raw;button('Salvar').click();await settle(handle);assert.equal(f.raw,committed);assert.equal(f.state.gameProfile.xp,1);
 set('rs-input-review','Correção confidencial fictícia');set('rs-input-reviewAfter','100');
 button('Crença').click();assert.equal(get('rs-input-review').value,'Correção confidencial fictícia');
 button('Salvar').click();await settle(handle);card=f.bridge.snapshot().cards[0];assert.equal(card.reviews.length,1);assert.equal(card.reviews[0].recordedAt,first.recordedAt);assert.equal(card.reviews[0].id,first.id);assert.deepEqual(card.sessions[0],session);assert.equal(card.reviews[0].after,100);assert.equal(f.state.gameProfile.xp,1);assert.doesNotMatch(notices.at(-1),/XP/);
 button('Adicionar').click();assert.equal(get('rs-input-review').value,'');set('rs-input-review','Segunda revisão particular');button('Salvar').click();await settle(handle);
 card=f.bridge.snapshot().cards[0];assert.equal(card.reviews.length,2);assert.equal(card.sessions.length,2);assert.equal(f.state.gameProfile.xp,2);assert.match(notices.at(-1),/\+1 XP/);
 const selector=get('rs-review-select');selector.value=first.id;selector.listeners.change();assert.equal(get('rs-input-review').value,'Correção confidencial fictícia');
 consent=true;button('Bloquear').click();assert.doesNotMatch(host.textContent,/Correção confidencial|Segunda revisão particular/);assert.doesNotMatch(f.raw,/Correção confidencial|Reflexão confidencial|Segunda revisão particular|sessionId/);
 get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);byClass('rs-card-open').click();button('Evolução').click();
 assert.equal(get('rs-input-review').value,'Segunda revisão particular');button('Excluir').click();await settle(handle);card=f.bridge.snapshot().cards[0];assert.equal(card.reviews.length,1);assert.equal(card.reviews[0].id,first.id);assert.equal(card.sessions.length,1);assert.deepEqual(card.sessions[0],session);handle.dispose();
});

test('pagination uses only Anterior and Próximo, without redundant help or single-page controls',async()=>{
 const f=fixture();await f.bridge.initialize(pass);
 await f.bridge.update(d=>{
  for(let i=0;i<7;i++){const c=M.createCard(Date.now()-5000+i);c.title='Crença '+i;c.phrase='Crença limitante fictícia';if(i===6){for(let j=0;j<4;j++){const e=M.createEvidence(Date.now()-1000+j);e.fact='Evidência '+j;c.evidences.push(e);}c.updatedAt=Date.now();}d.cards.push(c);}
 });
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const host=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(host,f.bridge);
 const get=id=>find(host,n=>n.id===id)[0],button=label=>find(host,n=>n.tagName==='button'&&n.textContent===label)[0],byClass=c=>find(host,n=>n.className===c)[0];
 function pagerButtons(pager,hidden=false){
  assert.ok(pager);const b=find(pager,n=>n.tagName==='button');assert.deepEqual(b.map(x=>x.textContent),['Anterior','Próximo']);assert.ok(b.every(x=>!x.attrs['data-rs-help']&&x.className==='rs-page-button'));assert.ok(b.every(x=>!!x.hidden===hidden));assert.equal(find(pager,n=>n.className==='rs-help-toggle').length,0);return b;
 }
 let b=pagerButtons(byClass('rs-library-pager'));assert.equal(b[0].disabled,true);assert.equal(b[1].disabled,false);b[1].click();b=pagerButtons(byClass('rs-library-pager'));assert.equal(b[0].disabled,false);assert.equal(b[1].disabled,true);
 get('rs-input-cardSearch').value='Crença 6';get('rs-input-cardSearch').listeners.input();pagerButtons(byClass('rs-library-pager'),true);
 button('Evidências').click();b=pagerButtons(byClass('rs-library-pager'));assert.equal(b[0].disabled,true);b[1].click();assert.equal(pagerButtons(byClass('rs-library-pager'))[1].disabled,true);
 get('rs-input-librarySearch').value='Evidência 0';get('rs-input-librarySearch').listeners.input();pagerButtons(byClass('rs-library-pager'),true);
 button('Nova').click();const pg=byClass('rs-editor-pager rs-library-pager');b=pagerButtons(pg);assert.equal(b[0].disabled,true);b[1].click();assert.equal(b[1].disabled,true);assert.equal(get('rs-input-context').parent.hidden,false);b[0].click();assert.equal(get('rs-input-title').parent.hidden,false);handle.dispose();
});

test('evidence UI selects an explicit occurrence, blocks navigation with draft, preserves unavailable targets and never modifies existing records',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);
 let candidates=[{page:'Habituar',recordId:'habit-1',name:'Leitura',canOpen:true,occurrences:[{id:'habit:mark:1',kind:'Marcação',at:100,day:'2026-12-26'},{id:'habit:mark:2',kind:'Marcação',at:200,day:'2026-12-26'}]}],opened=[];
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge,{listActions:()=>candidates,openAction:link=>{opened.push(link);return true;}});
 const get=id=>find(root,n=>n.id===id)[0],button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],byClass=c=>find(root,n=>n.className===c)[0];
 byClass('rs-card-open').click();button('Evidências').click();
 const fact=get('rs-input-fact');fact.value='Fato particular de teste';fact.listeners.input();
 const select=get('rs-input-related'),occ=get('rs-input-related-occurrence');assert.equal(occ.disabled,true);select.value=select.children[1].value;select.listeners.change();
 assert.equal(occ.value,'');assert.equal(occ.children.length,3);occ.value='habit:mark:2';occ.listeners.change();
 button('Salvar').click();await settle(handle);
 let saved=f.bridge.snapshot().cards[0].evidences[0];assert.equal(saved.link.occurrenceId,'habit:mark:2');assert.equal(saved.link.recordId,'habit-1');assert.doesNotMatch(f.raw,/habit:mark:2|Fato particular/);
 get('rs-input-fact').value='Outro rascunho';get('rs-input-fact').listeners.input();button('Ir para').click();assert.equal(opened.length,0);
 button('Cancelar').click();button('Ir para').click();assert.equal(opened.length,1);assert.equal(opened[0].occurrenceId,'habit:mark:2');
 candidates=[{...candidates[0],occurrences:[candidates[0].occurrences[0]]}];
 button('Bloquear').click();get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);byClass('rs-card-open').click();button('Evidências').click();
 const choice=get('rs-evidence-select');choice.value=saved.id;choice.listeners.change();
 assert.equal(get('rs-input-related-occurrence').value,'habit:mark:2');assert.match(get('rs-input-related-occurrence').textContent,/ocorrência indisponível/);assert.equal(button('Ir para'),undefined);
 button('Salvar').click();await settle(handle);
 saved=f.bridge.snapshot().cards[0].evidences[0];assert.equal(saved.link.occurrenceId,'habit:mark:2');assert.deepEqual(f.state.records,[{name:'Registro anterior'}]);assert.deepEqual(f.bridge.snapshot().cards[0].sessions,[]);handle.dispose();
});

test('Nova is highlighted exclusively on a new belief and the PIN form defaults to four numeric digits',async()=>{
 const f=fixture(),ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const get=id=>find(root,n=>n.id===id)[0],button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0];
 let p=get('rs-input-passphrase'),q=get('rs-input-passphraseRepeat');
 assert.equal(p.maxLength,4);assert.equal(p.minLength,4);assert.equal(p.inputMode,'numeric');assert.equal(p.pattern,'[0-9]{4}');assert.equal(get('rs-use-passphrase').checked,false);
 p.value='123';q.value='123';button('Criar cofre').click();assert.equal(f.bridge.hasEnvelope(),false);
 p.value='0042';q.value='0043';button('Criar cofre').click();assert.equal(f.bridge.hasEnvelope(),false);
 p.value=q.value='0042';button('Criar cofre').click();await settle(handle);
 const active=label=>button(label).classes.has('active'),check=label=>{for(const n of ['Nova','Biblioteca','Percurso']){assert.equal(active(n),n===label,n);assert.equal(button(n).className==='primary',false,n);assert.equal(button(n).attrs['aria-current'],n===label?'page':undefined,n);}};
 check('Biblioteca');button('Nova').click();check('Nova');button('Percurso').click();check('Percurso');button('Biblioteca').click();check('Biblioteca');
 button('Bloquear').click();p=get('rs-input-passphrase');assert.equal(p.maxLength,256);p.value='0042';button('Desbloquear').click();await settle(handle);check('Biblioteca');handle.dispose();
});
test('existing cofre can change its password to a PIN through UI, preserving records and supporting both backup secrets',async()=>{
 const f=fixture();await f.bridge.initialize(pass);await f.bridge.update(add);const original=f.state.ressignificarVault;
 const ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const get=id=>find(root,n=>n.id===id)[0],button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0];
 button('Senha').click();assert.ok(get('rs-input-currentPassphrase'));assert.equal(get('rs-input-passphrase').maxLength,4);
 function fill(old,newValue,repeat=newValue){get('rs-input-currentPassphrase').value=old;get('rs-input-passphrase').value=newValue;get('rs-input-passphraseRepeat').value=repeat;}
 fill(pass,'0042','0043');button('Salvar').click();assert.deepEqual(f.state.ressignificarVault,original);
 fill(bad,'0042');button('Salvar').click();await settle(handle);assert.deepEqual(f.state.ressignificarVault,original);assert.equal(f.bridge.snapshot().cards.length,1);
 fill(pass,'0042');button('Salvar').click();await settle(handle);assert.notEqual(f.state.ressignificarVault.salt,original.salt);assert.equal(f.bridge.snapshot().cards[0].phrase,'Crença confidencial fictícia');assert.equal(get('rs-input-currentPassphrase'),undefined);
 button('Bloquear').click();get('rs-input-passphrase').value=pass;button('Desbloquear').click();await settle(handle);assert.equal(f.bridge.isUnlocked(),false);
 get('rs-input-passphrase').value='0042';button('Desbloquear').click();await settle(handle);assert.equal(f.bridge.snapshot().cards.length,1);
 const validated=await B.authenticateImport(original,pass);assert.deepEqual(validated,original);await assert.rejects(B.authenticateImport(original,'0042'),/inválido/);
 assert.deepEqual(await B.authenticateImport(f.state.ressignificarVault,'0042'),f.state.ressignificarVault);handle.dispose();
});

test('compact four-digit PIN fields resize only for legacy long passwords and omit redundant guidance on ordinary commands',async()=>{
 const f=fixture(),ctx=vm.createContext({document:{createElement:t=>new Node(t)},confirm:()=>true,OrbitarRessignificarModel:M,Date});for(const file of ['help','ui','records-ui'])vm.runInContext(read('ressignificar/'+file+'.js'),ctx);
 const root=new Node('main'),handle=ctx.OrbitarRessignificarRecordsUI.mount(root,f.bridge);
 const get=id=>find(root,n=>n.id===id)[0],button=label=>find(root,n=>n.tagName==='button'&&(n.textContent===label||n.attrs['aria-label']===label))[0],help=key=>find(root,n=>n.attrs['data-rs-help']===key);
 let p=get('rs-input-passphrase'),q=get('rs-input-passphraseRepeat'),mode=get('rs-use-passphrase');
 assert.ok(p.classes.has('rs-pin-input'));assert.ok(q.classes.has('rs-pin-input'));assert.equal(p.maxLength,4);
 for(const k of ['passphrase','passphraseRepeat','credentialMode','createVault','unlock','preview'])assert.equal(help(k).length,0,k);
 mode.checked=true;mode.listeners.change();assert.ok(p.classes.has('rs-long-secret'));assert.ok(!p.classes.has('rs-pin-input'));assert.equal(p.maxLength,256);
 mode.checked=false;mode.listeners.change();assert.ok(p.classes.has('rs-pin-input'));assert.equal(p.maxLength,4);
 p.value=q.value='0057';button('Criar cofre').click();await settle(handle);button('Nova').click();
 for(const k of ['new','library','save','cancel','back','title','cardSearch','preview','lock','changePassphrase'])assert.equal(help(k).length,0,k);
 for(const k of ['crença','originTab','evidenceTab','phrase','context'])assert.ok(help(k).length>0,k);
 button('Cancelar').click();button('Bloquear').click();p=get('rs-input-passphrase');assert.ok(p.classes.has('rs-pin-input'));assert.equal(p.maxLength,256);
 p.value='00';p.listeners.input();assert.ok(p.classes.has('rs-pin-input'));
 p.value='frase-senha-antiga';p.listeners.input();assert.ok(p.classes.has('rs-long-secret'));assert.equal(p.value,'frase-senha-antiga');
 p.value='0057';p.listeners.input();assert.ok(p.classes.has('rs-pin-input'));
 button('Desbloquear').click();await settle(handle);assert.equal(f.bridge.isUnlocked(),true);button('Senha').click();
 assert.ok(get('rs-input-currentPassphrase').classes.has('rs-pin-input'));assert.ok(get('rs-input-passphrase').classes.has('rs-pin-input'));
 assert.equal(help('currentPassphrase').length,0);assert.equal(help('cancel').length,0);
 assert.match(read('ressignificar/ui.css'),/input\.rs-pin-input\{[^}]*width:6\.5rem/);handle.dispose();
});
