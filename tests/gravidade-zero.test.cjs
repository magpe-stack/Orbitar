'use strict';
const test=require('node:test'),a=require('node:assert/strict'),G=require('../gravidade-zero.js'),fs=require('node:fs');
const item=(id,extra={})=>({key:String(id),name:'Tarefa '+id,page:'Fazer',date:'2026-12-24',priority:'normal',status:'pending',tagId:'',tagName:'',...extra});
test('only pending/open items by default, optional concluded/inactive, no mutation',()=>{
 const xs=[item(1),item(2,{status:'done'}),item(3,{status:'inactive'}),item(4,{status:'running'})],original=structuredClone(xs);
 a.deepEqual(G.visible(xs).map(x=>x.key),['1','4']);a.equal(G.visible(xs,true).length,4);a.deepEqual(xs,original);
});
test('orbital priority places urgent activity closest to the center and static uses the same positions',()=>{
 const xs=Array.from({length:9},(_,i)=>item(i,{priority:i===5?'urgent':'normal'})),view=G.pageView(xs,{width:800,height:440});
 a.deepEqual([view.cols,view.rows,view.cards.length],[3,3,9]);a.equal(view.cards[0].item.key,'5');a.deepEqual(view.cards[0].cell,{col:2,row:2,index:4});
 a.deepEqual(G.pageView(xs,{width:800,height:440,mode:'static'}),view);
});
test('all modes page without overlap, omissions or duplication, including narrow view',()=>{
 const xs=Array.from({length:34},(_,i)=>item(i,{tagName:i%2?'Casa':'Estudo'}));
 for(const [mode] of G.modes)for(const [width,height] of [[800,440],[510,310],[320,120]]){
  const first=G.pageView(xs,{width,height,mode});const seen=[];
  for(let page=0;page<first.pages;page++){
   const v=G.pageView(xs,{width,height,mode,page}),cells=new Set(v.cards.map(x=>x.cell.row+':'+x.cell.col));
   a.equal(cells.size,v.cards.length);a.ok(v.cards.every(({cell})=>cell.col<=v.cols&&cell.row<=v.rows&&cell.col>0&&cell.row>0));
   seen.push(...v.cards.map(x=>x.item.key));if(mode==='calm')a.equal(v.cards.length,1);
  }
  a.equal(seen.length,xs.length);a.equal(new Set(seen).size,xs.length);
 }
});
test('constellation groups first labels, float positions are deterministic, shrinking clamps page',()=>{
 const xs=[item(1,{tagName:'Zebra'}),item(2,{tagName:'Estudos'}),item(3,{tagName:'Zebra'})];
 a.deepEqual(G.sorted(xs,'constellation').map(x=>x.tagName),['Estudos','Zebra','Zebra']);
 a.deepEqual(G.positions(3,3,'float',2),G.positions(3,3,'float',2));
 a.equal(G.pageView(xs,{mode:'calm',page:99}).page,2);
 a.equal(G.pageView([],{mode:'calm',page:99}).page,0);
});
test('read-only integration uses real filtered rows and existing navigation, theme and reduced motion',()=>{
 const src=fs.readFileSync(require.resolve('../app.js'),'utf8'),module=fs.readFileSync(require.resolve('../gravidade-zero.js'),'utf8'),css=fs.readFileSync(require.resolve('../styles.css'),'utf8'),sw=fs.readFileSync(require.resolve('../service-worker.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 a.match(src,/btn\('Gravidade Zero',historyHead/);a.match(src,/gravityView\.update\(rows\)/);a.match(src,/openOrbitalControl\(record,r.date,r.slotId\|\|null\)/);
 a.match(src,/status:orbitRowStatus\(r,state.records,Date.now\(\)\)/);
 a.doesNotMatch(module,/localStorage|creditGameAction|\bsave\(|\bcommit\(/);
 a.match(css,/prefers-reduced-motion:reduce/);a.match(css,/\.zero-board\[data-paused="true"\]/);a.match(css,/\.zero-card:hover/);a.match(css,/appearance-still\) \.zero-board/);
 a.match(sw,/'\.\/gravidade-zero.js'/);a.match(html,/src="gravidade-zero.js"/);
});
