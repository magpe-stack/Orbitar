const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../datacalc.js');
test('direct historical date and paste',()=>{for(const s of ['15/06/1939','1939-06-15','15061939'])a.equal(D.format(D.parse(s)),'15/06/1939')});
test('civil bounds and leap centuries',()=>{a.equal(D.format(D.parse('01/01/0001')),'01/01/0001');a.equal(D.format(D.parse('31/12/9999')),'31/12/9999');a.equal(D.parse('29/02/1900'),null);a.notEqual(D.parse('29/02/2000'),null);a.equal(D.parse('31/02/2026'),null)});
test('month clamp and bounds',()=>{a.equal(D.format(D.shift(D.parse('31/01/2024'),1)),'29/02/2024');a.equal(D.shift(D.parse('31/12/9999'),0,1),null)});
test('signed interval and invalid',()=>{const x=D.parse('31/12/2026'),y=D.parse('01/01/2027');a.equal(D.difference(x,y),1);a.equal(D.difference(y,x),-1);a.equal(D.difference(x,x),0);a.equal(D.difference(null,x),null)});
