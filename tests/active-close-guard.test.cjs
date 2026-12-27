const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('app.js','utf8');
const slice=source.slice(source.indexOf('// Somente execuções temporais'),source.indexOf('function recordCardDefaultOpen'));
const now=Date.now();
function harness(state={records:[]}){
 const handlers=new Map(),button={hidden:true,setAttribute(){}},calls=[],timers=[];
 const c=vm.createContext({state,window:{addEventListener:(name,fn)=>{handlers.set(name,fn);calls.push('add')},removeEventListener:(name,fn)=>{if(handlers.get(name)===fn)handlers.delete(name);calls.push('remove')}},document:{getElementById:()=>button},setTimeout:f=>{timers.push(f)},clearTimeout(){}});
 vm.runInContext(slice,c);return {c,handlers,button,calls,timers};
}
const json=x=>JSON.parse(JSON.stringify(x));
test('detecta execuções reais nas cinco ações, inclusive sessões programadas de outros dias e pausa',()=>{
 const {c}=harness({focus:{phase:'rest',name:'Pausa'},records:[
 {page:'Fazer',id:'t',name:'Tarefa',started:now-1000},
 {page:'Fazer',id:'p',taskPaused:true},
 {page:'Habituar',id:'h',habitTimer:{status:'running'}},
 {page:'Habituar',id:'hs',habitSlots:[{id:'b',time:'06:00'}],habitSlotTimers:{'2026-12-22:b':{status:'paused'}}},
 {page:'Agendar',id:'a',eventTimer:{status:'paused',occurrence:now-1000}},
 {page:'Lançar',id:'l',launchTimer:{status:'running'}}
 ]});
 const entries=json(c.activeActionEntries(c.state));assert.deepEqual(entries.map(e=>e.status),['resting','running','paused','running','paused','paused','running']);assert.equal(entries[4].date,'2026-12-22');assert.equal(entries[4].slotId,'b');assert.equal(entries[5].occurrence,now-1000);
});
test('não avisa por planejamentos, histórico, fichas sem cronômetro ou execuções concluídas',()=>{
 const {c}=harness({records:[{page:'Fazer',id:'t',started:0},{page:'Fazer',id:'z',completedAt:now,taskPaused:true},{page:'Habituar',id:'h',habitTimer:{status:'idle'}},{page:'Habituar',id:'hs',habitSlotTimers:{x:{status:'completed'}}},{page:'Agendar',id:'a',eventTimer:null},{page:'Lançar',id:'l',launchTimer:{status:'cancelled'}},{page:'Capturar',id:'i',ideaStatus:'running'},{page:'Avaliar',id:'v'}]});
 assert.equal(c.activeActionEntries(c.state).length,0);c.refreshActiveActionsGuard();assert.equal(c.exitGuardAttached,undefined);
});
test('quando o primeiro cronômetro é aberto, instala aviso e exibe indicador; retira ambos após concluir',()=>{
 const h=harness();h.c.refreshActiveActionsGuard();assert.equal(h.handlers.size,0);h.c.state.records.push({page:'Fazer',id:'t',started:now-1});h.c.refreshActiveActionsGuard();h.c.refreshActiveActionsGuard();assert.equal(h.handlers.size,1);assert.deepEqual(h.calls,['add']);assert.equal(h.button.hidden,false);assert.equal(h.button.textContent,'Ativas (1)');
 let prevented=false;const e={preventDefault(){prevented=true}};h.handlers.get('beforeunload')(e);assert.equal(prevented,true);assert.equal(e.returnValue,true);
 h.c.state.records[0].completedAt=now;h.c.refreshActiveActionsGuard();assert.equal(h.handlers.size,0);assert.deepEqual(h.calls,['add','remove']);assert.equal(h.button.hidden,true);
});
test('cancelar saída ou confirmar não altera os registros, tempos, XP ou foco',()=>{
 const {c}=harness({focus:{phase:'focus',name:'Foco',end:now+1000},gameProfile:{xp:40},records:[{page:'Habituar',id:'past',habitTimer:{status:'paused',intervals:[[now-2000,now-1000]]}}]});
 const before=JSON.stringify(c.state);const e={preventDefault(){}};c.warnActiveActionsBeforeUnload(e);assert.equal(JSON.stringify(c.state),before);assert.equal(e.returnValue,true);
});
test('recarga explicitamente autorizada após confirmação de atualização não repete aviso',()=>{
 const h=harness({records:[{page:'Lançar',id:'l',launchTimer:{status:'running'}}]});
 h.c.authorizeConfirmedUpdateReload();let count=0;const e={preventDefault(){count++}};h.c.warnActiveActionsBeforeUnload(e);assert.equal(count,0);h.c.warnActiveActionsBeforeUnload(e);assert.equal(count,1);
});
test('integração com salvamento, perfil inicial e navegação programada',()=>{
 assert.match(source,/storageInvalid=false;if\(typeof refreshActiveActionsGuard==='function'\)try\{refreshActiveActionsGuard\(\)\}/);
 assert.match(source,/function render\(page,privateTarget=null\)\{if\(typeof refreshActiveActionsGuard==='function'\)refreshActiveActionsGuard\(\)/);
 assert.match(source,/openOrbitalControl\(record,date\|\|day\(\),item.slotId\)/);
 assert.match(source,/selectedSlot>=0\?Math.floor\(selectedSlot\/2\):0/);
 assert.match(fs.readFileSync('index.html','utf8'),/id="active-actions-toggle"[^>]+hidden/);
});
test('indicador abre lista paginada e leva à ficha e ao dia da sessão programada',()=>{
 const state={records:[
 {page:'Habituar',id:'h',name:'Hábito',habitSlots:[{id:'c',time:'18:00'}],habitSlotTimers:{'2026-12-22:c':{status:'paused'}}},
 ...Array.from({length:4},(_,i)=>({page:'Fazer',id:'t'+i,name:'Tarefa '+i,started:now-1}))
 ]};
 const h=harness(state),c=h.c,opened=[];
 const node=(tag,text,parent)=>{const n={tag,text,children:[],setAttribute(){},replaceChildren(){this.children=[]},close(){this.open=false},showModal(){this.open=true}};parent?.children.push(n);return n};
 const body=node('body');
 Object.assign(c,{document:{body,getElementById:id=>body.children.find(x=>x.id===id)},el:node,btn:(text,parent,fn)=>{const b=node('button',text,parent);b.onclick=fn;return b},day:()=> '2026-12-23',regionalDate:String,regionalClock:String,openOrbitalControl:(record,date,slot)=>opened.push([record.id,date,slot]),render:()=>{}});
 const all=n=>[n,...n.children.flatMap(all)];
 c.openActiveActions();const d=body.children[0];assert.equal(d.open,true);
 assert.equal(all(d).filter(n=>n.text==='Abrir').length,3);
 all(d).find(n=>n.text==='Próximo').onclick();assert.equal(all(d).filter(n=>n.text==='Abrir').length,2);
 all(d).find(n=>n.text==='Anterior').onclick();all(d).find(n=>n.text==='Abrir').onclick();assert.deepEqual(opened,[['h','2026-12-22','c']]);assert.equal(d.open,false);
});
