const {test}=require('node:test'),assert=require('node:assert/strict'),O=require('../orcadora.js');
test('Orçadeira rounds each line in integer cents',()=>{assert.equal(O.line(O.item('A','1,005','1,00')),101);assert.equal(O.total([O.item('A',3,'0,10'),O.item('B',1,'0,20')]),50)});
test('Orçadeira rejects invalid quantities and prices',()=>{for(const [q,p] of [[0,1],[-1,1],[1,'1.001'],['1e3',1],[1,-1]])assert.throws(()=>O.item('A',q,p));assert.throws(()=>O.item('',1,1))});
