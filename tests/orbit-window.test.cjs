const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('app.js','utf8');
const bounds=new Function(src.slice(src.indexOf('function orbitWindowBounds'),src.indexOf('function setupOrbitWindow'))+';return orbitWindowBounds')();
assert.deepEqual(bounds(50,60,320,300,1000,800),{x:50,y:60,width:320});
assert.deepEqual(bounds(-100,-20,100,300,1000,800),{x:12,y:12,width:280});
assert.deepEqual(bounds(900,900,500,300,1000,800),{x:488,y:488,width:500});
assert.deepEqual(bounds(100,100,900,500,400,400),{x:12,y:12,width:376});
console.log('4 verificações de geometria aprovadas');

const mode=new Function(src.slice(src.indexOf('function orbitWindowMode'),src.indexOf('function setupOrbitWindow'))+';return orbitWindowMode')();
for(const v of ['floating','docked','collapsed'])assert.equal(mode(v),v);
assert.equal(mode('invalid'),'floating');assert.equal(mode(null),'floating');
console.log('5 verificações de modo aprovadas');
const allowed=new Function(src.slice(src.indexOf('function orbitGestureAllowed'),src.indexOf('function setupOrbitWindow'))+';return orbitGestureAllowed')();
assert.equal(allowed('resize',true),true);
assert.equal(allowed('move',true),false);
assert.equal(allowed('move',false),true);
console.log('3 verificações de início de gesto aprovadas');
