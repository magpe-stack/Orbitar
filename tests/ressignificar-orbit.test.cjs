'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A=require('../orbit/architecture.js'),UI=require('../ressignificar/orbit-ui.js'),M=require('../ressignificar/model.js'),T=require('../temporal.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),src=read('app.js');
const card=M.createCard();card.title='Título secreto exclusivo';card.phrase='Crença de teste confidencial';card.context='Contexto não escolhido';card.conviction=87;card.origin.who={state:'answered',text:'Pessoa sem nome'};card.origin.age={state:'unknown',text:''};
test('offline guidance covers the six stages with fictional examples; demo responds without network and includes official links',async()=>{
 a.deepEqual(Object.keys(A.reflectionStages),['belief','origin','evidence','reinterpret','experience','review']);
 for(const key of Object.keys(A.reflectionStages)){const g=A.reflectionGuide(key);a.match(g.guide,/Exemplo fictício/);a.ok(g.question.endsWith('?'));}
 a.match(A.reflectionTopic('Ressignificar gera XP?').fala,/1 XP/);
 a.match(A.reflectionTopic('Como investigar a origem de crenças limitantes?').fala,/Não sei/);
 a.match(A.reflectionTopic('Qual é a senha de Ressignificar?').fala,/PIN ou senha próprios/);
 a.equal(A.reflectionTopic('Conte uma piada'),null);
 const answer=await A.request({provider:'demo',messages:[{role:'user',text:'Como usar Evidências em Ressignificar?'}],allowed:['atencao']});a.equal(answer.documentacao,true);a.match(answer.fala,/situação concreta/);
 a.equal(A.documentationLinks.length,2);
});
test('ordinary context and analytics never include private envelopes, IDs, titles or beliefs even with general permission',()=>{
 const state={analytics:{enabled:true},records:[],ressignificarVault:{data:card.phrase},ressignificarOrbital:{items:[{id:card.id}]},private:card};
 for(const value of [A.contextSnapshot(state),A.analyticalContext(state,'Ressignificar e correlações',T)]){
  a.ok(!value.includes(card.id));a.ok(!value.includes(card.phrase));a.ok(!value.includes(card.title));a.ok(!value.includes('ressignificarVault'));
 }
});
test('one private request transmits only the approved excerpt and fixed stage question; no prior history, timestamps or private keys',async()=>{
 const old=global.fetch,approved='Trecho que escolhi: apenas um episódio.';let sent=[];
 try{
  for(const provider of ['gemini','openai','anthropic','custom','groq','openrouter']){
   global.fetch=async(url,opts)=>{
    sent.push(JSON.parse(opts.body));a.equal(opts.signal.aborted,false);
    const result=JSON.stringify({fala:'Que condições estavam presentes?',emocao:'neutro',documentacao:false});
    return {ok:true,json:async()=>provider==='gemini'?{candidates:[{content:{parts:[{text:result}]}}]}:provider==='anthropic'?{content:[{type:'text',text:result}]}:{choices:[{message:{content:result}}]}};
   };
   const answer=await A.requestReflection({provider,model:'teste',name:'Orbit',apiKey:'chave-ficticia',endpoint:'https://example.com/v1/chat',stage:'origin',excerpt:approved,signal:new AbortController().signal,messages:[{role:'user',text:'Histórico que não deve sair'}],context:'Contexto não escolhido',card});
   a.match(answer.fala,/condições/);
  }
  for(const payload of sent){const json=JSON.stringify(payload);a.ok(json.includes(approved));a.ok(json.includes(A.reflectionGuide('origin').question));a.ok(!json.includes(card.phrase));a.ok(!json.includes(card.id));a.ok(!json.includes(card.title));a.ok(!json.includes('Histórico que não deve sair'));a.ok(!json.includes('Contexto não escolhido'));a.match(json,/Não diagnostique|não diagnostique/);a.match(json,/não sugira memórias/);a.match(json,/não use humor|Não use humor/);}
 }finally{global.fetch=old;}
});
test('invalid excerpts, demonstration, unknown stage and already cancelled request fail before calling provider',async()=>{
 const prior=global.fetch;let calls=0;global.fetch=async()=>{calls++;throw Error('unexpected')};
 try{const base={provider:'openai',stage:'belief',model:'test',apiKey:'fake',excerpt:'ok'};
  for(const patch of [{excerpt:''},{excerpt:'a'.repeat(321)},{stage:'__proto__'},{provider:'demo'}])await a.rejects(A.requestReflection({...base,...patch}));
  const c=new AbortController();c.abort();await a.rejects(A.requestReflection({...base,signal:c.signal}));a.equal(calls,0);
 }finally{global.fetch=prior;}
});
test('local private request uses a fresh isolated LanguageModel session, abort signal and destruction',async()=>{
 const old=global.LanguageModel;let destroyed=false,prompt='';
 const c=new AbortController();global.LanguageModel={availability:async()=> 'available',create:async(opts)=>{a.equal(opts.signal,c.signal);return {prompt:async(t,opts)=>{a.equal(opts.signal,c.signal);prompt=t;return JSON.stringify({fala:'Pergunta aberta',emocao:'neutro'});},destroy(){destroyed=true;}};}};
 try{const got=await A.requestReflection({provider:'local',stage:'review',excerpt:'Trecho escolhido local',signal:c.signal});a.equal(got.fala,'Pergunta aberta');a.match(prompt,/Trecho escolhido local/);a.ok(!prompt.includes(card.phrase));a.equal(destroyed,true);}finally{if(old===undefined)delete global.LanguageModel;else global.LanguageModel=old;}
});
test('source extraction limits choice to current step and chosen record, not titles, ID or conviction; chunks preserve text',()=>{
 const c=JSON.parse(JSON.stringify(card));c.evidences=[{id:'a',fact:'Fato 1',place:'Lugar 1'},{id:'b',fact:'Fato 2',place:'Lugar 2'}];c.interpretations=[{description:'Descrição',note:'Nota'}];
 a.deepEqual(UI.sources(c,'origin'),[{label:'Quem',text:'Pessoa sem nome'}]);
 a.deepEqual(UI.sources(c,'evidence',{evidence:'a'}),[{label:'Fato',text:'Fato 1'},{label:'Local',text:'Lugar 1'}]);
 a.deepEqual(UI.sources(c,'reinterpret'),[{label:'Descrição contextualizada',text:'Descrição'},{label:'Observações',text:'Nota'}]);
 a.ok(!JSON.stringify(UI.sources(c,'belief')).includes(c.title));a.ok(!JSON.stringify(UI.sources(c,'belief')).includes(c.id));
 const long='Uma palavra. '.repeat(100);a.equal(UI.pages(long,180).join(''),long);a.ok(UI.pages(long,180).every(x=>x.length<=180));
});
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.listeners={};this.attrs={};this.value='';this.hidden=false;this.disabled=false;this.checked=false;this._text='';this.classList={add(){}};}
 set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}
 appendChild(n){this.children.push(n);n.parent=this;return n;}replaceChildren(){this._text='';this.children=[];}
 setAttribute(k,v){this.attrs[k]=String(v);}removeAttribute(k){delete this.attrs[k];}
 addEventListener(k,v){this.listeners[k]=v;}click(){if(!this.disabled)return this.listeners.click?.({preventDefault(){}});}
 focus(){} showModal(){this.open=true;}close(){this.open=false;this.listeners.close?.();}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
}
const find=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>find(c,p))];
function ui(ask,connection={provider:'openai',enabled:true,model:'test',name:'Orbit',endpoint:''}){
 const ctx=vm.createContext({OrbitArchitecture:A,document:{createElement:t=>new Node(t)},AbortController,navigator:{onLine:true},innerHeight:800});
 vm.runInContext(read('ressignificar/orbit-ui.js'),ctx);const host=new Node('main');let alive=true,calls=0,fieldReads=0;
 const dismiss=ctx.OrbitarRessignificarOrbitUI.open(host,{getSources:()=>{fieldReads++;return UI.sources(card,'belief');},stage:'belief',guide:{attach(){},close(){}},connection:()=>connection,ask:args=>{calls++;return ask(args);},valid:()=>alive});
 const button=t=>find(host,n=>n.tagName==='button'&&n.textContent===t)[0],input=id=>find(host,n=>n.id===id)[0],consent=()=>find(host,n=>n.tagName==='input'&&n.type==='checkbox')[0];
 function check(){consent().checked=true;consent().listeners.change();}
 return {host,dismiss,button,input,consent,check,invalid:()=>{alive=false},calls:()=>calls,fieldReads:()=>fieldReads};
}
test('private dialog starts blank and local, requires one-time consent after edit, sends exact edited text, clears response when closed',async()=>{
 const h=ui(async args=>{a.equal(args.excerpt,'Texto reduzido');a.equal(args.stage,'belief');return {fala:'Resultado privado de teste'};});
 a.match(h.host.textContent,/Orientação sem envio de dados/);a.ok(!h.host.textContent.includes(card.phrase));a.equal(h.calls(),0);a.equal(h.fieldReads(),0);
 h.button('Consultar IA').click();const field=h.input('rs-orbit-source'),excerpt=h.input('rs-orbit-excerpt');a.equal(h.fieldReads(),1);a.equal(excerpt.value,'');a.equal(h.button('Enviar').disabled,true);a.equal(h.consent().checked,false);
 field.value='0';field.listeners.change();a.equal(excerpt.value,card.phrase);h.check();a.equal(h.button('Enviar').disabled,false);
 excerpt.value='Texto reduzido';excerpt.listeners.input();a.equal(h.consent().checked,false);a.equal(h.button('Enviar').disabled,true);h.button('Enviar').click();a.equal(h.calls(),0);
 h.check();await h.button('Enviar').click();a.equal(h.calls(),1);a.match(h.host.textContent,/Resultado privado de teste/);a.equal(excerpt.value,'');h.button('Fechar').click();
 a.equal(h.host.children.length,0);a.ok(!h.host.textContent.includes('Resultado privado'));
});
test('closing or locking while a private request is running aborts and discards late response',async()=>{
 let resolve,signal;const h=ui(args=>{signal=args.signal;return new Promise(r=>{resolve=r;});});
 h.button('Consultar IA').click();h.input('rs-orbit-excerpt').value='Algum trecho';h.input('rs-orbit-excerpt').listeners.input();h.check();
 const pending=h.button('Enviar').click();a.equal(h.calls(),1);h.dismiss();a.equal(signal.aborted,true);resolve({fala:'Resposta que não deve aparecer'});await pending;a.equal(h.host.children.length,0);
});
test('provider failure requires new consent and never shows raw provider error; disabled provider does not expose preview',async()=>{
 const h=ui(async()=>{throw Error('Erro com texto pessoal do provedor');});
 h.button('Consultar IA').click();const field=h.input('rs-orbit-excerpt');field.value='Trecho';field.listeners.input();h.check();await h.button('Enviar').click();
 a.equal(h.consent().checked,false);a.equal(h.button('Enviar').disabled,true);a.doesNotMatch(h.host.textContent,/texto pessoal do provedor/);a.match(h.host.textContent,/Não foi possível/);h.dismiss();
 const disabled=ui(async()=>{throw Error('não deve chamar');},{provider:'demo',enabled:false});disabled.button('Consultar IA').click();a.equal(disabled.input('rs-orbit-excerpt'),undefined);a.equal(disabled.calls(),0);disabled.dismiss();
});
test('app rechecks destination and unlocked state before transport, refuses changed provider during credential lookup',async()=>{
 let config={enabled:true,provider:'openai',model:'test',name:'Orbit'},sent=[],change=false,unlocked=true;
 const ctx=vm.createContext({state:{},openBusy:false,backupBusy:false,updateApplying:false,validateAIPrefs:()=>config,orbitSessionEndpoint:'',ressignificarBridge:{isUnlocked:()=>unlocked,snapshot:()=>({cards:[card]})},window:{orbitProviderKey:async()=>{if(change)config={...config,provider:'gemini'};return 'fake';},OrbitArchitecture:{requestReflection:async o=>{sent.push(o);return {fala:'OK'};}}}});
 vm.runInContext(src.slice(src.indexOf('function privateOrbitConnection('),src.indexOf('function passwordSettingsWindow(')),ctx);
 const conn=ctx.privateOrbitConnection();await ctx.askPrivateOrbit({connection:conn,stage:'belief',excerpt:'Aqui',signal:new AbortController().signal});
 a.equal(sent.length,1);a.equal(sent[0].excerpt,'Aqui');a.ok(!JSON.stringify(sent[0]).includes(card.phrase));change=true;await a.rejects(ctx.askPrivateOrbit({connection:conn,stage:'belief',excerpt:'Não enviar'}),/encerrada/);a.equal(sent.length,1);
 unlocked=false;await a.rejects(ctx.askPrivateOrbit({connection:ctx.privateOrbitConnection(),stage:'belief',excerpt:'Não enviar'}),/bloqueado/);a.equal(sent.length,1);
 a.match(read('ressignificar/records-ui.js'),/function clear\(\)\{closeOrbitConsult\?\.\(\)/);
 a.match(read('index.html'),/ressignificar\/orbit-ui\.js/);a.match(read('service-worker.js'),/ressignificar\/orbit-ui\.js/);
});
