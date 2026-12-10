const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const app=fs.readFileSync('app.js','utf8');
const saveSource=app.slice(app.indexOf('function save(importing='),app.indexOf('function el('));
function tab(storage,state){const c={state,storageBaseline:storage.getItem(),storageInvalid:false,localStorage:storage,$:()=>({textContent:''})};vm.createContext(c);vm.runInContext(saveSource,c);return c;}
// Regression tests for local storage integrity.
test('diagnóstico: abas não devem sobrescrever alterações independentes',()=>{let raw=JSON.stringify({orbitName:'',dark:false});const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v}};const a=tab(storage,JSON.parse(raw)),b=tab(storage,JSON.parse(raw));a.state.orbitName='A';assert.equal(a.save(),true);b.state.dark=true;assert.equal(b.save(),false);assert.equal(JSON.parse(raw).orbitName,'A');});
test('diagnóstico: inicialização deve rejeitar coleções locais inválidas',()=>{const c={localStorage:{getItem:()=>'{"records":null,"tags":null}'},$:()=>({textContent:''})};vm.createContext(c);vm.runInContext(app.slice(app.indexOf('let state='),app.indexOf('// Same-origin bridge')),c);assert.equal(vm.runInContext('Array.isArray(state.records)&&Array.isArray(state.tags)',c),true);});
test('diagnóstico: falha de armazenamento é sinalizada',()=>{const status={textContent:''};const c=tab({getItem:()=>null,setItem:()=>{throw Error('QuotaExceededError')}},{records:[]});c.$=()=>status;assert.equal(c.save(),false);assert.match(status.textContent,/Falha ao salvar/);});

test('dados inválidos são preservados até recuperação explícita',()=>{let raw='{"records":null}';const c=tab({getItem:()=>raw,setItem:(_,v)=>raw=v},{records:[],tags:[]});c.storageInvalid=true;assert.equal(c.save(),false);assert.equal(c.save(true),false);assert.equal(raw,'{"records":null}');assert.equal(c.save(true,true),true);assert.equal(c.storageInvalid,false);});

test('inicialização aplica validação completa e preserva migrações ausentes',()=>{
 const base={version:1,theme:'Original',dark:false,grade:15,records:[],tags:[]};
 for(const [data,invalid] of [[base,false],[{...base,theme:'inexistente'},true],[{...base,analytics:{enabled:true,events:[{}]}},true],[{...base,records:[{id:'x',page:'Fazer',name:'T',tagIds:['missing']}]},true]]){
 const c=vm.createContext({localStorage:{getItem:()=>JSON.stringify(data)},$:()=>({textContent:''})});
 vm.runInContext(app.slice(app.indexOf('const palettes='),app.indexOf('const menus='))+app.slice(app.indexOf('function validateMapear('),app.indexOf('function dailyBackupName('))+app.slice(app.indexOf('let state='),app.indexOf('// Same-origin bridge')),c);
 assert.equal(vm.runInContext('storageInvalid',c),invalid);assert.equal(vm.runInContext('Object.hasOwn(state,"mapear")',c),false);
 }
});
test('gravação idêntica não reescreve armazenamento',()=>{const state={records:[]};let writes=0;const c=tab({getItem:()=>JSON.stringify(state),setItem:()=>writes++},state);assert.equal(c.save(),true);assert.equal(writes,0);});
