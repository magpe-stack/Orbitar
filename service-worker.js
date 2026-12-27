// Marco 24 — 1.20.4: integridade do backup e núcleo offline da versão.
importScripts('./version.js');
const CACHE='orbitar-v'+ORBITAR_VERSION;
const ASSETS=["./ressignificar/model.js","./ressignificar/vault.js","./ressignificar/store.js","./ressignificar/bridge.js","./ressignificar/projections.js","./ressignificar/data.js","./ressignificar/links.js","./ressignificar/orbit-ui.js","./ressignificar/records-ui.js","./ressignificar/help.js","./ressignificar/data-ui.js","./ressignificar/related-data.js","./ressignificar/related-data-ui.js","./ressignificar/ui.js","./ressignificar/ui.css","./docs/ressignificar/prototipo.html","./temporal.js","./splash.js","./splash.css","./orbit/vault.js","./orbit/heads.js","./orbit/emotional.js","./orbit-window.js","./orbit-window.css","./orbit/architecture.js",'./','./index.html','./manual.html','./faq.html','./styles.css','./tool-design.css','./app.js','./gravidade-zero.js','./netreviews.js','./version.js','./backup-integrity.js','./conversora.js','./periodizadora.js','./memorizadora.js','./cronografadora.js','./cronografadora-pdf.js','./calculator.js','./orcadora.js','./orcadora-pdf.js','./datacalc.js','./date-input.js','./mapear/index.html','./mapear/app.js','./mapear/pdf.js','./mapear/style.css','./manifest.json','./assets/icons/icon-192.png','./assets/icons/icon-512.png','./assets/avatars/01-avatar-masculino.png','./assets/avatars/02-avatar-feminino.png','./assets/avatars/03-avatar-masculino.png','./assets/avatars/04-avatar-feminino.png','./assets/avatars/05-avatar-masculino.png','./assets/avatars/06-avatar-feminino.png','./assets/avatars/07-avatar-masculino.png','./assets/avatars/08-avatar-feminino.png','./assets/avatars/09-avatar-masculino.png','./assets/avatars/10-avatar-feminino.png','./assets/avatars/11-avatar-masculino.png','./assets/avatars/12-avatar-feminino.png',"./assets/loja/armas/01-espada-acao.png","./assets/loja/armas/02-arco-foco.png","./assets/loja/armas/03-martelo-disciplina.png","./assets/loja/armas/04-lanca-constancia.png","./assets/loja/armas/05-escudo-equilibrio.png","./assets/loja/armas/06-cajado-descoberta.png","./assets/loja/armas/07-grimorio-conhecimento.png","./assets/loja/armas/08-pincel-criacao.png","./assets/loja/armas/09-machado-superacao.png","./assets/loja/armas/10-lanterna-sabedoria.png","./assets/loja/armas/11-lira-plenitude.png","./assets/loja/armas/12-ampulheta-transcendencia.png","./assets/loja/elixires/01-foco.png","./assets/loja/elixires/02-disciplina.png","./assets/loja/elixires/03-motivacao.png","./assets/loja/elixires/04-persistencia.png","./assets/loja/elixires/05-coragem.png","./assets/loja/elixires/06-determinacao.png","./assets/loja/elixires/07-resiliencia.png","./assets/loja/elixires/08-superacao.png","./assets/loja/elixires/09-autoconfianca.png","./assets/loja/elixires/10-paciencia.png","./assets/loja/elixires/11-equilibrio.png","./assets/loja/elixires/12-serenidade.png","./assets/loja/elixires/13-clareza.png","./assets/loja/elixires/14-criatividade.png","./assets/loja/elixires/15-produtividade.png","./assets/loja/elixires/16-organizacao.png","./assets/loja/elixires/17-planejamento.png","./assets/loja/elixires/18-gestao.png","./assets/loja/elixires/19-aprendizado.png","./assets/loja/elixires/20-memoria.png","./assets/loja/elixires/21-concentracao.png","./assets/loja/elixires/22-inteligencia.png","./assets/loja/elixires/23-sabedoria.png","./assets/loja/elixires/24-reflexao.png","./assets/loja/elixires/25-autoconhecimento.png","./assets/loja/elixires/26-proposito.png","./assets/loja/elixires/27-evolucao.png","./assets/loja/elixires/28-saude.png","./assets/loja/elixires/29-energia.png","./assets/loja/elixires/30-vitalidade.png","./assets/loja/elixires/31-sono.png","./assets/loja/elixires/32-recuperacao.png","./assets/loja/elixires/33-bem-estar.png","./assets/loja/elixires/34-alegria.png","./assets/loja/elixires/35-gratidao.png","./assets/loja/elixires/36-relacionamento.png","./assets/loja/jaquetas/01-despertar.png","./assets/loja/jaquetas/02-intencao.png","./assets/loja/jaquetas/03-disciplina.png","./assets/loja/jaquetas/04-constancia.png","./assets/loja/jaquetas/05-equilibrio.png","./assets/loja/jaquetas/06-descoberta.png","./assets/loja/jaquetas/07-conhecimento.png","./assets/loja/jaquetas/08-criacao.png","./assets/loja/jaquetas/09-superacao.png","./assets/loja/jaquetas/10-sabedoria.png","./assets/loja/jaquetas/11-plenitude.png","./assets/loja/jaquetas/12-transcendencia.png","./assets/galeria/portas/01-cosmos.png","./assets/galeria/portas/02-mundos.png","./assets/galeria/portas/03-natureza.png","./assets/galeria/portas/04-abismos.png","./assets/galeria/portas/05-tempo.png","./assets/galeria/portas/06-mitos.png","./assets/galeria/portas/07-sonhos.png","./assets/galeria/portas/08-geometria.png","./assets/galeria/portas/09-consciencia.png","./assets/galeria/portas/10-futuros.png","./assets/galeria/portas/11-essencias.png","./assets/galeria/portas/12-jornadas.png","./assets/galeria/cosmos/01-galaxia-espiral.png","./assets/galeria/cosmos/02-pilares-estelares.png","./assets/galeria/cosmos/03-eclipse.png","./assets/galeria/cosmos/04-nebulosa.png","./assets/galeria/cosmos/05-planeta-anelado.png","./assets/galeria/cosmos/06-buraco-negro.png","./assets/galeria/cosmos/07-galaxias-em-colisao.png","./assets/galeria/cosmos/08-supernova.png","./assets/galeria/cosmos/09-bercario-estelar.png","./assets/galeria/cosmos/10-sistema-planetario.png","./assets/galeria/cosmos/11-teia-cosmica.png","./assets/galeria/cosmos/12-aglomerado-de-galaxias.png","./assets/galeria/mundos/01-montanhas-alienigenas.png","./assets/galeria/mundos/02-cidade-suspensa.png","./assets/galeria/mundos/03-civilizacao-das-cupulas.png","./assets/galeria/mundos/04-mundo-glacial.png","./assets/galeria/mundos/05-planeta-vulcanico.png","./assets/galeria/mundos/06-floresta-de-gigantes.png","./assets/galeria/mundos/07-deserto-extraterrestre.png","./assets/galeria/mundos/08-costa-alienigena.png","./assets/galeria/mundos/09-vale-dos-cristais.png","./assets/galeria/mundos/10-ilhas-flutuantes.png","./assets/galeria/mundos/11-horizonte-anelado.png","./assets/galeria/mundos/12-cavernas-colossais.png","./assets/galeria/natureza/01-montanhas.png","./assets/galeria/natureza/02-cachoeira.png","./assets/galeria/natureza/03-arvore-ancestral.png","./assets/galeria/natureza/04-litoral.png","./assets/galeria/natureza/05-dunas.png","./assets/galeria/natureza/06-aurora.png","./assets/galeria/natureza/07-floresta-tropical.png","./assets/galeria/natureza/08-girassois.png","./assets/galeria/natureza/09-tempestade.png","./assets/galeria/natureza/10-lago-sereno.png","./assets/galeria/natureza/11-geleira.png","./assets/galeria/natureza/12-vulcao.png","./assets/galeria/abismos/01-baleias.png","./assets/galeria/abismos/02-aguas-vivas.png","./assets/galeria/abismos/03-recife.png","./assets/galeria/abismos/04-naufragio.png","./assets/galeria/abismos/05-polvo.png","./assets/galeria/abismos/06-peixe-abissal.png","./assets/galeria/abismos/07-manta.png","./assets/galeria/abismos/08-caverna.png","./assets/galeria/abismos/09-cardume.png","./assets/galeria/abismos/10-fontes-hidrotermais.png","./assets/galeria/abismos/11-fossa-abissal.png","./assets/galeria/abismos/12-ruinas-submersas.png","./assets/galeria/consciencia/01-mente-cosmica.png","./assets/galeria/consciencia/02-pensamento.png","./assets/galeria/consciencia/03-meditacao.png","./assets/galeria/consciencia/04-identidade.png","./assets/galeria/consciencia/05-portal-interior.png","./assets/galeria/consciencia/06-conexoes-neurais.png","./assets/galeria/consciencia/07-arvore-do-conhecimento.png","./assets/galeria/consciencia/08-paisagem-interior.png","./assets/galeria/consciencia/09-tempo-interior.png","./assets/galeria/consciencia/10-superacao.png","./assets/galeria/consciencia/11-serenidade.png","./assets/galeria/consciencia/12-despertar.png","./assets/galeria/sonhos/01-janela-dos-sonhos.png","./assets/galeria/sonhos/02-castelo-flutuante.png","./assets/galeria/sonhos/03-portal-onirico.png","./assets/galeria/sonhos/04-baloes-no-infinito.png","./assets/galeria/sonhos/05-escadaria-lunar.png","./assets/galeria/sonhos/06-sonhadora.png","./assets/galeria/sonhos/07-tempo-liquido.png","./assets/galeria/sonhos/08-labirinto.png","./assets/galeria/sonhos/09-arvore-do-espelho.png","./assets/galeria/sonhos/10-baleias-celestes.png","./assets/galeria/sonhos/11-cidade-das-nuvens.png","./assets/galeria/sonhos/12-porta-de-cristal.png","./assets/galeria/geometria/01-geometria-cosmica.png","./assets/galeria/geometria/02-espiral-fractal.png","./assets/galeria/geometria/03-triangulo-impossivel.png","./assets/galeria/geometria/04-curvatura-espacial.png","./assets/galeria/geometria/05-fractal-mandelbrot.png","./assets/galeria/geometria/06-aneis-entrelaçados.png","./assets/galeria/geometria/07-estrela-poliedrica.png","./assets/galeria/geometria/08-corredor-cubico.png","./assets/galeria/geometria/09-flor-da-vida.png","./assets/galeria/geometria/10-piramide-fractal.png","./assets/galeria/geometria/11-vortice-geometrico.png","./assets/galeria/geometria/12-cristal-hexagonal.png","./assets/galeria/futuros/01-metropole.png","./assets/galeria/futuros/02-androide.png","./assets/galeria/futuros/03-biodomos.png","./assets/galeria/futuros/04-estacao-orbital.png","./assets/galeria/futuros/05-explorador.png","./assets/galeria/futuros/06-reator-quantico.png","./assets/galeria/futuros/07-cidade-aerea.png","./assets/galeria/futuros/08-horizonte-espacial.png","./assets/galeria/futuros/09-biotecnologia.png","./assets/galeria/futuros/10-energia-renovavel.png","./assets/galeria/futuros/11-trem-magnetico.png","./assets/galeria/futuros/12-futuro-harmonioso.png","./assets/galeria/mitos/01-zeus.png","./assets/galeria/mitos/02-atena.png","./assets/galeria/mitos/03-odin.png","./assets/galeria/mitos/04-dragao-ocidental.png","./assets/galeria/mitos/05-anubis.png","./assets/galeria/mitos/06-dragao-oriental.png","./assets/galeria/mitos/07-medusa.png","./assets/galeria/mitos/08-pegaso.png","./assets/galeria/mitos/09-guardiao-celta.png","./assets/galeria/mitos/10-sereia.png","./assets/galeria/mitos/11-fenix.png","./assets/galeria/mitos/12-minotauro.png","./assets/galeria/essencias/01-quatro-elementos.png","./assets/galeria/essencias/02-cristais.png","./assets/galeria/essencias/03-pureza.png","./assets/galeria/essencias/04-arvore-da-vida.png","./assets/galeria/essencias/05-ar.png","./assets/galeria/essencias/06-fogo.png","./assets/galeria/essencias/07-agua.png","./assets/galeria/essencias/08-terra.png","./assets/galeria/essencias/09-sol.png","./assets/galeria/essencias/10-lua.png","./assets/galeria/essencias/11-equilibrio.png","./assets/galeria/essencias/12-infinito.png","./assets/galeria/tempo/01-ampulheta-cosmica.png","./assets/galeria/tempo/02-espiral-do-tempo.png","./assets/galeria/tempo/03-portal-temporal.png","./assets/galeria/tempo/04-fases-lunares.png","./assets/galeria/tempo/05-tempo-fragmentado.png","./assets/galeria/tempo/06-ciclos-da-vida.png","./assets/galeria/tempo/07-esfera-armilar.png","./assets/galeria/tempo/08-relogio-solar.png","./assets/galeria/tempo/09-trem-do-tempo.png","./assets/galeria/tempo/10-arcos-das-eras.png","./assets/galeria/tempo/11-guardiao-do-tempo.png","./assets/galeria/tempo/12-ouroboros.png","./assets/galeria/jornadas/01-primeiro-passo.png","./assets/galeria/jornadas/02-caminho-da-conquista.png","./assets/galeria/jornadas/03-portal-da-descoberta.png","./assets/galeria/jornadas/04-navegacao-celeste.png","./assets/galeria/jornadas/05-bussola.png","./assets/galeria/jornadas/06-encruzilhada.png","./assets/galeria/jornadas/07-travessia.png","./assets/galeria/jornadas/08-voo-da-liberdade.png","./assets/galeria/jornadas/09-portal-ancestral.png","./assets/galeria/jornadas/10-contemplacao.png","./assets/galeria/jornadas/11-ascensao.png","./assets/galeria/jornadas/12-novo-horizonte.png","./assets/condecoracoes/emblemas/01-despertar.png","./assets/condecoracoes/emblemas/02-intencao.png","./assets/condecoracoes/emblemas/03-disciplina.png","./assets/condecoracoes/emblemas/04-constancia.png","./assets/condecoracoes/emblemas/05-equilibrio.png","./assets/condecoracoes/emblemas/06-descoberta.png","./assets/condecoracoes/emblemas/07-conhecimento.png","./assets/condecoracoes/emblemas/08-criacao.png","./assets/condecoracoes/emblemas/09-superacao.png","./assets/condecoracoes/emblemas/10-sabedoria.png","./assets/condecoracoes/emblemas/11-plenitude.png","./assets/condecoracoes/emblemas/12-transcendencia.png","./assets/condecoracoes/insignias/01-clareza.png","./assets/condecoracoes/insignias/02-foco.png","./assets/condecoracoes/insignias/03-pratica.png","./assets/condecoracoes/insignias/04-ritmo.png","./assets/condecoracoes/insignias/05-harmonia.png","./assets/condecoracoes/insignias/06-investigacao.png","./assets/condecoracoes/insignias/07-sintese.png","./assets/condecoracoes/insignias/08-expressao.png","./assets/condecoracoes/insignias/09-resiliencia.png","./assets/condecoracoes/insignias/10-discernimento.png","./assets/condecoracoes/insignias/11-inteireza.png","./assets/condecoracoes/insignias/12-legado.png","./assets/condecoracoes/medalhas/01-despertar.png","./assets/condecoracoes/medalhas/02-intencao.png","./assets/condecoracoes/medalhas/03-disciplina.png","./assets/condecoracoes/medalhas/04-constancia.png","./assets/condecoracoes/medalhas/05-equilibrio.png","./assets/condecoracoes/medalhas/06-descoberta.png","./assets/condecoracoes/medalhas/07-conhecimento.png","./assets/condecoracoes/medalhas/08-criacao.png","./assets/condecoracoes/medalhas/09-superacao.png","./assets/condecoracoes/medalhas/10-sabedoria.png","./assets/condecoracoes/medalhas/11-plenitude.png","./assets/condecoracoes/medalhas/12-transcendencia.png"];
// A versão fica instalável assim que o núcleo estiver completo. Arte é opcional.
const CORE=ASSETS.filter(url=>!url.startsWith('./assets/'));
const ART=[...new Set([...ASSETS.filter(url=>url.startsWith('./assets/')),'./assets/icons/favicon.png'])];
const scopeUrl=url=>new URL(url,self.registration.scope);
const CORE_PATHS=new Set(CORE.map(url=>scopeUrl(url).pathname));
async function cachedVersionMatches(cache){
 const version=await cache.match(scopeUrl('./version.js').href);
 // Check the content, not merely the existence of a file with this name.
 try{return (await version.text()).match(/ORBITAR_VERSION\s*=\s*['"]([^'"]+)['"]/)?.[1]===ORBITAR_VERSION;}catch{return false}
}
async function coreReady(cache){
 const entries=await Promise.all(CORE.map(url=>cache.match(scopeUrl(url).href)));
 return entries.every(Boolean)&&await cachedVersionMatches(cache);
}
async function prepareCache(){
 const cache=await caches.open(CACHE),controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),20000);
 try{
  // addAll grava o conjunto inteiro ou falha; não ativa uma versão incompleta.
  await cache.addAll(CORE.map(url=>new Request(scopeUrl(url).href,{cache:'reload',signal:controller.signal})));
  if(!await coreReady(cache))throw Error('Núcleo incompleto ou versão divergente.');
 }finally{clearTimeout(timer)}
}
async function boundedFetch(request,options={},ms=8000){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
 try{return await fetch(request,{...options,signal:controller.signal})}finally{clearTimeout(timer)}
}
async function warmArtwork(){
 if(self.navigator?.onLine===false)return;
 const cache=await caches.open(CACHE);
 for(let i=0;i<ART.length;i+=6){
  if(self.navigator?.onLine===false)break;
  const results=await Promise.allSettled(ART.slice(i,i+6).map(async url=>{
   const key=scopeUrl(url).href;if(await cache.match(key))return;
   const response=await boundedFetch(key);
   if(!response.ok)throw Error('Arte indisponível');
   await cache.put(key,response);
  }));
  // Interrompe uma rodada totalmente malsucedida; próxima abertura/reconexão retoma.
  if(results.every(result=>result.status==='rejected'))break;
 }
}
let artJob=null;
function startArtwork(){if(!artJob)artJob=warmArtwork().finally(()=>{artJob=null});return artJob}
// Se o navegador perdeu parte do núcleo, só reparar com a mesma versão publicada.
let repairJob=null;
async function repairCore(cache){
 if(await coreReady(cache))return true;
 if(self.navigator?.onLine===false)return false;
 if(!repairJob)repairJob=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{
   const check=scopeUrl('./version.js');check.searchParams.set('orbitar-check',String(Date.now()));
   const response=await fetch(check,{cache:'no-store',signal:controller.signal});
   if(!response.ok)return false;
   const match=(await response.text()).match(/ORBITAR_VERSION\s*=\s*['"]([^'"]+)['"]/);
   if(match?.[1]!==ORBITAR_VERSION)return false;
   clearTimeout(timer);
   await prepareCache();return await coreReady(cache);
  }catch{return false}finally{clearTimeout(timer)}
 })().finally(()=>{repairJob=null});
 return repairJob;
}
function offlinePage(){
 return new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Orbitar — Modo offline</title><style>body{font:16px system-ui,sans-serif;background:#f8f7f5;color:#24211f;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:600px;padding:24px;text-align:center}a{display:inline-block;color:#664429;border:1px solid;padding:10px 18px;border-radius:6px;text-decoration:none}</style><main><h1>Orbitar</h1><h2>Arquivos offline indisponíveis</h2><p>O navegador ainda não preparou todos os arquivos necessários ou eles foram removidos do cache. Conecte-se à internet e abra novamente o Orbitar. Se necessário, feche as outras janelas do aplicativo para permitir a atualização.</p><p>Não é necessário apagar os dados do aplicativo.</p><a href="${scopeUrl('./').href}">Tentar novamente</a></main></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
self.addEventListener('install',e=>e.waitUntil(prepareCache()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 if(!await repairCore(cache))return; // Keep previous caches if storage evicted the new core.
 await Promise.all((await caches.keys()).filter(k=>/^orbitar-v[0-9]+\.[0-9]+\.[0-9]+(?:\.[0-9]+)?(?:-rc\.[0-9]+)?$/.test(k)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(url.searchParams.has('orbitar-check')&&url.pathname===scopeUrl('./version.js').pathname)return;
 if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(e.request.mode==='navigate'){
   const home=[scopeUrl('./').pathname,scopeUrl('./index.html').pathname].includes(url.pathname);
   if(home){
    if(!await repairCore(cache))return offlinePage();
    return await cache.match(e.request,{ignoreSearch:true})||await cache.match(scopeUrl('./index.html').href);
   }
   const hit=await cache.match(e.request,{ignoreSearch:true});if(hit)return hit;
   if(self.navigator?.onLine===false)return offlinePage();
   try{return await boundedFetch(e.request)}catch{return offlinePage()}
  }
  // Core requests never fall through to a possibly newer published JS/CSS.
  // Use the cached canonical path even if a query string is present.
  if(CORE_PATHS.has(url.pathname)){
   const canonical=new URL(url.pathname,self.registration.scope).href;
   const hit=await cache.match(canonical);
   if(hit&&await cachedVersionMatches(cache))return hit;
   if(await repairCore(cache))return await cache.match(canonical)||Response.error();
   return Response.error();
  }
  const hit=await cache.match(e.request);if(hit)return hit;
  if(self.navigator?.onLine===false)return Response.error();
  try{
   const response=await boundedFetch(e.request);
   if(response.ok&&url.pathname.includes('/assets/')){try{await cache.put(e.request,response.clone())}catch{}}
   return response;
  }catch{return Response.error()}
 })());
});
self.addEventListener('message',e=>{
 if(e.data?.type==='ORBITAR_ACTIVATE')e.waitUntil(self.skipWaiting());
 if(e.data?.type==='ORBITAR_VERSION'&&e.ports?.[0])e.ports[0].postMessage({version:CACHE.slice('orbitar-v'.length)});
 if(e.data?.type==='ORBITAR_WARM_ART')e.waitUntil(startArtwork().catch(()=>{}));
 if(e.data?.type==='ORBITAR_OFFLINE_STATUS'&&e.ports?.[0])e.waitUntil((async()=>{
  try{const cache=await caches.open(CACHE);e.ports[0].postMessage({ready:await coreReady(cache),version:ORBITAR_VERSION})}
  catch{e.ports[0].postMessage({ready:false,version:ORBITAR_VERSION})}
 })());
});
