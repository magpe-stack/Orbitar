const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const s=fs.readFileSync('app.js','utf8'), c=vm.createContext({});vm.runInContext(s.slice(s.indexOf('function validHabitSchedule('),s.indexOf('function validateBackup(')),c);const valid=c.validHabitSchedule;
const slot={id:'s',period:'Manhã',time:'08:00',minutes:10},r={id:'h',habitScheduleMode:'scheduled',goal:1,habitSlots:[slot]};
test('legacy and scheduled habits accepted',()=>{assert.equal(valid({}),true);assert.equal(valid(r),true)});
test('reject invalid time, goal and duplicate slot',()=>{assert.equal(valid({...r,habitSlots:[{...slot,time:'25:00'}]}),false);assert.equal(valid({...r,goal:2}),false);assert.equal(valid({...r,goal:2,habitSlots:[slot,slot]}),false)});
test('completion history survives deleted slot and rejects duplicate keys',()=>{const x={key:'2026-12-14:old',day:'2026-12-14',slotId:'old',time:'09:00',completedAt:100};assert.equal(valid({...r,habitCompletions:[x]}),true);assert.equal(valid({...r,habitCompletions:[x,x]}),false)});
test('timer persistence validates identity and intervals',()=>{const t={id:'h',action:'Habituar',plannedMs:600000,status:'paused',started:null,intervals:[[1,2]]};assert.equal(valid({...r,habitSlotTimers:{'2026-12-14:s':t}}),true);assert.equal(valid({...r,habitSlotTimers:{'2026-12-14:s':{...t,id:'wrong'}}}),false)});
