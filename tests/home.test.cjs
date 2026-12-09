const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync('app.js','utf8');
test('startup renders Orbitar by default',()=>{assert.match(s,/let current='Orbitar';/);assert.match(s,/updateSidebar\(\);renderTags\(\);theme\(\);render\(current\)/);});
