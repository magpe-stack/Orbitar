const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {initial,step}=require('../calculator.js');
const run=(...keys)=>keys.reduce(step,initial()).display;
test('four basic operations',()=>{assert.equal(run('2','+','3','='),'5');assert.equal(run('8','−','3','='),'5');assert.equal(run('4','×','3','='),'12');assert.equal(run('8','÷','2','='),'4')});
test('decimal and rounding',()=>assert.equal(run('0',',','1','+','0',',','2','='),'0.3'));
test('unary operations and percentage',()=>{assert.equal(run('9','√x'),'3');assert.equal(run('4','x²'),'16');assert.equal(run('4','1/x'),'0.25');assert.equal(run('2','±'),'-2');assert.equal(run('2','0','0','+','1','0','%','='),'220')});
test('invalid operations and recovery',()=>{assert.equal(run('1','÷','0','='),'Erro');assert.equal(run('1','÷','0','=','7'),'7');assert.equal(run('9','±','√x'),'Erro')});
test('clear, backspace, repeated equals and chaining',()=>{assert.equal(run('1','2','⌫'),'1');assert.equal(run('2','+','9','CE','3','='),'5');assert.equal(run('2','+','3','=','='),'8');assert.equal(run('2','+','3','×','4','='),'20');assert.equal(run('9','C'),'0')});
test('menu and offline integration',()=>{assert.match(fs.readFileSync('app.js','utf8'),/item==='Calculadora'\)openCalculator\(\)/);assert.match(fs.readFileSync('index.html','utf8'),/calculator\.js/);assert.match(fs.readFileSync('service-worker.js','utf8'),/calculator\.js/)});
const {session,command,paste,recall,keyboard}=require('../calculator.js');
test('memory store add subtract recall and clear',()=>{let s=['5','MS','C','2','M+','C','1','M−','MR'].reduce(command,session());assert.equal(s.memory,6);assert.equal(s.value.display,'6');assert.equal(command(s,'MC').memory,null)});
test('memory recall as pending operand',()=>{const s=['3','MS','C','2','+','MR','='].reduce(command,session());assert.equal(s.value.display,'5')});
test('history bounded and reusable',()=>{let s=['2','+','3','='].reduce(command,session());assert.equal(s.history[0].display,'5');for(let i=0;i<60;i++)s=command(s,'=');assert.equal(s.history.length,50);assert.equal(recall(s,1).value.display,s.history[1].display)});
test('paste numeric values only',()=>{const s=session();assert.equal(paste(s,'-12,5').value.display,'-12.5');assert.equal(paste(s,'1e3').value.display,'1000');assert.equal(paste(s,'1+2'),s);assert.equal(paste(s,'Infinity'),s)});
test('keyboard mapping',()=>{assert.equal(keyboard('Enter'),'=');assert.equal(keyboard('*'),'×');assert.equal(keyboard('.'),',');assert.equal(keyboard('Backspace'),'⌫');assert.equal(keyboard('a'),null)});
const {restore,bounds}=require('../calculator.js');
test('restore memory and history without restoring pending calculation',()=>{const r=restore({memory:42,history:[{expression:'2 + 3 =',display:'5'}],geometry:{left:10,top:100,width:340,height:500}});assert.equal(r.session.memory,42);assert.equal(r.session.history[0].display,'5');assert.equal(r.session.value.display,'0');assert.equal(r.geometry.width,340)});
test('reject malformed stored preferences',()=>{const r=restore({memory:'42',history:[null,{expression:'bad',display:'Infinity'}],geometry:{width:-1}});assert.equal(r.session.memory,null);assert.deepEqual(r.session.history,[]);assert.equal(r.geometry,null)});
test('clamp geometry to available viewport',()=>{assert.deepEqual(bounds({left:900,top:800,width:600,height:900},1024,700,100),{left:424,top:108,width:600,height:592})});

test('history pagination clamps and preserves all entries',()=>{const {historyPage}=require('../calculator.js');const h=Array.from({length:50},(_,i)=>i);assert.deepEqual(historyPage(h,99),{index:9,total:10,items:[45,46,47,48,49]});assert.deepEqual(historyPage([],9),{index:0,total:1,items:[]})});
test('compact geometry respects minimum when available',()=>{assert.equal(bounds({left:0,top:100,width:340,height:200},1024,800,100).height,460)});

test('pending calculation survives JSON roundtrip',()=>{const api=require('../calculator.js');let s=api.session();for(const k of ['2','+','3'])s=api.command(s,k);const restored=api.restore(JSON.parse(JSON.stringify(s))).session;assert.deepEqual(restored,s);assert.equal(api.command(restored,'=').value.display,'5');});
test('invalid pending calculation falls back safely',()=>{const api=require('../calculator.js');assert.deepEqual(api.restore({value:{...api.initial(),op:'+',left:null}}).session.value,api.initial());});
