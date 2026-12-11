const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const s=fs.readFileSync('app.js','utf8');
test('current reset menu is wired to selective reset',()=>{assert.match(s,/item==='Redefinir'\)resetSettingsWindow/);assert.match(s,/if\(!save\(\)\)\{Object.assign\(state,old\);return false\}/);});
