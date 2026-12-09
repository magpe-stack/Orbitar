const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {initial,step}=require('../calculator.js');
const run=(...keys)=>keys.reduce(step,initial()).display;
test('four basic operations',()=>{assert.equal(run('2','+','3','='),'5');assert.equal(run('8','−','3','='),'5');assert.equal(run('4','×','3','='),'12');assert.equal(run('8','÷','2','='),'4')});
test('decimal and rounding',()=>assert.equal(run('0',',','1','+','0',',','2','='),'0.3'));
test('unary operations and percentage',()=>{assert.equal(run('9','√x'),'3');assert.equal(run('4','x²'),'16');assert.equal(run('4','1/x'),'0.25');assert.equal(run('2','±'),'-2');assert.equal(run('2','0','0','+','1','0','%','='),'220')});
test('invalid operations and recovery',()=>{assert.equal(run('1','÷','0','='),'Erro');assert.equal(run('1','÷','0','=','7'),'7');assert.equal(run('9','±','√x'),'Erro')});
test('clear, backspace, repeated equals and chaining',()=>{assert.equal(run('1','2','⌫'),'1');assert.equal(run('2','+','9','CE','3','='),'5');assert.equal(run('2','+','3','=','='),'8');assert.equal(run('2','+','3','×','4','='),'20');assert.equal(run('9','C'),'0')});
test('menu and offline integration',()=>{assert.match(fs.readFileSync('app.js','utf8'),/item==='Calculadora'\)openCalculator\(\)/);assert.match(fs.readFileSync('index.html','utf8'),/calculator\.js/);assert.match(fs.readFileSync('service-worker.js','utf8'),/calculator\.js/)});
