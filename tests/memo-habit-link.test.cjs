const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),m=require('../memorizadora.js');
const deck=()=>({current:'a',decks:[{id:'a',name:'Inglês',cards:[{id:'c',front:'Deadline',back:'Prazo'}]},{id:'b',name:'Francês',cards:[]}]});
const records=[{id:'h1',page:'Habituar',name:'Praticar inglês'},{id:'h2',page:'Habituar',name:'Revisar francês'},{id:'t',page:'Fazer',name:'Praticar inglês'}];
test('association is per deck and survives JSON validation; old deck remains unchanged',()=>{
 const d=deck(),linked=m.linkHabit(d,'a','h1',records);
 assert.equal(m.linkedHabit(linked.decks[0],records),records[0]);
 assert.deepEqual(m.validate(JSON.parse(JSON.stringify(linked))),linked);
 assert.equal(linked.decks[1].habitId,undefined);assert.equal(d.decks[0].habitId,undefined);
 assert.deepEqual(linked.decks[0].cards,d.decks[0].cards);
});
test('replace and unlink without altering habits or cards',()=>{
 const before=JSON.stringify(records),d=m.linkHabit(deck(),'a','h1',records),changed=m.linkHabit(d,'a','h2',records);
 assert.equal(m.linkedHabit(changed.decks[0],records),records[1]);
 assert.deepEqual(m.linkHabit(changed,'a','',records),deck());assert.equal(JSON.stringify(records),before);
});
test('only existing habits can be linked; absent or wrong-type references never resolve',()=>{
 assert.throws(()=>m.linkHabit(deck(),'a','t',records),/Hábito não encontrado/);
 assert.throws(()=>m.linkHabit(deck(),'a','missing',records),/Hábito não encontrado/);
 assert.throws(()=>m.linkHabit(deck(),'missing','h1',records),/Baralho não encontrado/);
 const linked=m.linkHabit(deck(),'a','h1',records);
 assert.equal(m.linkedHabit(linked.decks[0],records.slice(1)),null);
 assert.equal(m.linkedHabit(linked.decks[0],[{...records[0],page:'Fazer'}]),null);
 assert.equal(m.linkedHabit(linked.decks[0],[{...records[0],name:'Renomeado'}]).name,'Renomeado');
});
test('habit lookup filters actions and handles accents, with deterministic name ordering',()=>{
 assert.deepEqual(m.habitChoices(records,'INGLES'),[records[0]]);
 assert.deepEqual(m.habitChoices(records,'xyz'),[]);
 assert.deepEqual(m.habitChoices(records),records.slice(0,2));
});
test('moving cards retains distinct deck associations, old backups still validate',()=>{
 const d=m.linkHabit(m.linkHabit(deck(),'a','h1',records),'b','h2',records);
 const moved=m.move(d,'a','b','c');assert.equal(moved.decks[0].habitId,'h1');assert.equal(moved.decks[1].habitId,'h2');
 assert.deepEqual(m.validate(deck()),deck());assert.throws(()=>m.validate({...deck(),decks:[{...deck().decks[0],habitId:3}]}),/Vínculo/);
});
test('footer and explicit study transfer are wired to the existing selector and save flow',()=>{
 const s=fs.readFileSync(require.resolve('../app.js'),'utf8'),block=s.slice(s.indexOf('function openMemorizadora()'),s.indexOf('function openConversora()'));
 assert.match(block,/\['Fazer','Agendar','Focar'\].*\n const habitBtn=btn\('Habituar',integration/);
 assert.match(block,/api\.linkHabit\(data,deckId,id,state\.records\);if\(!commit\(draft\)\)/);
 assert.match(block,/\bcommit\(value\).*if\(!save\(\)\)/);
 assert.match(block,/focusStudyHabitPreset=api\.linkedHabit\(active\(\),state\.records\)\?\.id/);
 assert.match(block,/studyStart:studyStarted,link:api\.linkedHabit/);
 assert.match(s,/f\?\.link\?\?\(state\.records\.some\(x=>x\.id===habitPreset/);
});

const vm=require('node:vm');
class Node{
 constructor(tag,text=''){this.tagName=tag;this.textContent=text;this.children=[];this.value='';this.checked=false;this.open=false;this.disabled=false;this.handlers={};this.attributes={};this.classList={add(){}}}
 append(n){n.parentElement=this;this.children.push(n)}
 replaceChildren(){this.children=[]}
 setAttribute(k,v){this.attributes[k]=String(v)}
 addEventListener(k,f){this.handlers[k]=f}
 get all(){return this.children.flatMap(n=>[n,...n.all])}
 showModal(){this.open=true}
 close(){this.open=false;this.handlers.close?.()}
 remove(){this.parentElement.children=this.parentElement.children.filter(n=>n!==this)}
 focus(){this.focused=true}
}
function pickerHarness(initial=deck(),items=records,height=800){
 const src=fs.readFileSync(require.resolve('../app.js'),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
 const body=new Node('body'),habitBtn=new Node('button','Habituar'),events={};let saved=initial,attempts=0,canSave=true,refreshed=0;
 const c=vm.createContext({document:{body,createElement:t=>new Node(t)},window:{addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]},innerHeight:height,data:initial,active:()=>saved.decks.find(d=>d.id===saved.current),state:{records:items},api:m,habitBtn,commit:d=>{attempts++;if(canSave){saved=d;c.data=d;return true}return false},refreshHabitLink:()=>refreshed++});
 vm.runInContext(cut('function el(tag','function nextPalette(')+cut('function field(host','function choice(')+cut('function openMemoHabitSelector(){',' btn(\'Indicadores\',tools'),c);
 c.openMemoHabitSelector();
 const modal=body.children[0],find=(tag,text)=>modal.all.find(n=>n.tagName===tag&&(text===undefined||n.textContent===text));
 return {c,modal,body,habitBtn,events,find,get data(){return saved},get attempts(){return attempts},get refreshed(){return refreshed},setSave:v=>canSave=v,choose:id=>{const r=modal.all.find(n=>n.type==='radio'&&n.value===id);assert.ok(r);r.checked=true;r.onchange()}};
}
test('picker searches, selects a single existing habit and only commits on confirmation',()=>{
 const h=pickerHarness(),q=h.modal.all.find(n=>n.type==='search');
 q.value='ingles';q.oninput();
 assert.equal(h.modal.all.filter(n=>n.type==='radio').length,1);
 h.choose('h1');assert.equal(h.attempts,0);assert.equal(h.find('button','Confirmar').disabled,false);
 h.find('button','Confirmar').onclick();
 assert.equal(h.data.decks[0].habitId,'h1');assert.equal(h.body.children.length,0);assert.equal(h.habitBtn.focused,true);assert.equal(h.refreshed,1);
});
test('picker cancellation preserves existing link; unlink explicitly removes it',()=>{
 const d=m.linkHabit(deck(),'a','h1',records),h=pickerHarness(d);
 h.choose('h2');h.find('button','Cancelar').onclick();assert.equal(h.attempts,0);assert.equal(h.data.decks[0].habitId,'h1');
 const a=pickerHarness(d);a.find('button','Desvincular').onclick();assert.equal(a.data.decks[0].habitId,undefined);
});
test('picker save failure keeps it open; successful retry saves the selected habit',()=>{
 const h=pickerHarness();h.choose('h1');h.setSave(false);h.find('button','Confirmar').onclick();
 assert.equal(h.modal.open,true);assert.equal(h.data.decks[0].habitId,undefined);
 assert.match(h.modal.all.find(n=>n.className==='memo-habit-feedback').textContent,/Não foi possível/);
 h.setSave(true);h.find('button','Confirmar').onclick();assert.equal(h.data.decks[0].habitId,'h1');assert.equal(h.modal.open,false);
});
test('picker paginates the habit list and shows an empty state without fabricating records',()=>{
 const items=Array.from({length:12},(_,i)=>({id:'h'+i,page:'Habituar',name:'Hábito '+String(i).padStart(2,'0')}));
 const h=pickerHarness(deck(),items,480);
 assert.equal(h.modal.all.filter(n=>n.type==='radio').length,3);
 h.find('button','Próximo').onclick();h.choose('h4');h.find('button','Confirmar').onclick();assert.equal(h.data.decks[0].habitId,'h4');
 const e=pickerHarness(deck(),[]);assert.equal(e.find('button','Confirmar').disabled,true);assert.ok(e.modal.all.some(n=>n.textContent.includes('Nenhum hábito cadastrado')));
});
