const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sw=fs.readFileSync('service-worker.js','utf8'),app=fs.readFileSync('app.js','utf8'),splash=fs.readFileSync('splash.js','utf8');
const base='https://example.com/Orbitar/';
const version=fs.readFileSync('version.js','utf8').match(/ORBITAR_VERSION\s*=\s*['"]([^'"]+)['"]/)[1];
function worker({online=true,failCore=false,failNetwork=false,published=version,cachedVersion=version}={}){
 const handlers={},entries=new Map(),calls=[],nav={onLine:online};
 const key=req=>new URL(typeof req==='string'?req:(req.href||req.url),base).href;
 const cache={
  async addAll(reqs){calls.push(['core',...reqs.map(key)]);if(failCore)throw Error('rede interrompida');for(const r of reqs)entries.set(key(r),new Response(key(r)===base+'version.js'?"const ORBITAR_VERSION = '"+cachedVersion+"';":'cached '+key(r)));},
  async match(req,options){const k=key(req);return entries.get(options?.ignoreSearch?k.split('?')[0]:k)?.clone()},
  async put(req,response){entries.set(key(req),response)}
 };
 const c=vm.createContext({URL,Request,Response,AbortController,setTimeout,clearTimeout,console,
  self:{registration:{scope:base},location:{origin:'https://example.com'},navigator:nav,clients:{claim:async()=>{}},addEventListener:(k,f)=>handlers[k]=f,skipWaiting:async()=>{}},
  caches:{open:async()=>cache,keys:async()=>[],delete:async()=>{}},
  fetch:async req=>{calls.push(['fetch',key(req)]);if(failNetwork)throw Error('sem internet');return new Response(key(req).includes('orbitar-check')?"const ORBITAR_VERSION = '"+published+"';":'image')}
 });
 c.importScripts=()=>vm.runInContext(fs.readFileSync('version.js','utf8'),c);vm.runInContext(sw,c);
 const wait=(event,params={})=>{let done;handlers[event]({...params,waitUntil:p=>done=p});return done};
 const get=(path,mode='navigate')=>{let res;handlers.fetch({request:{url:key(path),method:'GET',mode},respondWith:p=>res=p});return res};
 return {c,entries,calls,nav,wait,get};
}
test('instala somente o núcleo; nenhum download de arte atrasa a instalação',async()=>{
 const w=worker();await w.wait('install');assert.equal(w.calls.length,1);
 assert.ok(w.calls[0].includes(base+'index.html'));assert.ok(w.calls[0].includes(base+'splash.js'));
 assert.ok(!w.calls[0].some(x=>x.includes('/assets/')));
 const html=fs.readFileSync('index.html','utf8');
 for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+\.js|[^"]+\.css)"/g))assert.ok(w.entries.has(new URL(asset,base).href),asset);
});
test('pwa instalado abre offline sem consultar rede, inclusive scripts e navegação com consulta',async()=>{
 const w=worker();await w.wait('install');w.nav.onLine=false;
 assert.equal((await w.get('./?origem=pwa')).status,200);
 assert.equal((await w.get('app.js','cors')).status,200);
 assert.equal((await w.get('splash.js','cors')).status,200);
 assert.equal(w.calls.length,1);
});
test('núcleo incompleto resulta em aviso claro e não fica preso em splash',async()=>{
 const w=worker();await w.wait('install');w.entries.delete(base+'app.js');w.nav.onLine=false;
 const r=await w.get('./');assert.equal(r.status,503);assert.match(await r.text(),/Arquivos offline indisponíveis/);assert.equal(w.calls.length,1);
});
test('não ativa atualização cujo núcleo falhou',async()=>{
 const w=worker({failCore:true});await assert.rejects(w.wait('install'),/rede interrompida/);assert.equal(w.entries.size,0);
});
test('preparação de arte retoma depois, sem impedir abertura',async()=>{
 const w=worker({failNetwork:true});await w.wait('install');await w.wait('message',{data:{type:'ORBITAR_WARM_ART'}});
 assert.equal(w.calls.filter(x=>x[0]==='fetch').length,6);
 w.nav.onLine=false;assert.equal((await w.get('./')).status,200);
});
test('repara núcleo da mesma versão, mas não mistura código de versão diferente',async()=>{
 const current=worker();await current.wait('install');current.entries.delete(base+'app.js');assert.equal((await current.get('./')).status,200);assert.ok(current.entries.has(base+'app.js'));
 const other=worker({published:'9.9.9'});await other.wait('install');other.entries.delete(base+'app.js');assert.equal((await other.get('./')).status,503);assert.ok(!other.entries.has(base+'app.js'));
});
test('cache status informa disponibilidade real dos arquivos essenciais',async()=>{
 const w=worker();await w.wait('install');const statuses=[];const msg={data:{type:'ORBITAR_OFFLINE_STATUS'},ports:[{postMessage:v=>statuses.push(v.ready)}]};await w.wait('message',msg);w.entries.delete(base+'app.js');await w.wait('message',msg);assert.deepEqual(statuses,[true,false]);
});
test('splash offline pula animação e não cria diálogo',async()=>{
 const c=vm.createContext({navigator:{onLine:false},window:{},document:{createElement:()=>{throw Error('não deveria criar')}}});vm.runInContext(splash,c);await c.window.orbitarSplash();
});
function splashHarness({failModal=false}={}){
 let removed=0;const handlers={},timers=new Map();let n=0;
 const host={append(c){this.lastChild=c}},button={},d={setAttribute(){},querySelector:s=>s==='button'?button:host,showModal(){if(failModal)throw Error('modal indisponível')},remove(){removed++}};
 const c=vm.createContext({navigator:{onLine:true},window:{matchMedia:()=>({matches:false}),orbitAIPrefs:()=>({petHead:0}),addEventListener:(k,f)=>handlers[k]=f,removeEventListener:k=>delete handlers[k]},
 document:{documentElement:{classList:{contains:()=>false}},createElement:type=>type==='dialog'?d:{style:{setProperty(){}},getContext:()=>({})},body:{append(){}}},
 OrbitHeads:{draw(){}},getComputedStyle:()=>({getPropertyValue:()=> '#664429'}),setTimeout:(fn,ms)=>{timers.set(++n,{fn,ms});return n},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(splash,c);
 return {c,handlers,timers,removed:()=>removed,button};
}
test('perder conexão durante splash encerra o diálogo',async()=>{
 const h=splashHarness(),p=h.c.window.orbitarSplash();h.handlers.offline();await p;assert.equal(h.removed(),1);assert.equal(h.timers.size,0);
});
test('falha modal e limite de quatro segundos liberam a abertura',async()=>{
 const h=splashHarness({failModal:true});await h.c.window.orbitarSplash();assert.equal(h.removed(),1);
 const k=splashHarness(),p=k.c.window.orbitarSplash();[...k.timers.values()].find(x=>x.ms===4000).fn();await p;assert.equal(k.removed(),1);
});
test('o watchdog independente encerra splash pendente e preserva a senha',async()=>{
 let timer,removed=0,login=0;
 const c=vm.createContext({navigator:{onLine:true},window:{orbitarSplash:()=>new Promise(()=>{})},document:{documentElement:{classList:{contains:()=>false}},querySelectorAll:()=>[{remove:()=>removed++}]},storageInvalid:false,ensureVault:()=>login++,setTimeout:(fn,ms)=>{assert.equal(ms,4500);timer=fn;return 1},clearTimeout(){},console});
 vm.runInContext(app.slice(app.indexOf('async function finishOrbitarStartup'),app.indexOf("if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',finishOrbitarStartup)")),c);
 const p=c.finishOrbitarStartup();timer();await p;assert.equal(removed,1);assert.equal(login,1);
});

test('invalid version in core prevents activation and missing core scripts never fetch another published version',async()=>{
 const bad=worker({cachedVersion:'0.0.0'});await assert.rejects(bad.wait('install'),/versão divergente/);
 const current=worker();await current.wait('install');current.nav.onLine=false;assert.equal((await current.get('backup-integrity.js?cache=1','cors')).status,200);assert.equal((await current.get('ressignificar/orbit-ui.js','cors')).status,200);
 const other=worker({published:'9.9.9'});await other.wait('install');other.entries.delete(base+'ressignificar/model.js');const r=await other.get('ressignificar/model.js','cors');assert.equal(r.type,'error');assert.equal(other.calls.filter(x=>x[0]==='fetch').length,1);
});
