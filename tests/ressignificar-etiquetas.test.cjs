'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const M=require('../ressignificar/model.js'),B=require('../ressignificar/bridge.js'),T=require('../temporal.js');
const now=+new Date(2026,11,26,10),due=now+3600000;
function fixture(){const d=M.empty();const a=M.createCard(now),b=M.createCard(now);a.title='Crença A';b.title='Crença B';d.cards.push(a,b);return {d,a,b};}
test('private tag CRUD, case/accent insensitive uniqueness and references survive validation',()=>{
 const {d,a,b}=fixture();
 const x=M.saveTag(d,null,'  Saúde  '),y=M.saveTag(d,null,'Estudos');
 assert.throws(()=>M.saveTag(d,null,'SAUDE'),/Já existe/);
 M.setCardTags(d,a.id,[x,y],now);M.setCardTags(d,b.id,[x],now);
 assert.deepEqual(M.listTags(d).map(t=>t.name),['Estudos','Saúde']);
 assert.deepEqual(M.searchTags(d,'saude').map(t=>t.id),[x]);
 assert.throws(()=>M.setCardTags(d,a.id,['invalid'],now),/indisponível/);
 assert.throws(()=>M.setCardTags(d,a.id,[x,x],now));
 M.saveTag(d,x,'Bem-estar');assert.equal(a.tagIds[0],x);assert.equal(M.listTags(d)[0].name,'Bem-estar');
 assert.deepEqual(M.validate(d,{now}),d);
 M.removeTag(d,x,now+1);assert.deepEqual(a.tagIds,[y]);assert.deepEqual(b.tagIds,[]);assert.equal(d.cards.length,2);
 assert.deepEqual(M.validate(d,{now:now+1}),d);
});
test('library filters both beliefs and evidence by private tag, search name or no tag',()=>{
 const {d,a,b}=fixture(),x=M.saveTag(d,null,'Educação');M.setCardTags(d,a.id,[x],now);
 for(const c of [a,b]){const e=M.createEvidence(now);e.fact='Fato fictício';c.evidences.push(e);}
 assert.deepEqual(M.listCards(d,{tagId:x}).map(x=>x.id),[a.id]);
 assert.deepEqual(M.listCards(d,{query:'educacao'}).map(x=>x.id),[a.id]);
 assert.deepEqual(M.listCards(d,{tagId:'@untagged'}).map(x=>x.id),[b.id]);
 assert.deepEqual(M.listEvidence(d,{tagId:x}).map(x=>x.cardId),[a.id]);
 assert.deepEqual(M.listEvidence(d,{query:'educacao'}).map(x=>x.cardId),[a.id]);
 assert.deepEqual(M.listEvidence(d,{tagId:'@untagged'}).map(x=>x.cardId),[b.id]);
});
test('legacy unknown tags stay preserved, can be removed and never become normal labels',()=>{
 const {d,a}=fixture();a.tagIds=['old-general-tag'];assert.deepEqual(M.validate(d,{now}),d);
 M.setCardTags(d,a.id,['old-general-tag'],now);assert.equal(a.tagIds.length,1);
 M.setCardTags(d,a.id,[],now);assert.deepEqual(a.tagIds,[]);
 const tag=M.saveTag(d,null,'Secreto');M.setCardTags(d,a.id,[tag],now);
 const index=M.orbitalIndex(d,{iv:'x'});assert.doesNotMatch(JSON.stringify(index),/Secreto|tagIds/);assert.equal(M.orbitalRows(index,now)[0].tagIds.length,0);
 const bad=structuredClone(d);bad.privateTags.push({id:a.id,name:'Conflito'});assert.throws(()=>M.validate(bad,{now}));
});
test('private settings validate lead exactly and reset leaves all material unchanged',()=>{
 const {d,a}=fixture();const x=M.saveTag(d,null,'Pessoal');M.setCardTags(d,a.id,[x],now);
 M.saveReview(d,a.id,null,{description:'Revisão',nextAt:due},now);
 const cards=structuredClone(d.cards),tags=structuredClone(d.privateTags);
 M.updatePrivatePreferences(d,{reminders:true,reminderLead:15,showPrivateTitles:true,localAnalytics:true});
 assert.equal(M.validate(d,{now}).preferences.reminderLead,15);
 assert.throws(()=>M.updatePrivatePreferences(d,{reminderLead:12}));
 assert.throws(()=>M.updatePrivatePreferences(d,{other:true}));
 const idx=M.orbitalIndex(d,{iv:'x'});assert.equal(idx.reminderLead,15);assert.doesNotMatch(JSON.stringify(idx),/showPrivateTitles|localAnalytics|Pessoal/);assert.deepEqual(M.validateOrbitalIndex(idx,{iv:'x'}),idx);
 assert.equal(M.validateOrbitalIndex({...idx,reminderLead:999},{iv:'x'}),null);
 M.resetPrivatePreferences(d);assert.deepEqual(d.preferences,M.defaultPreferences());assert.deepEqual(d.cards,cards);assert.deepEqual(d.privateTags,tags);
});
test('private tags and settings persist under encryption, rollback atomically and never enter ordinary tags',async()=>{
 let state={tags:[{id:'general',name:'Comum'}],records:[]},raw=JSON.stringify(state),base=raw,fail=false;
 const opt={getState:()=>state,getBaseline:()=>base,readRaw:()=>raw,blocked:()=>false,canOperate:()=>true,save(){if(fail)return false;raw=JSON.stringify(state);base=raw;return true;}};
 let b=B.create(opt);await b.initialize('1234');let id,tag;
 await b.update(d=>{const c=M.createCard();d.cards.push(c);id=c.id;tag=M.saveTag(d,null,'Tema confidencial exclusivo');M.setCardTags(d,id,[tag]);M.updatePrivatePreferences(d,{reminders:true,reminderLead:30});});
 assert.doesNotMatch(raw,/Tema confidencial exclusivo|privateTags|showPrivateTitles|localAnalytics/);assert.deepEqual(state.tags,[{id:'general',name:'Comum'}]);assert.equal(state.ressignificarOrbital.reminderLead,30);
 fail=true;const old=raw;await assert.rejects(b.update(d=>{M.removeTag(d,tag);}),/gravar/);assert.equal(raw,old);assert.deepEqual(b.snapshot().cards[0].tagIds,[tag]);
 fail=false;b.lock();state=JSON.parse(raw);b=B.create(opt);await b.unlock('1234');assert.equal(b.snapshot().privateTags[0].name,'Tema confidencial exclusivo');assert.equal(b.snapshot().preferences.reminderLead,30);await b.update(d=>{M.removeTag(d,tag);M.resetPrivatePreferences(d);});assert.deepEqual(b.snapshot().cards[0].tagIds,[]);assert.equal(state.ressignificarOrbital.reminders,false);b.lock();
});
test('private review reminder uses selected lead, exact scheduled identity and remains generic',()=>{
 const {d,a}=fixture();M.saveReview(d,a.id,null,{description:'Texto não exibido',nextAt:due},now);M.updatePrivatePreferences(d,{reminders:true,reminderLead:15});
 const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
 const day=t=>{const x=new Date(t);return [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');};
 const ctx=vm.createContext({OrbitarRessignificarModel:M,OrbitarTemporal:T,day,regionalDate:String,regionalTime:String});
 vm.runInContext(cut('function privateOrbitRows(','function orbitRecord(')+'\n'+cut('function dailyReminderRows(','function dailyReminderTitle('),ctx);
 const idx=M.orbitalIndex(d,{iv:'x'}),rows=t=>ctx.dailyReminderRows([],t,idx);
 assert.equal(rows(due-900001)[0].due,false);assert.equal(rows(due-900000)[0].due,true);assert.equal(rows(due)[0].when,due);assert.equal(rows(due)[0].occurrence,due);
 assert.doesNotMatch(JSON.stringify(rows(due)),/Texto não exibido|Crença A/);
 assert.match(src,/!ui.openedOnce&&ui.rows.some\(r=>r.page!=='Ressignificar'\|\|r.due\)/);
});
