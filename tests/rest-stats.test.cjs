const {test}=require('node:test'),a=require('node:assert/strict'),T=require('../temporal.js');
test('rest is clipped and deduplicated, not work',()=>{const r=[{id:'a',page:'Focar',finished:100,elapsed:100,focusIntervals:[[0,100]],restIntervals:[[100,200],[250,350]]},{id:'b',page:'Focar',restIntervals:[[150,230]]}];a.equal(T.restStats(r,120,300,400).ms,160);a.equal(T.summarize(T.sessions(r,400)).totalMs,100);});
test('invalid or future rest is excluded',()=>{a.equal(T.restStats([{page:'Focar',restIntervals:[[20,10]]},{page:'Focar',restIntervals:[[10,100]]}],0,100,50).ms,0)});
