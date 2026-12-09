const assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('styles.css','utf8'),js=fs.readFileSync('app.js','utf8');
assert.match(css,/#workspace\{[^}]*max-width:none;width:100%;margin:0;align-self:start/);
assert.match(css,/#workspace>h2:first-child\{margin:0 0 16px/);
assert.match(css,/#workspace>h2:first-child\+p\{margin:0 0 20px/);
assert.match(css,/\.isolated #workspace\{[^}]*place-content:center/);
assert.match(js,/const pageChanged=current!==page/);
assert.match(js,/if\(pageChanged\)\{w.scrollTop=0;window.scrollTo\(0,0\)\}/);
console.log('6 verificações estruturais de layout aprovadas');
