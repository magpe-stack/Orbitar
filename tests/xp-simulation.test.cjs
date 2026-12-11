const {test}=require('node:test'),a=require('node:assert/strict'),{simulate,profiles}=require('../scripts/simular-xp.cjs');
const regular={minutes:120,tasks:5,habits:5,days:5};
test('regular profile and rest weeks',()=>{const r=simulate(regular);a.equal(r.daily,195);a.equal(r.annual,44850);a.equal(r.activeDays,1371);a.equal(r.focusHours,2742);a.ok(r.years>simulate({...regular,weeks:52}).years);});
test('zero activity and completed collection',()=>{a.equal(simulate({...regular,days:0}).years,Infinity);a.equal(simulate({...regular,balance:267300,days:0}).years,0);a.equal(simulate({...regular,minutes:0}).focusHours,0);});
test('profiles and invalid inputs',()=>{a.equal(profiles.length,5);a.throws(()=>simulate({...regular,days:8}),RangeError);a.throws(()=>simulate({...regular,tasks:-1}),RangeError);a.equal(simulate({...regular,balance:267105}).activeDays,1);});
