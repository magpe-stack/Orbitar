'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
const app=read('app.js'),css=read('styles.css'),rs=read('ressignificar/records-ui.js');
test('action view flag is applied from the actual action list and reset on other pages',()=>{
 const group=vm.runInNewContext(app.slice(app.indexOf('const pages='),app.indexOf('let state='))+';actionPages');
 assert.equal(group.length,9);assert.ok(group.includes('Ressignificar'));
 const assignment=app.match(/w\.dataset\.actionView=([^;]+);/)[1];
 for(const page of [...group,'Meu Dia','Arquivo','Identidade','Panorama'])assert.equal(vm.runInNewContext(assignment,{actionPages:group,page}),String(group.includes(page)));
});
test('a single responsive height rule covers action text buttons and editors without resizing icons or orbital markers',()=>{
 const block=css.slice(css.indexOf('/* v1.19.98.1'),css.indexOf('/* v1.20.6 — filtros orbitais'));
 assert.match(block,/--orbitar-action-button-height:max\(38px,2\.25rem\)/);
 assert.match(block,/#workspace\[data-action-view="true"\] button:not\(:where\(\.gravity-marker,\.orbit-entry-toggle,\.action-card-toggle,\.rs-card-open,\.rs-help-toggle,\.rs-help-close,\.orbit-window-heading button\)\)/);
 assert.match(block,/min-height:var\(--orbitar-action-button-height\)/);
 assert.match(block,/\.task-editor,\.habit-editor,\.compact-editor:not\(\.period-form\),\.actual-editor,\.launch-history/);
 assert.match(block,/#workspace\[data-action-view="true"\]>button\{[\s\S]*?vertical-align:middle;margin:4px 6px 4px 0/);
 assert.match(block,/#workspace\[data-action-view="true"\]>\.card-batch-controls\{[\s\S]*?vertical-align:middle;margin:4px 0/);
 assert.doesNotMatch(block,/max-height:|overflow:hidden|white-space:nowrap/);
});
test('Voltar remains intuitive while Crença retains the educational help',()=>{
 assert.doesNotMatch(rs,/guide\.attach\(heading,'crença'/);
 assert.match(rs,/actions\(back,guide,'Voltar','back',\(\)=>navigate\('library'\)\)/);
 assert.match(rs,/actions\(tabs,guide,'Crença','crença'/);
});
