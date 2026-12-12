const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const s=fs.readFileSync('app.js','utf8'),c=vm.createContext({});vm.runInContext(s.slice(s.indexOf('const palettes='),s.indexOf('const menus='))+s.slice(s.indexOf('function validateMapear('),s.indexOf('function dailyBackupName(')),c);
const base={version:1,theme:'Original',dark:false,grade:15,tags:[],records:[]};
test('legacy backup defaults Orbit to disabled',()=>assert.equal(c.validateBackup(base).aiPrefs.enabled,false));
test('Orbit preferences roundtrip and discard credential fields',()=>{const p=c.validateBackup({...base,aiPrefs:{enabled:true,name:'Orbit',provider:'gemini',motion:75,apiKey:'secret',rate:99}}).aiPrefs;assert.equal(p.enabled,true);assert.equal(p.motion,75);assert.equal(p.rate,1.5);assert.equal(p.apiKey,undefined);assert.equal(c.validateBackup({...base,aiPrefs:JSON.parse(JSON.stringify(p))}).aiPrefs.provider,'gemini');});
