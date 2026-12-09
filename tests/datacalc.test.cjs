const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../datacalc.js');
test('direct historical date and paste',()=>{for(const s of ['15/06/1939','1939-06-15','15061939'])a.equal(D.format(D.parse(s)),'15/06/1939')});
test('civil bounds and leap centuries',()=>{a.equal(D.format(D.parse('01/01/0001')),'01/01/0001');a.equal(D.format(D.parse('31/12/9999')),'31/12/9999');a.equal(D.parse('29/02/1900'),null);a.notEqual(D.parse('29/02/2000'),null);a.equal(D.parse('31/02/2026'),null)});
test('month clamp and bounds',()=>{a.equal(D.format(D.shift(D.parse('31/01/2024'),1)),'29/02/2024');a.equal(D.shift(D.parse('31/12/9999'),0,1),null)});
test('signed interval and invalid',()=>{const x=D.parse('31/12/2026'),y=D.parse('01/01/2027');a.equal(D.difference(x,y),1);a.equal(D.difference(y,x),-1);a.equal(D.difference(x,x),0);a.equal(D.difference(null,x),null)});
test('age historical and reversed',()=>{a.deepEqual(D.duration(D.parse('15/06/1939'),D.parse('09/12/2026')),{years:87,months:5,totalMonths:1049,days:24,totalDays:D.difference(D.parse('15/06/1939'),D.parse('09/12/2026'))});a.equal(D.duration(D.today(),D.parse('01/01/0001')),null)});
test('compound shift and leap birthday',()=>{a.equal(D.format(D.shift(D.parse('31/01/2024'),1,8)),'08/03/2024');a.equal(D.duration(D.parse('29/02/2000'),D.parse('28/02/2001')).years,1)});
test('ISO year boundary and ordinal',()=>{const v=D.info(D.parse('01/01/2021'));a.equal(v.isoWeek,53);a.equal(v.isoYear,2020);a.equal(v.ordinal,1);a.equal(D.info(D.parse('31/12/9999')).remaining,0)});
