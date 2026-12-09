const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('styles.css','utf8'),js=fs.readFileSync('app.js','utf8');
test('header is outside independent workspace scrolling',()=>{assert.match(css,/#desktop>header\{flex:none;position:relative;z-index:10\}/);assert.match(css,/#workspace\{height:100%;[^}]*overflow-y:auto/);assert.match(css,/html,body\{height:100%;overflow:hidden\}/)});
test('floating orbit respects header boundary',()=>{const bounds=new Function(js.slice(js.indexOf('function orbitWindowBounds'),js.indexOf('const orbitActionColors'))+';return orbitWindowBounds')();assert.equal(bounds(50,0,320,300,1200,800,100).y,100);assert.equal(bounds(50,900,320,300,1200,800,100).y,488)});
