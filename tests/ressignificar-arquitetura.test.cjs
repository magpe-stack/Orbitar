'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const plan=JSON.parse(read('docs/ressignificar/integracoes.json')),doc=read('docs/ressignificar/ARQUITETURA.md');
test('roadmap contains 25 ordered and unique releases, with all 25 stages including final refinement',()=>{
 assert.equal(plan.correcaoPIN.versao,'1.19.93.1');assert.equal(plan.correcaoPIN.aposMarco,13);assert.equal(plan.versaoBase,'1.19.73');assert.equal(plan.versaoMarco,'1.20.5');assert.equal(plan.estado,'percurso-completo');assert.equal(plan.disponivel,true);
 assert.deepEqual(plan.marcos.map(x=>x.etapa),Array.from({length:25},(_,i)=>i+1));
 assert.equal(new Set(plan.marcos.map(x=>x.versao)).size,25);
 for(let i=0;i<9;i++)assert.equal(plan.marcos[i].versao,'1.19.'+(74+i));for(let i=9;i<25;i++){const n=88+i-9+(i>=12?2:0);assert.equal(plan.marcos[i].versao,n<100?'1.19.'+n:'1.20.'+(n-100));}
 assert.equal(plan.refinamentoBiblioteca.versao,'1.19.91');assert.equal(plan.refinamentoBiblioteca.aposMarco,12);assert.equal(plan.refinamentoBiblioteca.estado,'concluido');assert.equal(plan.refinamentoPaginacao.versao,'1.19.92');assert.equal(plan.refinamentoPaginacao.estado,'concluido');assert.equal(plan.revisaoVisual.aposMarco,9);assert.equal(plan.revisaoVisual.marcos.length,5);assert.equal(plan.revisaoVisual.marcos[0].estado,'concluido');assert.equal(plan.revisaoVisual.marcos[1].estado,'concluido');assert.equal(plan.revisaoVisual.marcos[2].estado,'concluido');assert.equal(plan.revisaoVisual.marcos[3].estado,'concluido');assert.equal(plan.revisaoVisual.marcos[4].estado,'concluido');
 assert.equal(plan.marcos[24].versao,'1.20.5');assert.equal(plan.marcos[0].estado,'concluido');assert.equal(plan.marcos[1].estado,'concluido');assert.equal(plan.marcos[2].estado,'concluido');assert.equal(plan.marcos[3].estado,'concluido');assert.equal(plan.paginaDisponivel,true);assert.equal(plan.implementacaoMarco4.dadosReaisLiberados,false);assert.equal(plan.marcos[4].estado,'concluido');assert.equal(plan.implementacaoMarco5.dadosReaisLiberados,false);assert.equal(plan.marcos[5].estado,'concluido');assert.equal(plan.implementacaoMarco6.dadosReaisLiberados,true);assert.equal(plan.implementacaoMarco6.xpLiberado,false);assert.equal(plan.marcos[6].estado,'concluido');assert.equal(plan.implementacaoMarco7.dadosReaisLiberados,true);assert.equal(plan.implementacaoMarco7.xpLiberado,false);assert.equal(plan.marcos[7].estado,'concluido');assert.equal(plan.implementacaoMarco8.dadosReaisLiberados,true);assert.equal(plan.implementacaoMarco8.xpLiberado,false);assert.equal(plan.marcos[8].estado,'concluido');assert.equal(plan.implementacaoMarco9.dadosReaisLiberados,true);assert.equal(plan.implementacaoMarco9.xpLiberado,false);assert.equal(plan.marcos[9].estado,'concluido');assert.equal(plan.implementacaoMarco10.dadosReaisLiberados,true);assert.equal(plan.implementacaoMarco10.xpLiberado,false);assert.equal(plan.marcos[10].estado,'concluido');assert.equal(plan.implementacaoMarco11.dadosReaisLiberados,true);assert.equal(plan.implementacaoMarco11.xpLiberado,false);assert.equal(plan.marcos[11].estado,'concluido');assert.equal(plan.implementacaoMarco12.dadosReaisLiberados,true);assert.equal(plan.implementacaoMarco12.xpLiberado,false);assert.equal(plan.marcos[12].estado,'concluido');assert.equal(plan.implementacaoMarco13.xpLiberado,false);assert.equal(plan.marcos[13].estado,'concluido');assert.equal(plan.implementacaoMarco14.xpLiberado,false);assert.equal(plan.marcos[14].estado,'concluido');assert.equal(plan.implementacaoMarco15.xpLiberado,false);assert.equal(plan.marcos[15].estado,'concluido');assert.equal(plan.implementacaoMarco16.xpLiberado,false);assert.equal(plan.marcos[16].estado,'concluido');assert.equal(plan.implementacaoMarco17.xpLiberado,false);assert.equal(plan.marcos[17].estado,'concluido');assert.equal(plan.implementacaoMarco18.xpLiberado,false);assert.equal(plan.marcos[18].estado,'concluido');assert.equal(plan.implementacaoMarco19.xpLiberado,false);assert.equal(plan.marcos[19].estado,'concluido');assert.equal(plan.implementacaoMarco20.xpLiberado,false);assert.equal(plan.marcos[20].estado,'concluido');assert.equal(plan.implementacaoMarco21.xpLiberado,false);assert.equal(plan.marcos[21].estado,'concluido');assert.equal(plan.implementacaoMarco22.xpLiberado,true);assert.equal(plan.marcos[22].estado,'concluido');assert.equal(plan.implementacaoMarco23.xpLiberado,true);assert.equal(plan.marcos[23].estado,'concluido');assert.equal(plan.implementacaoMarco24.xpLiberado,true);assert.ok(plan.marcos.every(x=>x.estado==='concluido'));assert.equal(plan.implementacaoMarco25.xpLiberado,true);assert.equal(plan.implementacaoMarco3.dadosReaisLiberados,false);for(const p of plan.implementacaoMarco3.modulos)assert.ok(read(p).length>1000);
 assert.match(doc,/o cadastro privado inicial está disponível/);
});
test('inventory traces actual integration points to existing repository files',()=>{
 const ids=new Set();let anchors=0;
 for(const g of plan.integracoes){assert.ok(g.id&&!ids.has(g.id),g.id);ids.add(g.id);assert.ok(Number.isInteger(g.etapa)&&g.etapa>=1&&g.etapa<=25);assert.ok(g.contrato.length>10);assert.ok(g.ancoras.length);
  const src=read(g.arquivo);for(const a of g.ancoras){assert.ok(src.includes(a),g.arquivo+' missing '+a);anchors++}
 }
 assert.equal(ids.size,21);assert.equal(anchors,97);
});
test('spec keeps first-person reflection and safety, privacy and non-diagnostic purpose explicit',()=>{
 for(const pattern of [/Não afirmar que a ferramenta trata doenças/,/não será enviad[ao]|Nenhuma transmissão ao provedor/,/não persistir projeções textuais/,/PIN curto existente não garante/,/falha fechada/,/independentemente da escolha de incluir credenciais/,/sem humor em sofrimento pessoal/,/sem recursão|evitar recursão/])assert.match(doc,pattern);
 assert.ok(plan.fonte.endsWith('b4XEHUTnI4w'));
});
test('architecture requires My Day timestamps without assumed duration, non-duplicated time/XP, and contextual help',()=>{
 for(const pattern of [/mesmo se a coleta analítica geral estiver desligada/,/total é 35 minutos, e não 45/,/3\.600\.000 unidades internas = 1 XP/,/null.*travessão/,/Dados > Ressignificações/,/ao menos um exemplo concreto fictício/,/aria-expanded/,/todos os campos e botões próprios/,/Nenhum conteúdo é cortado/])assert.match(doc,pattern);
});
test('manual describes private registration and preserves legacy record types',()=>{
 assert.match(read('README.md'),/cadastro privado de crenças/);
 const app=read('app.js');const menu=app.match(/const pages=\[([^\]]+)\]/)[1];assert.doesNotMatch(menu,/Ressignificar/);assert.match(read('index.html'),/src="ressignificar\/ui.js"/);for(const file of ['model','vault','store','bridge','records-ui'])assert.ok(read('index.html').includes('src="ressignificar/'+file+'.js"'));
});

test('hotfix version sorts after 1.19.93 but before the planned 1.19.94',()=>{
 const vm=require('node:vm'),app=read('app.js'),match=app.match(/function compareOrbitarVersions\(a,b\)\{[^\n]+\}/);
 const compare=vm.runInNewContext('('+match[0]+')');
 assert.equal(compare('1.19.93.1','1.19.93'),1);assert.equal(compare('1.19.94','1.19.93.1'),1);assert.equal(compare('1.19.98.1','1.19.98'),1);assert.equal(compare('1.19.99','1.19.98.1'),1);
 assert.equal(compare('1.19.99.1','1.19.99'),1);assert.equal(compare('1.20.0','1.19.99.1'),1);assert.equal(plan.correcaoAutenticacao.versao,'1.19.99.1');assert.match(read('version.js'),/'1\.20\.5'/);
});
