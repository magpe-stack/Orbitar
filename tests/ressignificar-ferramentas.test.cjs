'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../ressignificar/model.js'),B=require('../ressignificar/bridge.js');
const source={decks:[{id:'d',name:'Estudo',cards:[{id:'c',front:'Pergunta',back:'Não projetar resposta'}]}],maps:[{id:'m',name:'Mapa A',nodes:[{text:'Não projetar nó'}]}],grades:[{id:'g',name:'Agenda',slots:[{id:'s',name:'Horário',start:'12:00'}]}]};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const refs=M.projectTools(source);
function domain(){const d=M.empty();d.cards.push(M.createCard(100));return d;}
test('projects tools with stable identifiers for containers and items, never responses, nodes, or times',()=>{
 assert.equal(refs.length,5);assert.deepEqual(refs.map(x=>x.ref),[
 {tool:'Memorizadora',containerId:'d',itemId:null},{tool:'Memorizadora',containerId:'d',itemId:'c'},{tool:'Mapeadora',containerId:'m',itemId:null},{tool:'Periodizadora',containerId:'g',itemId:null},{tool:'Periodizadora',containerId:'g',itemId:'s'}]);
 assert.doesNotMatch(JSON.stringify(refs),/Não projetar|12:00/);
 assert.equal(M.projectTools({maps:[source.maps[0],source.maps[0]]}).length,1);
});
test('old domain is accepted unmodified; new links retain only opaque IDs, reject extras and duplicates',()=>{
 const d=domain(),c=d.cards[0];assert.deepEqual(M.validate(d,{now:200}),d);
 M.setToolLink(d,c.id,refs[1].ref,true,110);M.setToolLink(d,c.id,refs[1].ref,true,120);M.setToolLink(d,c.id,refs[2].ref,true,130);assert.equal(c.toolLinks.length,2);
 assert.deepEqual(M.validate(d,{now:200}).cards[0].toolLinks,[refs[1].ref,refs[2].ref]);
 assert.throws(()=>M.toolLink({...refs[1].ref,phrase:'texto privado'}));assert.throws(()=>M.toolLink({...refs[2].ref,itemId:'node'}));assert.throws(()=>M.toolLink({...refs[2].ref,tool:'Outro'}));
 const invalid=structuredClone(d);invalid.cards[0].toolLinks.push(refs[1].ref);assert.throws(()=>M.validate(invalid,{now:200}));
 assert.deepEqual(c.sessions,[]);assert.deepEqual(c.reviews,[]);assert.deepEqual(c.experiences,[]);
 M.setToolLink(d,c.id,refs[1].ref,false,140);assert.deepEqual(c.toolLinks,[refs[2].ref]);assert.deepEqual(source.decks[0].cards,[{id:'c',front:'Pergunta',back:'Não projetar resposta'}]);
});
test('link limits and unavailable references do not manufacture resources',()=>{
 const d=domain(),c=d.cards[0];for(let i=0;i<100;i++)M.setToolLink(d,c.id,{tool:'Mapeadora',containerId:'x'+i,itemId:null},true,101);
 assert.throws(()=>M.setToolLink(d,c.id,refs[0].ref,true,102),/Limite/);
 assert.equal(M.projectTools({}).length,0);assert.equal(M.validate(d,{now:200}).cards[0].toolLinks.length,100);
 M.setToolLink(d,c.id,c.toolLinks[0],false,103);assert.equal(c.toolLinks.length,99);
});
test('bridge encrypts references, keeps external data unchanged, restores links after backup and lock',async()=>{
 let state={memorizadora:source.decks,mapear:source.maps,periodizadora:source.grades},raw=JSON.stringify(state),base=raw;
 const opts={getState:()=>state,getBaseline:()=>base,readRaw:()=>raw,blocked:()=>false,canOperate:()=>true,save(){raw=JSON.stringify(state);base=raw;return true;}};
 let b=B.create(opts);await b.initialize('1234');await b.update(d=>{const c=M.createCard();c.phrase='privado de teste';d.cards.push(c);M.setToolLink(d,c.id,{tool:'Mapeadora',containerId:'exclusivo-cofre-123',itemId:null},true);});
 assert.doesNotMatch(raw,/exclusivo-cofre-123|privado de teste|toolLinks/);
 assert.deepEqual(state.mapear,source.maps);assert.deepEqual(state.memorizadora,source.decks);assert.deepEqual(state.periodizadora,source.grades);
 b.lock();assert.throws(()=>b.snapshot());state=JSON.parse(raw);b=B.create(opts);await b.unlock('1234');assert.equal(b.snapshot().cards[0].toolLinks[0].containerId,'exclusivo-cofre-123');b.lock();
});
test('application route validates before leaving, blocks cofre before dispatch and never sends private text to tools',()=>{
 const app=read('app.js'),ui=read('ressignificar/records-ui.js'),map=read('mapear/app.js');
 const route=app.slice(app.indexOf('function openRessignificarTool('),app.indexOf('function openOrbitalControl('));
 assert.match(route,/isDirty\(\)\|\|ressignificarMounted\.isBusy/);assert.match(route,/listRessignificarTools\(\)\.some/);
 assert.ok(route.indexOf("render('Orbitar')")<route.indexOf('openMemorizadora()'));
 assert.doesNotMatch(route,/cardId|\.phrase|\.title|xpToken|\.sessions/);
 assert.match(app,/if\(!form\.hidden\|\|!study\.hidden\|\|running\)return false/);
 assert.match(map,/if\(editing\|\|map\?\.titleDraft!==undefined\)return false/);
 assert.match(app,/slotEditor\(null,anchor,true\)/);assert.match(ui,/Nenhum texto da crença será copiado/);assert.match(ui,/Recurso indisponível/);
});
