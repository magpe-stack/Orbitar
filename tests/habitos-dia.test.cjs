'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('../temporal.js');
const app=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+1));
const k='2026-12-23',now=+new Date(k+'T23:00:00'),prior='2026-12-22',all=[0,1,2,3,4,5,6];
const base={id:'h',name:'Pausas livres',page:'Habituar',kind:'positive',goal:7,habitScheduleMode:'free',habitPeriod:'Dia',habitUntimed:true,days:all,tagIds:[],logs:{}};
const day=t=>{const d=new Date(t??now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
test('Dia é livre, sem meta e sem teto; outros períodos preservam as metas',()=>{
 assert.equal(T.isDayHabit(base),true);assert.equal(T.habitGoal(base),null);
 let h=base;for(const amount of [1,3,2,8])h={...h,logs:{...h.logs,[k]:T.habitDayLog(h,k,amount)}};
 assert.equal(T.habitProgress([h],h,k,now).total,14);assert.equal(T.habitDayReached(h,14),true);assert.equal(T.habitDayReached(h,0),false);
 assert.equal(T.habitGoal({...base,habitPeriod:'Manhã'}),7);
 assert.equal(T.habitGoal({...base,habitPeriod:undefined,habitUntimed:false}),1);
 assert.equal(T.habitGoal({...base,habitScheduleMode:'scheduled',habitPeriod:undefined,goal:2}),2);
 assert.deepEqual(base.logs,{});
});
test('quantidade numérica acumula, evitações contam e dia seguinte começa separado',()=>{
 let n={...base,kind:'numeric',logs:{[k]:3.5,[prior]:2}};
 assert.equal(T.habitDayLog(n,k,1.25),4.75);assert.equal(T.habitDayLog(n,'2026-12-24',2),2);
 assert.equal(T.habitDayLog({...base,kind:'negative',logs:{[k]:4}},k,3),7);
 for(const value of [NaN,Infinity,-1,0,1.5])assert.throws(()=>T.habitDayLog(base,k,value));
 assert.throws(()=>T.habitDayLog({...base,habitPeriod:'Noite'},k,1));
});
test('preserva registros históricos sem duplicar contribuição de Lançar',()=>{
 const h={...base,logs:{[k]:2},habitCompletions:[{day:k,slotId:'a'},{day:k,slotId:'b'}]};
 const linked={id:'l',page:'Lançar',link:'h',when:now,habitProgressDay:k,habitProgressMode:'positive',progress:1};
 const next={...h,logs:{[k]:T.habitDayLog(h,k,3)}};
 assert.equal(next.logs[k],5);assert.equal(T.habitProgress([next,linked],next,k,now).total,6);
});
test('órbita distingue realização livre de meta e prioriza cronômetro em execução',()=>{
 const c=vm.createContext({OrbitarTemporal:T,day,regionalTime:()=>'',occurrence:()=>0,duration:String});
 vm.runInContext(cut('function orbitHistory(','function orbitBuckets(')+cut('function orbitCardStatus(','function orbitHabitProgress('),c);
 assert.match(c.orbitPlanning([base],k,now)[0].detail,/dia inteiro/);
 assert.equal(c.orbitCardStatus(base,prior,[base],now),'inactive');
 assert.equal(c.orbitCardStatus(base,k,[base],now),'pending');
 const h={...base,logs:{[k]:9}};
 assert.match(c.orbitHistory([h],k,now)[0].detail,/Dia livre · 9/);
 assert.equal(c.orbitPlanning([h],k,now).length,0);assert.equal(c.orbitCardStatus(h,k,[h],now),'done');
 assert.equal(c.orbitCardStatus({...h,habitTimer:{status:'running'}},k,[h],now),'running');
 assert.equal(c.orbitCardStatus({...h,habitTimer:{status:'paused'}},k,[h],now),'paused');
 assert.equal(c.orbitCardStatus({...h,frozen:[k]},k,[h],now),'inactive');
});
test('Dados separa hábitos Dia das porcentagens de metas, preserva quantidades por hábito',()=>{
 const c=vm.createContext({OrbitarTemporal:T});vm.runInContext(cut('function indexHabitLaunches(','function analyticsDiscoveries('),c);
 const h={...base,logs:{[k]:6,[prior]:2}};
 const fixed={...base,id:'fixed',habitPeriod:'Manhã',goal:2,logs:{[k]:2}};
 const out=c.analyticsHabits([h,fixed],7,now);
 assert.equal(out.current.planned,7);assert.equal(out.current.recorded,1);assert.equal(out.current.reached,1);
 assert.equal(out.current.freeRecorded,2);assert.equal(out.current.freeActive,2);
 assert.equal(out.items[0].freeTotal,8);assert.equal(out.items[0].flexible,true);
});
test('validação do backup mantém Dia e rejeita período Dia programado',()=>{
 const c=vm.createContext({OrbitarTemporal:T});vm.runInContext(cut('const palettes=','const menus=')+cut('function orbitStatusOptions(','function orbitRowStatus(')+cut('function validateMapear(','function dailyBackupName('),c);
 const backup={version:1,theme:'Original',dark:false,grade:15,tags:[],records:[base]};
 assert.equal(c.validateBackup(backup).records[0].habitPeriod,'Dia');
 assert.throws(()=>c.validateBackup({...backup,records:[{...base,habitScheduleMode:'scheduled',habitSlots:[{id:'s',period:'Manhã',time:'08:00'}],goal:1}]}));
 assert.throws(()=>c.validateBackup({...backup,records:[{...base,habitPeriod:'Aleatório'}]}));
});
test('editor exibe Dia em Livre e desativa meta, sem criar horário artificial',()=>{
 const e=cut('function editor(','function streak(');
 assert.match(e,/\['Dia','Dia'\]/);assert.match(e,/goal\.disabled=isDay\(\)/);assert.match(e,/goal\.parentElement\.hidden=isDay\(\)/);
 assert.match(e,/if\(option\.value==='Dia'\)option\.disabled=scheduled/);
 assert.match(e,/habitPeriod:scheduleMode\.value==='free'\?period\.value:undefined/);
 assert.match(e,/slotList\.hidden=!scheduled;addButton\.hidden=!scheduled/);
});
class Node{
 constructor(tag,text){this.tagName=tag.toUpperCase();this.textContent=text??'';this.children=[];this.dataset={};this.className='';}
 append(n){this.children.push(n);}replaceChildren(){this.children=[];}
 descendants(){return this.children.flatMap(n=>[n,...n.descendants()]);}
 checkValidity(){return true;}
}
test('registrar duas sessões manuais do mesmo dia soma realizações e mantém intervalos reais',()=>{
 const h={...base,habitUntimed:false,logs:{[k]:2}},ui={errors:[],sessions:0};
 const c=vm.createContext({OrbitarTemporal:T,state:{records:[h]},day,duration:String,regionalDate:day,regionalStamp:String,localDateTime:()=>'',Date:{now:()=>now},crypto:{randomUUID:()=>String(++ui.sessions)},alert:e=>ui.errors.push(e),confirm:()=>true,$:()=>({}),el:(tag,text,parent)=>{const e=new Node(tag,text);parent?.append(e);return e;},btn:(text,parent,fn)=>{const e=new Node('button',text);parent.append(e);e.onclick=fn;return e;},commit:r=>{c.state.records=[r];return true;},actualDialog:(_,fn)=>{ui.register=fn;}});
 vm.runInContext(cut('function renderHabitTime(','function renderTaskTime('),c);
 for(const [i,count] of [2,3].entries()){
  const host=new Node('div'),n=new Node('input');n.value=String(count);
  c.renderHabitTime(host,c.state.records[0],n,k);
  host.descendants().find(x=>x.tagName==='BUTTON'&&x.textContent==='Registrar').onclick();
  const start=+new Date(k+'T'+(i===0?'08':'19')+':00:00');assert.equal(ui.register(start,start+60000),true);
 }
 const saved=c.state.records[0];assert.equal(saved.logs[k],7);assert.equal(saved.habitSessions.length,2);
 assert.equal(T.habitProgress([saved],saved,k,now).total,7);assert.equal(ui.errors.length,0);
});
