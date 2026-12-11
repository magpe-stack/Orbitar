const {test}=require('node:test'),a=require('node:assert/strict'),{compare}=require('../scripts/equilibrar-xp.cjs');
const regular={minutes:120,tasks:5,habits:5,days:5};
test('scenario preserves baseline and models active-day bonus',()=>{const r=compare(regular);a.equal(r.daily,295);a.equal(r.annual,67850);a.equal(r.years,267300/67850);a.equal(compare(regular,0).years,r.baseYears);});
test('no activity, no bonus; no calendar penalty',()=>{a.equal(compare({...regular,minutes:0,tasks:0,habits:0}).annual,0);a.equal(compare({...regular,days:0}).years,Infinity);a.equal(compare({...regular,balance:267300}).years,0);a.throws(()=>compare(regular,-1),RangeError);});
