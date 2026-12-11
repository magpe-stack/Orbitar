const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('styles.css','utf8');
test('paleta local da gamificação e exceção museológica',()=>{a.match(css,/\.game-panel\{--surface:#211a36;--bg:#151323;--ink:#f6eedf;--accent:#f4dfb7/);a.match(css,/\.game-panel \.game-museum-label\{--ink:#35283b;--surface:#eee2ca/);a.match(css,/\.game-panel \.game-identity-card\{background:#211a36;color:#f6eedf/);});
