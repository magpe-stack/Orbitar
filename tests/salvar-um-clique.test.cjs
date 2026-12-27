'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../app.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8'),css=fs.readFileSync(require.resolve('../styles.css'),'utf8');
const Integrity=require('../backup-integrity.js');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
function make({privacy={},destination='folder',existing=true,permission='granted',answer=true,fail=false,showPicker=true}={}){
 const calls={confirm:0,permission:0,picker:0,files:[],downloads:[],stored:0},button={disabled:false,setAttribute(k,v){this[k]=v}},status={textContent:''};
 const directory={async requestPermission(){calls.permission++;return permission},async getFileHandle(name,{create}){assert.equal(create,true);return {async createWritable(){return {async write(payload){if(fail)throw Error('Falha de teste');calls.files.push({name,payload})},async close(){},async abort(){}}}}}};
 const state={privacyPrefs:privacy,storagePrefs:{destination},orbitVault:{encrypted:'fixture'},orbitCredentials:{},records:[{name:'teste'}]};
 const c=vm.createContext({Date,TextEncoder,OrbitarBackupIntegrity:Integrity,state,openBusy:false,updateApplying:false,backupBusy:false,backupDirectory:existing?directory:null,$:id=>id==='quick-save'?button:status,confirm(){calls.confirm++;return answer},window:showPicker?{async showDirectoryPicker(){calls.picker++;return directory}}:{},directoryStore:async()=>{calls.stored++},day:t=>new Date(t).toISOString().slice(0,10),collectPrefs:()=>({}),flushMapear(){},validateBackup(){},downloadBackup(t,payload){calls.downloads.push(JSON.parse(payload))}});
 vm.runInContext(cut('function validatePrivacyPrefs(','function updatePrivacyPrefs(')+cut('function validateStoragePrefs(','function updateStoragePrefs(')+cut('function dailyBackupName(','function directoryStore(')+cut('async function writeDailyBackup(','function downloadBackup(')+cut('function setBackupBusy(','// Open a portable Orbitar document'),c);
 vm.runInContext(src.match(/const quickSaveButton=\$\('quick-save'\);[^\n]+/)[0],c);
 return {c,calls,button,status,click:()=>button.onclick()};
}
test('one click saves daily JSON with encrypted vault, no repeated prompt; prior preferences remain valid',async()=>{
 const h=make();await h.click();await h.click();
 assert.equal(h.calls.confirm,0);assert.equal(h.calls.picker,0);assert.equal(h.calls.files.length,2);assert.equal(h.calls.files[0].name,h.calls.files[1].name);
 const payload=JSON.parse(h.calls.files[0].payload);
 assert.equal(await Integrity.verify(payload),true);assert.equal(payload.state.orbitVault.encrypted,'fixture');assert.deepEqual(payload.state.orbitCredentials,{});assert.equal(payload.state.records[0].name,'teste');
 assert.equal(h.button.disabled,false);assert.equal(h.button['aria-busy'],'false');assert.match(h.status.textContent,/Arquivo salvo:/);
 assert.equal(h.c.validatePrivacyPrefs({hideReminderDetails:true}).includeVaultInBackup,true);
 assert.throws(()=>h.c.validatePrivacyPrefs({includeVaultInBackup:'false'}));
});
test('persistent opt out excludes vault without deleting local vault; download fallback works',async()=>{
 const h=make({privacy:{includeVaultInBackup:false},destination:'download'});await h.click();
 assert.equal(h.calls.confirm,0);assert.equal(h.calls.downloads[0].state.orbitVault,null);assert.equal(h.c.state.orbitVault.encrypted,'fixture');assert.match(h.status.textContent,/Download solicitado/);
 const h2=make({showPicker:false});await h2.click();assert.equal(h2.calls.downloads.length,1);
});
test('optional privacy confirmation still works; cancelled export writes nothing',async()=>{
 const h=make({privacy:{confirmBackup:true},answer:false});await h.click();
 assert.equal(h.calls.confirm,1);assert.equal(h.calls.files.length,0);
 const h2=make({privacy:{confirmBackup:true}});await h2.click();assert.equal(h2.calls.confirm,1);assert.equal(h2.calls.files.length,1);
});
test('first folder selection is reused; concurrent saves are prevented',async()=>{
 const h=make({existing:false});const pending=h.click();assert.equal(h.button.disabled,true);await h.click();await pending;
 assert.equal(h.calls.files.length,1);assert.equal(h.calls.picker,1);assert.equal(h.calls.stored,1);await h.click();assert.equal(h.calls.picker,1);assert.equal(h.calls.files.length,2);
});
test('permission denial and write error restore button and avoid success message',async()=>{
 const h=make({permission:'denied'});await h.click();assert.equal(h.calls.files.length,0);assert.equal(h.button.disabled,false);assert.match(h.status.textContent,/Permissão não concedida/);
 const h2=make({fail:true});await h2.click();assert.equal(h2.button.disabled,false);assert.match(h2.status.textContent,/Não foi possível salvar/);
});
test('quick action uses existing header, shortcut and import flow remain independent',()=>{
 assert.match(html,/<div class="header-tools"><button id="quick-save" type="button"[^>]*aria-label="Salvar"><svg[^>]*>[\s\S]*?<\/svg><\/button>/);
 assert.match(css,/\.header-tools button\{[^}]*width:40px;height:40px;[^}]*border-radius:50%/);assert.doesNotMatch(css,/\.header-tools #quick-save\{/);
 assert.match(src,/includeVaultInBackup','Incluir cofre criptografado no backup'/);
 assert.match(src,/async function importBackup\(\)/);
 assert.match(src,/privacyPrefs:validatePrivacyPrefs\(x\.privacyPrefs\)/);
});
