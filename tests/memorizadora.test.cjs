const {test}=require('node:test'),assert=require('node:assert/strict'),m=require('../memorizadora.js');
test('cards normalize and copy independently',()=>{const x={cards:[{id:'a',front:' Pergunta ',back:'Resposta'}]};const y=m.validate(x);assert.equal(y.decks[0].cards[0].front,'Pergunta');y.decks[0].cards[0].back='Outra';assert.equal(x.cards[0].back,'Resposta');assert.deepEqual(m.validate(null).decks[0].cards,[])});
test('invalid cards and duplicate ids rejected',()=>{const c={id:'a',front:'Q',back:'A'};assert.throws(()=>m.validate({cards:[c,c]}));assert.throws(()=>m.card({...c,back:' '}));assert.throws(()=>m.card({...c,front:'x'.repeat(501)}))});

test("multiple decks validate independently",()=>{const x={current:"b",decks:[{id:"a",name:"A",cards:[]},{id:"b",name:"B",cards:[{id:"c",front:"Q",back:"A"}]}]};assert.deepEqual(m.validate(x),x);assert.throws(()=>m.validate({...x,current:"missing"}));assert.throws(()=>m.validate({...x,decks:[x.decks[0],x.decks[0]]}));});

test('study queue is limited and independent',()=>{const xs=['a','b','c'].map(id=>({id,front:'Q',back:'A'}));assert.deepEqual(m.session(xs,2).map(c=>c.id),['a','b']);assert.deepEqual(m.session(xs,2,true,()=>0).map(c=>c.id),['b','c']);assert.equal(xs[0].id,'a');assert.throws(()=>m.session(xs,0));});
test('study ratings summarize all four levels',()=>{assert.deepEqual(m.result(['again','hard','good','easy','good']),{again:1,hard:1,good:2,easy:1,total:5});assert.throws(()=>m.result(['invalid']));});
