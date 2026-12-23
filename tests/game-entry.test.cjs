const { test }=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const s=fs.readFileSync('app.js','utf8');
function harness(gameProfile,save=()=>true){
 const calls=[],c=vm.createContext({state:{gameProfile},save,render:p=>calls.push(p),gameSettingsWindow:()=>calls.push('Configurações')});
 vm.runInContext(s.slice(s.indexOf('function gameCatalog('),s.indexOf('function gameSettingsWindow('))+s.slice(s.indexOf('function openGame('),s.indexOf('function gameNav(')),c);
 return {c,calls};
}
test('gamificação desativada continua abrindo ativação',()=>{const {c,calls}=harness({enabled:false,name:'Naldo',avatar:3});c.openGame();assert.deepEqual(calls,['Configurações']);});
test('nome vazio ou avatar ausente conserva a entrada Início',()=>{
 for(const p of [{},{name:'Naldo'},{avatar:3},{name:'   ',avatar:3},{name:'Naldo',avatar:0},{name:'Naldo',avatar:13}]){
  const {c,calls}=harness({enabled:true,...p});c.openGame();assert.deepEqual(calls,['Início']);
 }
});
test('primeiro cadastro salvo em qualquer ordem abre Identidade no próximo clique',()=>{
 for(const patches of [[{name:'Naldo'},{avatar:3}],[{avatar:12},{name:'Naldo'}]]){
  const {c,calls}=harness({enabled:true});
  c.openGame();assert.equal(c.updateGameProfile(patches[0]),true);c.openGame();
  assert.equal(c.updateGameProfile(patches[1]),true);c.openGame();
  assert.deepEqual(calls,['Início','Início','Identidade']);
 }
});
test('perfil de versões anteriores e perfil restaurado conservam Identidade sem nova configuração',()=>{
 const {c}=harness({enabled:true,name:'Naldo',avatar:1,xp:500});const saved=JSON.parse(JSON.stringify(c.validateGameProfile(c.state.gameProfile)));
 const h=harness(saved);h.c.openGame();h.c.openGame();assert.deepEqual(h.calls,['Identidade','Identidade']);assert.equal(h.c.state.gameProfile.xp,500);
});
test('falha de gravação não conclui cadastro',()=>{
 const {c,calls}=harness({enabled:true,name:'Naldo'},()=>false);assert.equal(c.updateGameProfile({avatar:4}),false);c.openGame();assert.deepEqual(calls,['Início']);
});
test('navegação direta das quatro abas continua independente da entrada pelo menu',()=>{
 assert.match(s,/\['Início','Identidade','Loja','Galeria'\]\)\{const b=btn\(name,nav,\(\)=>render\(name\)\)/);
 assert.match(s,/id='game-menu'/);assert.match(s,/openGame\(\)\}\);b\.id='game-menu'/);
});
