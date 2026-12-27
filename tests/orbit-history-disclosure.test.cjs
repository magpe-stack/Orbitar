'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),s=read('app.js'),css=read('styles.css');
test('título retrátil com aria-controls, chevron, contagem e corpo separado dos controles',()=>{
 assert.match(s,/historyToggle\.setAttribute\('aria-controls','orbit-history-body'\)/);
 assert.match(s,/historyBody\.id='orbit-history-body'/);
 assert.match(s,/historyToggle\.setAttribute\('aria-expanded',String\(expanded\)\);historyBody\.hidden=!expanded;historyCount\.hidden=expanded/);
 assert.match(s,/const historyHead=el\('div',undefined,historyBody\)/);
 assert.match(s,/const entries=el\('div',undefined,historyBody\)/);
 assert.match(s,/btn\('Gravidade Zero',historyHead,\(\)=>enterGravity\(\)\)/);
 assert.match(css,/\.orbit-history-toggle::after\{[^}]*transform:rotate\(-45deg\)/);
 assert.match(css,/\.orbit-history-toggle\[aria-expanded="true"\]::after\{transform:rotate\(45deg\)/);
 assert.match(css,/\.orbit-history-body\[hidden\],\.orbit-history-count\[hidden\]\{display:none!important\}/);
 assert.match(css,/\.orbit-history-count\{[^}]*white-space:nowrap/);
 assert.match(css,/\.orbit-history-name\{[^}]*white-space:nowrap/);
});
