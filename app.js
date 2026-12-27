'use strict';
// Base incremental: navegação, preferências e persistência local.
const $=id=>document.getElementById(id);
// Instalação PWA: o evento é consumido apenas uma vez, por gesto do usuário.
let orbitarInstallPrompt=null,orbitarInstalled=false,orbitarInstalling=false;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();orbitarInstallPrompt=event;});
window.addEventListener('appinstalled',()=>{orbitarInstalled=true;orbitarInstallPrompt=null;showOrbitarInstall('Orbitar instalado com sucesso.');});
function showOrbitarInstall(message){const d=floatingWindow('install-window','Instalar');let info=$('install-info');if(!info){const body=el('div',undefined,d);body.className='floating-body';info=el('p','',body);info.id='install-info';info.setAttribute('role','status');btn('Fechar',body,()=>setFloatingState(d,'closed'));}info.textContent=message;}
function orbitarInstallHelp(){const ua=navigator.userAgent||'';if(/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return 'No Safari, abra Compartilhar e escolha Adicionar à Tela de Início. Confirme a instalação.';if(/Edg\//.test(ua))return 'No Edge, abra o menu (…) > Aplicativos > Instalar este site como aplicativo, se disponível.';return 'Abra o menu do navegador ou procure o ícone de instalação na barra de endereço. Escolha Instalar aplicativo ou Adicionar à tela inicial, se disponível. Se já estiver instalado, abra o Orbitar pelo ícone do aplicativo.';}
async function installOrbitar(){if(orbitarInstalling)return;if(orbitarInstalled||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true){showOrbitarInstall('O Orbitar já está instalado ou aberto como aplicativo.');return;}const prompt=orbitarInstallPrompt;if(!prompt){showOrbitarInstall(orbitarInstallHelp());return;}orbitarInstallPrompt=null;orbitarInstalling=true;try{await prompt.prompt();const choice=await prompt.userChoice;if(orbitarInstalled)return;showOrbitarInstall(choice?.outcome==='accepted'?'Instalação aceita. Aguarde a conclusão pelo navegador.':'Instalação cancelada. '+orbitarInstallHelp());}catch{showOrbitarInstall(orbitarInstallHelp());}finally{orbitarInstalling=false;}}

const palettes={Original:['#F6D6BF','#D8B294','#C08C6B','#9E6A47','#664429'],Terracora:['#FFBFCA','#E6868E','#C55860','#A23B48','#721D2F'],Pistashe:['#EAEDBA','#D3D795','#C2C573','#9A9648','#6B6725'],Jade:['#B1F3C4','#87DE9D','#64C67A','#45A461','#167039'],Celeste:['#B0EDF4','#86CFE4','#60B7D2','#4094AD','#185C75'],Safira:['#C1C0FF','#8E93E2','#585AB9','#314096','#23256B'],Lavanda:['#EBBCFB','#C78DDC','#A05CBC','#7E409C','#55246B'],'Grená':['#FFBEDB','#E18AB2','#C55A7E','#A33A5E','#751D35']};
const pages=['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'];
const actionPages=['Orbitar',...pages,'Ressignificar'];
const menus={Iniciar:['Salvar','Abrir','Arquivo'],Ações:actionPages,Ferramentas:['Calculadora','Datadora','Mapeadora','Orçadeira','Cronografadora','Memorizadora','Conversora','Periodizadora','Reflexões','Metas'],Dados:['Meu Dia','Ressignificações','Panorama','Tarefas','Hábitos','Ferramentas','Descobertas','Ritmos','Correlações','Relatórios'],Configurações:['Aparência','Interface','Preferências','Etiquetas','Ações','Ferramentas','Notificações','Armazenamento','Privacidade','Análise','Gerenciamento','Acessibilidade','Atalhos','Inteligência','Gamificação','Senha','Redefinição'],Gamificação:[],Sistema:['Verificar','NetReviews','Instalar'],Ajuda:['Manual','Github','FAQ','Blog','Sobre']};
let state={version:1,theme:'Original',dark:false,grade:15,records:[],tags:[],sidebarPinned:true,orbitName:"",orbitPhoto:"",orbitIdentity:true,orbitSound:true,appearance:{},interface:{},preferences:{},actionPrefs:{},toolSettings:{},notificationPrefs:{},storagePrefs:{},privacyPrefs:{},accessibilityPrefs:{},shortcutPrefs:{},aiPrefs:{},gameProfile:{enabled:false,name:"",avatar:null}};
let storageBaseline=null,storageInvalid=false;
try{storageBaseline=localStorage.getItem('orbitar.v1');if(storageBaseline!==null){const x=JSON.parse(storageBaseline);if(!x||typeof x!=='object'||Array.isArray(x)||!Array.isArray(x.records)||!Array.isArray(x.tags)||x.records.some(r=>!r||typeof r!=='object'||!Array.isArray(r.tagIds))||x.tags.some(t=>!t||typeof t!=='object'))throw Error('Estrutura inválida');const candidate={...state,...x};delete candidate.gamification;{const checked=validateBackup(candidate);for(const k of Object.keys(candidate))if(Object.hasOwn(checked,k))candidate[k]=checked[k];}state=candidate}}catch(e){storageInvalid=true;$('status').textContent='Dados locais inválidos ou inacessíveis. Gravação bloqueada; abra um backup válido para recuperar.';}
// Ressignificar: conteúdo criptografado e índice operacional genérico, sem textos privados.
let ressignificarBridge=null,ressignificarMounted=null,ressignificarDiaryClose=null;
function privateExclusive(fn){return typeof navigator!=='undefined'&&navigator.locks?.request?navigator.locks.request('orbitar-private-state-v1',fn):fn();}
function getRessignificarBridge(){
 if(!ressignificarBridge)ressignificarBridge=OrbitarRessignificarBridge.create({
  getState:()=>state,getBaseline:()=>storageBaseline,readRaw:()=>localStorage.getItem('orbitar.v1'),
  blocked:()=>storageInvalid,save:()=>save(true),canOperate:()=>!openBusy&&!backupBusy&&!updateApplying,
  withExclusive:privateExclusive,rewardCompletions:rewardPrivateCompletions
 });
 return ressignificarBridge;
}
function closeRessignificarView(){const dispose=ressignificarDiaryClose,mounted=ressignificarMounted;ressignificarDiaryClose=null;ressignificarMounted=null;try{dispose?.();}finally{try{mounted?.dispose();}finally{ressignificarBridge?.lock();}}}
function privateFileReady(){if(ressignificarMounted?.isDirty()||ressignificarMounted?.isBusy()||ressignificarBridge?.isBusy())throw Error('Salve ou cancele a edição de Ressignificar e aguarde a operação privada antes de usar o arquivo.');}
function checkPrivateBackup(){privateFileReady();if(storageInvalid||localStorage.getItem('orbitar.v1')!==storageBaseline)throw Error('Dados locais desatualizados ou inválidos; reabra o Orbitar antes de exportar.');}
// The general file imports the private encrypted envelope, not private plaintext.
 // Its authentication and operational-index reconstruction happen only on private unlock.
async function preparePrivateImport(next){
 if(next.ressignificarVault!=null)next.ressignificarVault=globalThis.OrbitarRessignificarVault.validateEnvelope(next.ressignificarVault);
 // Import indexes are untrusted until the encrypted domain is authenticated.
 delete next.ressignificarOrbital;
}
// Same-origin bridge: synchronous commits avoid stale snapshots during backup.
if(!Object.hasOwn(state,'mapear')){try{const raw=localStorage.getItem('orbitar.mapear.v1');if(raw){state.mapear=validateMapear(JSON.parse(raw));if(!save())delete state.mapear;}}catch(e){$('status').textContent='Mapas antigos aguardam migração pelo editor.';}}
if(!Object.hasOwn(state,'orcadora')){try{const raw=localStorage.getItem('orbitar-orcadora-draft-v1');const next=validateOrcadora(null);if(raw)next.budgets[0].items=JSON.parse(raw);state.orcadora=validateOrcadora(next);if(!save())delete state.orcadora;}catch{ $('status').textContent='Rascunho antigo da Orçadeira não migrado.'; }}
if(!Object.hasOwn(state,'cronografadora')){try{const raw=localStorage.getItem('orbitar-cronografadora-draft-v1');const next=validateCronografadora(null);if(raw)next.projects[0].items=JSON.parse(raw);state.cronografadora=validateCronografadora(next);if(!save())delete state.cronografadora;}catch{ $('status').textContent='Rascunho da Cronografadora não migrado.'; }}
window.orbitarTemporalRead=()=>{const sessions=OrbitarTemporal.sessions(state.records);return {sessions,...OrbitarTemporal.summarize(sessions)};};
window.orbitarMapearRead=()=>state.mapear;
window.orbitarRegionalDate=(t,options={})=>regionalDate(t,validatePreferences(state.preferences),options);
window.orbitarDateFormat=()=>validatePreferences(state.preferences).date;
window.orbitarMapearShortcutEnabled=action=>{const p=validateShortcutPrefs(state.shortcutPrefs);return p.enabled&&(action==='mapear'||!!p[action])};
window.orbitarMapearFileAction=action=>{if(!window.orbitarMapearShortcutEnabled(action))return;if(action==='save')exportBackup();else if(action==='open')importBackup();};
window.orbitarMapearWrite=value=>{const old=state.mapear;try{state.mapear=validateMapear(value);if(save())return true;}catch(e){}state.mapear=old;return false;};
function flushMapear(){if(state.mapear===undefined&&localStorage.getItem('orbitar.mapear.v1'))throw Error('Abra Mapeadora para concluir a migração dos mapas antigos.');const f=$('mapear-window')?.querySelector('iframe');if(f?.contentWindow?.orbitarMapearFlush&&!f.contentWindow.orbitarMapearFlush())throw Error('Não foi possível salvar os mapas.');}
function save(importing=false,recovering=false){const old=state.analytics;try{const raw=localStorage.getItem('orbitar.v1');if(raw!==storageBaseline){$('status').textContent='Outra aba alterou os dados. Gravação bloqueada; recarregue antes de continuar.';if(typeof actionFeedback==='function')actionFeedback('Outra aba alterou os dados. Gravação bloqueada; recarregue antes de continuar.','error');return false}if(storageInvalid&&!recovering){$('status').textContent='Dados locais inválidos. Abra um backup válido para recuperar.';if(typeof actionFeedback==='function')actionFeedback('Dados locais inválidos. Abra um backup válido para recuperar.','error');return false}if(!importing&&old?.enabled===true&&analyticsCollection(old,'actions')){const previous=JSON.parse(raw||'null');if(previous?.analytics?.enabled===true){const next=deriveAnalyticsEvents(previous.records||[],state.records,Date.now());if(next.length)state.analytics={...old,events:[...(old.events||[]),...next]};}}if(Object.keys(state.orbitCredentials||{}).length)throw Error("Migre as credenciais no cofre antes de salvar.");if(state.ressignificarVault!=null)globalThis.OrbitarRessignificarVault.validateEnvelope(state.ressignificarVault);const serialized=JSON.stringify(state);if(serialized!==raw){localStorage.setItem('orbitar.v1',serialized);storageBaseline=serialized;try{notifyOrbitalSaved()}catch{}}storageInvalid=false;if(typeof refreshActiveActionsGuard==='function')try{refreshActiveActionsGuard()}catch{}return true}catch(e){state.analytics=old;$('status').textContent='Falha ao salvar dados locais.';if(typeof actionFeedback==='function')actionFeedback('Falha ao salvar dados locais.','error');return false}}
// The notification runs after the saving handler, without another write or a page reload.
var orbitalRefreshQueued;
function notifyOrbitalSaved(){
 if(orbitalRefreshQueued||typeof queueMicrotask!=='function')return;
 orbitalRefreshQueued=true;queueMicrotask(()=>{
  orbitalRefreshQueued=false;
  try{if(current==='Orbitar'&&typeof orbitStatusRefresh==='function')orbitStatusRefresh(true);}catch{ /* The next refresh still reads the saved state. */ }
  try{if(typeof refreshDailyReminders==='function')refreshDailyReminders();}catch{/* A reminder must not interfere with saving. */}
 });
}
function el(tag,text,parent){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(parent)parent.append(n);return n}
function btn(text,parent,fn){const b=el('button',text,parent);b.type='button';b.onclick=fn;return b}
function nextPalette(current){const keys=Object.keys(palettes);return keys[(keys.indexOf(current)+1)%keys.length]}
function cyclePalette(){const previous=state.theme;state.theme=nextPalette(previous);if(!save())state.theme=previous;theme()}
function effectiveDark(){return state.appearance?.mode==='auto'?!!window.matchMedia?.('(prefers-color-scheme: dark)').matches:state.dark}
function updateAppearance(patch,dark=state.dark){const old=state.appearance,previous=state.dark;state.appearance=validateAppearance({...old,...patch});state.dark=dark;if(!save()){state.appearance=old;state.dark=previous}theme()}
function theme(){const root=document.documentElement;const dark=effectiveDark(),a=validateAppearance(state.appearance);root.classList.toggle('dark',dark);root.style.setProperty('--appearance-size',a.size+'px');root.style.setProperty('--appearance-font',({system:'system-ui,sans-serif',serif:'Georgia,serif',mono:'monospace'})[a.font]);root.style.setProperty('--appearance-radius',a.radius+'px');root.style.setProperty('--appearance-opacity',a.opacity+'%');root.style.setProperty('--appearance-strength',a.strength+'%');root.classList.toggle('appearance-still',!a.motion);(palettes[state.theme]||palettes.Original).forEach((c,i)=>root.style.setProperty('--color-'+(i+1),a.strength===100?c:'#'+[1,3,5].map(j=>Math.round(parseInt(c.slice(j,j+2),16)*a.strength/100+(dark?176:119)*(1-a.strength/100)).toString(16).padStart(2,'0')).join('')));root.style.setProperty('--grade','15%');root.style.setProperty('--line',`color-mix(in srgb,var(--color-4) 40%,var(--surface))`);const b=$('theme-toggle');b.setAttribute('aria-pressed',String(dark));b.title=dark?'Ativar modo claro':'Ativar modo escuro';document.querySelector('meta[name=theme-color]').content=(palettes[state.theme]||palettes.Original)[dark?0:4];const quick=$('palette-toggle');if(quick){quick.title=`Tema: ${state.theme}. Próximo: ${nextPalette(state.theme)}`;quick.setAttribute('aria-label',quick.title)}syncAppearanceMode()}
// Shared tray: hiding a window never destroys its contents.
function windowTray(){let tray=$('window-tray');if(!tray){tray=el('div',undefined,document.body);tray.id='window-tray';tray.setAttribute('role','group');tray.setAttribute('aria-label','Janelas recolhidas')}return tray}
function raiseWindow(d){for(const w of document.querySelectorAll('.floating-settings'))w.style.zIndex='100';d.style.zIndex='101'}
function setFloatingState(d,next){if(next!=='open'&&typeof state!=='undefined'&&typeof captureInterfaceWindows==='function')captureInterfaceWindows();const shortcut=$(d.id+'-restore');d.dataset.windowState=next;d.hidden=next!=='open';shortcut.hidden=next!=='collapsed';if(next==='open'){raiseWindow(d);syncHeaderGeometry();d.focus();d.dispatchEvent(new Event('floating-restore'))}else if(next==='collapsed')shortcut.focus()}
const toolIconPaths={
 'calculator-window':'M5 2h14v20H5z M8 6h8 M8 11h2 M14 11h2 M8 16h2 M14 16h2',
 'datacalc-window':'M3 5h18v16H3z M3 10h18 M7 2v6 M17 2v6 M7 14h3 M14 14h3',
 'mapear-window':'M12 5v5 M5 19v-5h14v5 M12 10v4 M9 2h6v5H9z M2 19h6v3H2z M16 19h6v3h-6z',
 'orcadora-window':'M3 5h18v15H3z M3 9h18 M15 13h6v4h-6z',
 'cronografadora-window':'M3 3v18h19 M6 6h8 M10 11h10 M6 16h9',
 'memorizadora-window':'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5',
 'conversora-window':'M3 7h18l-4-4 M21 17H3l4 4 M21 7l-4 4 M3 17l4-4',
 'periodizadora-window':'M3 5h18v16H3z M3 10h18 M8 5v16 M16 5v16 M3 15h18',
 'reflections-window':'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5',
 'metas-window':'M3 21h18 M5 17l5-6 4 3 6-9 M15 5h5v5'
};
function toolIcon(id){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('tool-title-icon');path.setAttribute('d',toolIconPaths[id]);svg.append(path);return svg}
function toolMaxButton(d,fn){const controls=d.querySelector('.window-controls'),b=btn('□',controls,fn);controls.insertBefore(b,controls.lastElementChild);b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','Maximizar ou restaurar '+d.getAttribute('aria-label'));return b}
function simpleToolMax(d,grip,place){let normal=null;const h=d.querySelector('header'),drag=h.onpointerdown;h.onpointerdown=e=>{if(!normal)drag(e)};const fit=()=>place({left:8,top:appHeaderBottom(),width:innerWidth-16,height:innerHeight-appHeaderBottom()-8});const b=toolMaxButton(d,()=>{if(normal){const g=normal;normal=null;d.classList.remove('tool-maximized');grip.hidden=false;place(g)}else{const r=d.getBoundingClientRect();normal={left:r.left,top:r.top,width:r.width,height:r.height};d.classList.add('tool-maximized');grip.hidden=true;fit()}b.textContent=normal?'❐':'□';b.setAttribute('aria-pressed',String(!!normal))});return {fit:()=>{if(normal){fit();return true}return false},normal:()=>normal}}
function floatingWindow(id,title){let d=$(id);if(d){setFloatingState(d,'open');return d}d=el('section',undefined,document.body);d.id=id;d.tabIndex=-1;d.dataset.windowState='open';d.className='floating-settings';if(['calculator-window','datacalc-window','mapear-window','orcadora-window','cronografadora-window','memorizadora-window','conversora-window','periodizadora-window','reflections-window','metas-window'].includes(id))d.classList.add('orbitar-tool');d.setAttribute('role','dialog');d.setAttribute('aria-label',title);const h=el('header',undefined,d);const label=el('strong',title,h);if(toolIconPaths[id])label.prepend(toolIcon(id));const controls=el('div',undefined,h);controls.className='window-controls';const shortcut=btn(title,windowTray(),()=>setFloatingState(d,'open'));shortcut.id=id+'-restore';shortcut.className='window-restore';shortcut.hidden=true;shortcut.setAttribute('aria-controls',id);shortcut.setAttribute('aria-label','Restaurar '+title);const minimize=btn('−',controls,()=>setFloatingState(d,'collapsed'));minimize.title='Recolher '+title;minimize.setAttribute('aria-label',minimize.title);const close=btn('×',controls,()=>setFloatingState(d,'closed'));close.setAttribute('aria-label','Fechar '+title);h.onpointerdown=e=>{if(e.button!==0||e.target.closest('button'))return;const r=d.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;h.setPointerCapture(e.pointerId);h.onpointermove=m=>{d.style.transform='none';d.style.left=Math.max(0,Math.min(innerWidth-d.offsetWidth,m.clientX-x))+'px';d.style.top=Math.max(appHeaderBottom(),Math.min(innerHeight-d.offsetHeight,m.clientY-y))+'px'};h.onpointerup=h.onpointercancel=()=>{h.onpointermove=null}};d.addEventListener('keydown',e=>{if(e.key==='Escape'){if(e.defaultPrevented)return;setFloatingState(d,'closed');e.stopPropagation()}});d.addEventListener('pointerdown',()=>raiseWindow(d));d.addEventListener('focusin',()=>raiseWindow(d));raiseWindow(d);return d}
function appearance(){const d=floatingWindow('appearance-window','Aparência');if($('appearance-mode')){syncAppearanceMode();return}const body=el('div',undefined,d);body.className='floating-body appearance-grid';function selectField(id,title,options,change){const l=el('label',title,body),s=el('select',undefined,l);s.id=id;for(const [v,t] of options){const o=el('option',t,s);o.value=v}s.onchange=()=>change(s.value);return s}selectField('appearance-theme','Tema',Object.keys(palettes).map(k=>[k,'Orbitar '+k]),v=>{const old=state.theme;state.theme=v;if(!save())state.theme=old;theme()});const sw=el('div',undefined,body);sw.className='swatches';sw.id='appearance-swatches';selectField('appearance-mode','Modo',[['light','Claro'],['dark','Escuro'],['auto','Automático']],v=>updateAppearance({mode:v},v==='auto'?effectiveDark():v==='dark'));selectField('appearance-font','Fonte',[['system','Sistema'],['serif','Serifada'],['mono','Monoespaçada']],v=>updateAppearance({font:v}));for(const [key,title,min,max] of [['size','Tamanho da fonte',12,22],['radius','Arredondamento',0,20],['strength','Intensidade das cores',60,100],['opacity','Opacidade das janelas',85,100]]){const l=el('label',title,body),r=el('input',undefined,l);r.type='range';r.id='appearance-'+key;r.min=min;r.max=max;r.oninput=()=>updateAppearance({[key]:Number(r.value)});const out=el('output',undefined,l);out.id=r.id+'-value'}const row=el('div',undefined,body);row.className='appearance-mode-row';el('span','Animações',row);const check=btn('',row,()=>updateAppearance({motion:!validateAppearance(state.appearance).motion}));check.id='appearance-motion';check.className='theme-switch';check.setAttribute('role','switch');check.setAttribute('aria-label','Animações');btn('Redefinir',body,()=>updateAppearance(validateAppearance(null),false));syncAppearanceMode()}
function syncAppearanceMode(){const mode=$('appearance-mode');if(!mode)return;const a=validateAppearance(state.appearance);mode.value=a.mode==='auto'?'auto':state.dark?'dark':'light';$('appearance-theme').value=state.theme;$('appearance-font').value=a.font;$('appearance-motion').setAttribute('aria-checked',String(a.motion));for(const k of ['size','radius','strength','opacity']){$('appearance-'+k).value=a[k];$('appearance-'+k+'-value').textContent=a[k]+(['size','radius'].includes(k)?' px':'%')}const sw=$('appearance-swatches');sw.replaceChildren();(palettes[state.theme]||palettes.Original).forEach(c=>el('span',undefined,sw).style.background=c)}
// Etiquetas globais: IDs estáveis, nomes únicos e referências por registro.
let activeTag='';
function tagName(name){return name.trim().normalize('NFC')}
function tagEditor(id,options={}){
 const nested=typeof options.onSaved==='function',existing=state.tags.find(t=>t.id===id);
 const d=nested?el('dialog',undefined,document.body):$('dialog');d.replaceChildren();
 if(nested){d.className='tag-inline-editor';d.setAttribute('aria-label','Nova etiqueta');d.addEventListener('close',()=>d.remove(),{once:true});}
 el('h2',existing?'Editar etiqueta':'Nova etiqueta',d);
 const f=el('form',undefined,d), l=el('label','Nome',f), input=el('input',undefined,l);input.required=true;input.maxLength=60;input.value=existing?.name??String(options.name??'').trim();
 const cl=el('label','Cor',f), color=el('input',undefined,cl);color.type='color';color.value=existing?.color||'#9e6a47';
 const error=el('p','',f);error.setAttribute('role','alert');
 const actions=el('div',undefined,f);actions.className='actions';const submit=el('button','Salvar',actions);submit.type='submit';btn('Cancelar',actions,()=>d.close());
 f.onsubmit=e=>{
  e.preventDefault();const name=tagName(input.value);
  if(!name||name.length>60||state.tags.some(t=>t.id!==id&&tagName(t.name).toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))){error.textContent='Informe um nome único, de 1 a 60 caracteres.';return}
  const previous=state.tags,savedTag={id:existing?.id||crypto.randomUUID(),name,color:color.value};
  state.tags=existing?previous.map(t=>t.id===id?{...t,...savedTag}:t):[...previous,savedTag];
  if(!save()){state.tags=previous;error.textContent='Não foi possível salvar.';return}
  d.close();renderTags();
  if(nested){options.onSaved(savedTag);return;}
  render(current);$('tag-settings-dialog')?.querySelector('input[type=search]')?.focus();
 };
 d.showModal();input.focus();
}
function deleteTag(id){
 const t=state.tags.find(t=>t.id===id);
 if(!t||!confirm('Excluir permanentemente a etiqueta “'+t.name+'”? Os registros serão preservados.'))return false;
 const oldTags=state.tags,oldRecords=state.records,oldPeriod=state.periodizadora;
 state.tags=oldTags.filter(t=>t.id!==id);
 state.records=oldRecords.map(r=>({...r,tagIds:(r.tagIds||[]).filter(x=>x!==id)}));
 if(oldPeriod)state.periodizadora=OrbitarPeriodizadora.stripTag(oldPeriod,id);
 if(!save()){state.tags=oldTags;state.records=oldRecords;state.periodizadora=oldPeriod;const msg=$('tag-settings-error');if(msg)msg.textContent=$('status').textContent||'Não foi possível salvar.';return false;}
 if(activeTag===id)activeTag='';
 if(orbitalPreviousTag===id)orbitalPreviousTag=null;
 if(orbitPrefs.tag===id)orbitPrefs.tag='';
 renderTags();render(current);$('periodizadora-window')?.refreshPeriod?.();return true;
}
// A barra lateral não contém etiquetas; os controles são administrados em Configurações.
function renderTags(){const d=$('tag-settings-dialog');if(d?.open)d.refreshTags?.();}
function tagSearchText(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');}
function tagSettingsRows(tags,records,query,page,pageSize){
 const q=tagSearchText(query).trim();
 const counts=new Map();
 for(const r of records)for(const id of new Set(r.tagIds||[]))counts.set(id,(counts.get(id)||0)+1);
 const filtered=tags.filter(t=>tagSearchText(t.name).includes(q));
 const size=Math.max(1,Math.min(6,Math.floor(Number(pageSize)||1)));
 const totalPages=Math.max(1,Math.ceil(filtered.length/size));
 const index=Math.max(0,Math.min(Math.floor(Number(page)||0),totalPages-1));
 return {page:index,totalPages,total:filtered.length,rows:filtered.slice(index*size,(index+1)*size).map(t=>({...t,count:counts.get(t.id)||0}))};
}
function tagSettingsWindow(){
 const existing=$('tag-settings-dialog');if(existing?.open){existing.refreshTags?.();return;}
 const d=el('dialog',undefined,document.body);d.id='tag-settings-dialog';d.setAttribute('aria-labelledby','tag-settings-title');
 const head=el('div',undefined,d);head.className='tag-settings-head';
 const title=el('h2','Etiquetas',head);title.id='tag-settings-title';
 const close=btn('×',head,()=>d.close());close.setAttribute('aria-label','Fechar etiquetas');
 const tools=el('div',undefined,d);tools.className='tag-settings-tools';
 const q=el('input',undefined,tools);q.type='search';q.placeholder='Pesquisar etiquetas';q.setAttribute('aria-label','Pesquisar etiquetas');
 btn('Adicionar',tools,()=>tagEditor(undefined,{name:q.value})).title='Nova etiqueta';
 const list=el('div',undefined,d);list.className='tag-settings-list';
 const nav=el('div',undefined,d);nav.className='tag-settings-nav';
 let page=0;
 const prev=btn('Anterior',nav,()=>{page--;draw()});
 const info=el('span','',nav);info.setAttribute('aria-live','polite');
 const next=btn('Próximo',nav,()=>{page++;draw()});
 const error=el('small','',d);error.id='tag-settings-error';error.setAttribute('role','alert');
 function draw(){
  const size=Math.max(1,Math.min(6,Math.floor((list.clientHeight+4)/44)));
  const result=tagSettingsRows(state.tags,state.records,q.value,page,size);page=result.page;list.replaceChildren();error.textContent='';
  for(const t of result.rows){
   const row=el('div',undefined,list);row.className='tag-settings-row';
   const dot=el('span','',row);dot.className='tag-dot';dot.style.background=t.color;dot.setAttribute('aria-hidden','true');
   const name=el('span',t.name,row);name.className='tag-settings-name';name.title=t.name;
   const count=el('small',String(t.count),row);count.title=t.count+' registro(s) associado(s)';count.setAttribute('aria-label',count.title);
   const edit=btn('✎',row,()=>tagEditor(t.id));edit.title='Editar '+t.name;edit.setAttribute('aria-label',edit.title);
   const del=btn('×',row,()=>{if(deleteTag(t.id))q.focus()});del.title='Excluir '+t.name;del.setAttribute('aria-label',del.title);
  }
  if(!result.rows.length)el('p',q.value.trim()?'Nenhuma etiqueta encontrada.':'Nenhuma etiqueta criada.',list).className='muted';
  info.textContent=(page+1)+'/'+result.totalPages+' · '+result.total+' etiqueta(s)';
  prev.disabled=page===0;next.disabled=page+1>=result.totalPages;
 }
 q.oninput=()=>{page=0;draw()};d.refreshTags=draw;
 const resize=()=>{if(d.open)draw()};window.addEventListener('resize',resize);
 d.addEventListener('close',()=>{window.removeEventListener('resize',resize);d.remove()},{once:true});
 d.showModal();draw();q.focus();
}
function setTagFilter(id){activeTag=id;renderTags();render(current)}
function renderTagFilter(host){btn('Etiqueta: '+(state.tags.find(t=>t.id===activeTag)?.name||'Todas'),host,()=>openTagSelector(activeTag?[activeTag]:[],ids=>setTagFilter(ids[0]||''),true))}
// API reutilizável pelas futuras páginas CRUD, sem criar registros fictícios.
function tagPicker(host,selected=[]){let ids=[...selected];const group=el('fieldset',undefined,host);el('legend','Etiquetar',group);const trigger=btn('',group,()=>openTagSelector(ids,next=>{ids=next;refresh()}));function refresh(){trigger.textContent=ids.length+' etiqueta(s) selecionada(s)'}refresh();return ()=>ids.slice()}
function openTagSelector(selected,apply,single=false){
 const d=el('dialog',undefined,document.body);d.className='universal-tags';d.setAttribute('aria-label','Etiquetas');let draft=new Set(selected),page=0;
 el('h2','Etiquetas',d);
 const search=el('div',undefined,d);search.className='tag-search-row';
 const q=field(search,'Pesquisar','search','');

 const filter=choice(d,'Exibir',[['all','Todas'],['selected','Selecionadas']],'all');
 const list=el('div',undefined,d);list.className='tag-page';
 const nav=el('div',undefined,d);const prev=btn('Anterior',nav,()=>{page--;draw()});const info=el('span','',nav);info.setAttribute('aria-live','polite');const next=btn('Próximo',nav,()=>{page++;draw()});
 function pageSize(){const h=typeof window!=='undefined'?window.innerHeight:Infinity;return h<360?2:h<480?4:6;}
 function filteredRows(){const term=tagSearchText(q.value).trim();return state.tags.filter(t=>tagSearchText(t.name).includes(term)&&(filter.value==='all'||draft.has(t.id)));}
 function draw(){
  const rows=filteredRows(),size=pageSize(),max=Math.max(1,Math.ceil(rows.length/size));page=Math.max(0,Math.min(page,max-1));
  list.style.setProperty('--tag-rows',String(Math.ceil(size/2)));list.replaceChildren();
  for(const t of rows.slice(page*size,page*size+size)){
   const l=el('label',undefined,list),c=el('input',undefined,l);c.type='checkbox';c.checked=draft.has(t.id);
   const name=el('span',t.name,l);name.title=t.name;
   c.onchange=()=>{if(c.checked){if(single)draft.clear();draft.add(t.id)}else draft.delete(t.id);draw()};
  }
  if(!rows.length)el('p','Nenhuma etiqueta encontrada.',list).className='tag-search-empty muted';
  info.textContent=(page+1)+'/'+max+' · '+draft.size+' selecionadas';prev.disabled=page===0;next.disabled=page+1>=max;
 }
 q.oninput=filter.onchange=()=>{page=0;draw()};
 const actions=el('div',undefined,d);actions.className='tag-selector-actions';btn('Confirmar',actions,()=>{apply([...draft]);d.close()});btn('Cancelar',actions,()=>d.close());
 const add=btn('Adicionar',actions,()=>tagEditor(undefined,{name:q.value,onSaved:t=>{
  if(single)draft.clear();draft.add(t.id);
  q.value=t.name;page=Math.max(0,Math.floor(filteredRows().findIndex(x=>x.id===t.id)/pageSize()));draw();q.focus();
 }}));add.title='Criar uma etiqueta sem sair da seleção';
 const resize=()=>{if(d.open)draw()};window.addEventListener('resize',resize);d.addEventListener('close',()=>{window.removeEventListener('resize',resize);d.remove()},{once:true});
 draw();d.showModal();q.focus();
}

function recordsFor(page){const rows=state.records.filter(r=>r.page===page&&(!activeTag||(r.tagIds||[]).includes(activeTag)));if(page==='Fazer')return orderTasks(rows,validateActionPrefs(state.actionPrefs));return rows}
function assignTags(recordId,ids){const old=state.records;state.records=old.map(r=>r.id===recordId?{...r,tagIds:[...new Set(ids)].filter(id=>state.tags.some(t=>t.id===id)),...(r.periodOrigin?{periodOverride:true}:{})}:r);if(!save()){state.records=old;return false}refreshCommittedViews({record:state.records.find(r=>r.id===recordId)});return true}
let current='Orbitar';const descriptions={Orbitar:'Sua trajetória em torno dos seus objetivos.',Fazer:'Tarefas e relógio de ponto',Habituar:'Hábitos e sequências',Focar:'Sessões de concentração',Agendar:'Acontecimentos futuros',Lançar:'Registros retroativos',Capturar:'Caixa de entrada de ideias',Avaliar:'Revisão diária',Ressignificar:'Reflexão sobre crenças limitantes'};
function render(page,privateTarget=null){if(typeof refreshActiveActionsGuard==='function')refreshActiveActionsGuard();if(page==='Reflexões'){openReflections();return;}if(page==='Dimensões'||page==='Evolução'||page==='Metas'){openMetas(page==='Dimensões'?'dimensions':'goals');return;}if(page==='Privacidade'||page==='Análise'){analyticsSettingsWindow();return;}if(page==='Gerenciamento'){managementSettingsWindow();return;}if(page==='Ressignificar'&&typeof closeReflectionsWindow==='function'){closeReflectionsWindow();document.getElementById('metas-window')?.remove();document.getElementById('metas-window-restore')?.remove();}if(page==='Indicadores')page='Meu Dia';if(['Início','Identidade','Loja','Galeria'].includes(page)&&!validateGameProfile(state.gameProfile).enabled)page='Orbitar';if(typeof ressignificarMounted!=='undefined'&&ressignificarMounted){if(page==='Ressignificar'){if(privateTarget)ressignificarMounted.openOrbital(privateTarget);return;}if(ressignificarMounted.isBusy()){$('status').textContent='Aguarde a operação privada de Ressignificar.';return}if(!ressignificarMounted.discard())return;closeRessignificarView();}if(typeof ressignificarDiaryClose==='function')closeRessignificarView();const pageChanged=current!==page;if(pageChanged){recordViewChoices.clear();if(page==='Orbitar')orbitOverview=true;}pendingRecordRefresh=false;if(page==='Orbitar'){if(orbitalPreviousTag!==null)activeTag=orbitalPreviousTag;orbitalPreviousTag=null;orbitalControlId=null;orbitalControlDate=null;orbitalControlSlot=null;}document.getElementById('orbit-help-pop')?.remove();if(page!=='Focar'){document.body.classList.remove('isolated');if(audio)ambient('')}current=page;const w=$('workspace');w.dataset.actionView=String(actionPages.includes(page));const gravityState=page==='Orbitar'?w.gravityView?.snapshot():null;w.gravityView?.destroy();w.gravityView=null;$('orbit-tray-restore')?.remove();w.replaceChildren();if(pageChanged){w.scrollTop=0;window.scrollTo(0,0)}el('h2',page,w);if(page==='Início'){renderGameHome(w);return}if(page==='Identidade'){renderGameIdentity(w);return}if(page==='Loja'){renderGameShop(w);return}if(page==='Galeria'){renderGameGallery(w);return}if(descriptions[page])el('p',descriptions[page],w);if(page==='Orbitar'){renderOrbit(w,gravityState);document.querySelectorAll('#pages button').forEach(b=>{const active=b.dataset.page===page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});return}if(page==='Arquivo'){renderArchive(w);return}if(menus.Dados.includes(page)){renderDataPage(page,w);return}if(page==='Ressignificar'){if(globalThis.OrbitarRessignificarRecordsUI&&globalThis.OrbitarRessignificarBridge){ressignificarMounted=globalThis.OrbitarRessignificarRecordsUI.mount(w,getRessignificarBridge(),{formatDate:t=>regionalStamp(t),formatDay:t=>regionalDate(t),onNotice:m=>actionFeedback(m),listActions:()=>globalThis.OrbitarRessignificarLinks?.project(state.records)||[],openAction:openRessignificarAction,listTools:listRessignificarTools,openTool:openRessignificarTool,orbitConnection:privateOrbitConnection,askOrbit:askPrivateOrbit,initialCardId:privateTarget});}else if(globalThis.OrbitarRessignificarUI)globalThis.OrbitarRessignificarUI.render(w);else el('p','Ressignificar indisponível. Verifique as atualizações do Orbitar.',w);document.querySelectorAll('#pages button').forEach(b=>{const active=b.dataset.page===page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});return}renderTagFilter(w);if(pages.includes(page)){if(['Fazer','Habituar','Focar'].includes(page))operational(page,w);else extendedPage(page,w);if(!recordsFor(page).length)el('p',activeTag?'Nenhum registro com esta etiqueta.':'Nenhum registro nesta página ainda.',w).className='empty-state';document.querySelectorAll('#pages button').forEach(b=>{const active=b.dataset.page===page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});return}const panel=el('div',undefined,w);panel.className='panel';el('h3','Módulo em desenvolvimento',panel);el('p','A estrutura desta página está preparada para a próxima etapa funcional.',panel);document.querySelectorAll('#pages button').forEach(b=>{const active=b.dataset.page===page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});w.focus()}
// Mecânica orbital: 30 dias locais, sem alterar os registros.
function orbitClamp(i,n=30){return Math.max(0,Math.min(n-1,i))}
function orbitWrap(i,n){return ((i%n)+n)%n}
function orbitNearest(target,current,n){return current+orbitDelta(current*2*Math.PI/n,target*2*Math.PI/n)*n/(2*Math.PI)}
function orbitAngle(x,y){return (Math.atan2(x,-y)+2*Math.PI)%(2*Math.PI)}
function orbitDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
function orbitDate(i,now=new Date()){const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()-29+orbitClamp(i));return d}
// Histórico derivado: não presume presença em eventos nem datas de capturas antigas.
function orbitHistory(records,k,now=Date.now()){
 const rows=[], on=t=>Number.isFinite(t)&&t<=now&&day(t)===k;
 const add=(r,detail)=>rows.push({id:r.id,page:r.page,name:r.name,tagIds:r.tagIds||[],detail});
 const start=new Date(k+'T00:00:00').getTime(), end=new Date(k+'T00:00:00');end.setDate(end.getDate()+1);
 
 for(const r of records){switch(r.page){
 case 'Fazer':if(on(r.completedAt))add(r,'Tarefa concluída');break;
 case 'Habituar':{const n=OrbitarTemporal.habitProgress(records,r,k,now).total;if(n>0&&start<=now)add(r,OrbitarTemporal.isDayHabit(r)?'Dia livre · '+n+(r.kind==='numeric'?' de quantidade registrada':' realização(ões) registrada(s)'):OrbitarTemporal.habitDayReached(r,n)?'Meta diária atingida · '+n:'Progresso registrado · '+n);break;}
 case 'Focar':if(on(r.finished))add(r,'Sessão concluída · '+duration(r.elapsed||0));break;
 case 'Agendar':{const t=occurrence(r,start);if(on(t)&&t<end.getTime())add(r,OrbitarTemporal.eventHistory(r).some(x=>x.occurrence===t)?'Compromisso cumprido':'Horário agendado passado · presença não confirmada');break;}
 case 'Lançar':{const ms=OrbitarTemporal.launchHistory(r).flatMap(x=>x.intervals).reduce((n,[a,b])=>n+(b<=now?Math.max(0,Math.min(+end,b)-Math.max(start,a)):0),0);if(ms>0||on(r.when))add(r,ms>0?'Lançamento · '+duration(ms):'Lançamento · sem duração neste dia');break;}
 case 'Capturar':if(on(r.capturedAt))add(r,'Ideia capturada'+(r.archived?' · arquivada atualmente':''));break;
 case 'Avaliar':if(r.date===k&&start<=now)add(r,'Revisão · energia '+r.energy+'/5 · humor '+r.mood+'/5');break;
 }}return rows;
}
// Planejamento derivado, separado das realizações.
function orbitPlanning(records,k,now=Date.now()){
 // Tarefas vencidas continuam acessíveis na data prevista.
 const rows=[], start=new Date(k+'T00:00:00'), end=new Date(start);end.setDate(end.getDate()+1);
 const add=(r,detail)=>rows.push({id:r.id,page:r.page,name:r.name,tagIds:r.tagIds||[],detail,planned:true});
 for(const r of records){
  if(r.page==='Fazer'&&!r.completedAt&&r.date===k){
   if(k===day(now)&&(r.started||r.taskPaused))rows.push({id:r.id,page:r.page,name:r.name,tagIds:r.tagIds||[],detail:r.started?'Execução em andamento':'Execução pausada'});
   else add(r,'Tarefa prevista · pendente');
  }
  if(k>=day(now)&&r.page==='Habituar'&&(r.days||[]).includes(start.getDay())&&!r.frozen?.includes(k)){
   const progress=OrbitarTemporal.habitProgress(records,r,k,now).total;
   if(!OrbitarTemporal.habitDayReached(r,progress))add(r,OrbitarTemporal.isDayHabit(r)?'Hábito livre · dia inteiro (sem meta)':'Hábito programado · '+(r.kind==='numeric'?'meta '+r.goal:'frequência semanal'));
  }
  if(k>=day(now)&&r.page==='Agendar'){const t=occurrence(r,+start);if(Number.isFinite(t)&&t>now&&t>=+start&&t<+end)add(r,'Compromisso previsto · '+regionalTime(t));}
 }
 return rows;
}
// Intervalos inclusivos em datas locais; períodos longos agrupados em meses.
function orbitBuckets(mode,from,to,now=new Date(),direction="past"){
 const end=new Date(now);end.setHours(12,0,0,0);let start=new Date(end);
 if(mode==='custom'){if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to))return [];start=new Date(from+'T12:00:00');const last=new Date(to+'T12:00:00');if(!Number.isFinite(+start)||!Number.isFinite(+last)||day(start)!==from||day(last)!==to||start>last)return [];end.setTime(+last);}
 else if(mode==='year'){start.setDate(1);start.setMonth(start.getMonth()-11)}else start.setDate(start.getDate()-Number(mode)+1);
 if(mode!=='custom'&&direction!=='past'){const today=new Date(now);today.setHours(12,0,0,0);if(direction==='today'){start=new Date(today);end.setTime(+today)}else{if(direction==='future')start=new Date(today);if(mode==='year'){end.setTime(+today);end.setMonth(end.getMonth()+12,0)}else{end.setTime(+today);end.setDate(end.getDate()+Number(mode)-1)}}}
 if(mode==='custom'&&direction!=='all'){
 const today=new Date(now);today.setHours(12,0,0,0);
 if(direction==='past'||direction==='today')end.setTime(Math.min(+end,+today));
 if(direction==='future'||direction==='today')start=new Date(Math.max(+start,+today));
 }
 if(!Number.isFinite(+start)||start>end)return [];
 const span=Math.round((Date.UTC(end.getFullYear(),end.getMonth(),end.getDate())-Date.UTC(start.getFullYear(),start.getMonth(),start.getDate()))/86400000)+1;
 if(span>3660)return [];
 const monthly=mode==='year'||span>90, out=[];let d=new Date(start);
 while(d<=end){const first=day(d);let last=new Date(d);if(monthly){last.setMonth(last.getMonth()+1,0);if(last>end)last=new Date(end)}out.push({from:first,to:day(last)});d=new Date(last);d.setDate(d.getDate()+1)}return out;
}
function orbitFiltered(rows,tag,types){return rows.filter(r=>(!tag||r.tagIds.includes(tag))&&types.includes(r.page))}
// Live focus is a projection, never a persisted activity or XP record.
function orbitLiveFocus(f,records,k,now){
 if(!f||k!==day(now))return null;
 return {id:'@live-focus',page:'Focar',name:f.name||'Foco livre',tagIds:records.find(x=>x.id===f.link)?.tagIds||[],detail:f.paused?'Foco pausado':f.phase==='rest'?'Descanso programado':'Sessão de foco em andamento',planned:false,liveFocus:true};
}
function privateOrbitalIndex(snapshot){return globalThis.OrbitarRessignificarModel?.validateOrbitalIndex(snapshot?.ressignificarOrbital,snapshot?.ressignificarVault)||null;}
function privateOrbitRows(index,now=Date.now()){return index?globalThis.OrbitarRessignificarModel?.orbitalRows(index,now)||[]:[];}
function orbitRecord(id,page){if(page==='Ressignificar')return privateOrbitRows(privateOrbitalIndex(state)).find(r=>r.id===id);return id==='@live-focus'&&page==='Focar'?orbitLiveFocus(state.focus,state.records,day(),Date.now()):state.records.find(x=>x.id===id&&(!page||x.page===page));}
function orbitStatusOptions(){return [["running","Executando"],["paused","Pausado"],["resting","Descansando"],["pending","Pendente"],["done","Concluído"],["late","Atrasado"],["inactive","Inativo"]]}
function normalizeOrbitStatuses(value){const keys=orbitStatusOptions().map(x=>x[0]);return Array.isArray(value)?keys.filter(k=>value.includes(k)):keys;}
function orbitRowStatus(row,records,now){if(row.page==='Ressignificar')return row.privateStatus||'inactive';const record=row.liveFocus?row:records.find(x=>x.id===row.id&&x.page===row.page);return record?orbitCardStatus(record,row.statusDate||row.date,records,now):"inactive";}
// Current overview is independent of dates and never creates activity/XP records.
function orbitOverviewRows(records,tag,types,now=Date.now(),focus=null,statuses=normalizeOrbitStatuses(),privateIndex=null){
 const today=day(now),rows=[],active=t=>['running','paused'].includes(t?.status),valid=t=>Number.isFinite(t)&&t>0;
 for(const r of records){
  if(!types.includes(r.page)||tag&&!(r.tagIds||[]).includes(tag))continue;
  let date=today,detail='',slotId=null;
  switch(r.page){
   case 'Fazer':
    detail=r.completedAt?'Conclusão: '+regionalDate(r.completedAt):r.date?'Data prevista: '+regionalDate(r.date):'Sem data prevista';
    if(!r.completedAt&&valid(r.started))detail='Execução iniciada em '+regionalDate(r.started)+' · '+regionalTime(r.started)+' · '+detail;
    break;
   case 'Habituar':{
    const slots=Object.entries(r.habitSlotTimers||{}).filter(([,t])=>active(t)).sort((a,b)=>Number(b[1].status==='running')-Number(a[1].status==='running'));
    if(slots.length&&(!active(r.habitTimer)||r.habitTimer.status==='paused'&&slots[0][1].status==='running'))[date,slotId]=slots[0][0].split(':');
    const n=OrbitarTemporal.habitProgress(records,r,date,now).total;
    detail=(date===today?'Hoje':regionalDate(date))+' · '+n+' realização(ões)';
    if(!active(r.habitTimer)&&!slots.length&&Array.isArray(r.days)&&!r.days.includes(new Date(today+'T12:00:00').getDay())&&!n)detail='Sem ocorrência programada para hoje';
    break;}
   case 'Focar':detail=valid(r.finished)?'Sessão concluída em '+regionalDate(r.finished):'Sessão registrada';if(valid(r.finished))date=day(r.finished);break;
   case 'Agendar':{
    const t=active(r.eventTimer)&&valid(r.eventTimer.occurrence)?r.eventTimer.occurrence:occurrence(r,+new Date(today+'T00:00:00'));
    if(valid(t)){date=day(t);detail='Compromisso: '+regionalDate(t)+' · '+regionalTime(t);}else detail='Compromisso sem data disponível';
    break;}
   case 'Lançar':
    if(valid(r.when))detail='Registro: '+regionalDate(r.when)+' · '+regionalTime(r.when);else detail='Lançamento registrado';
    if(!active(r.launchTimer)&&valid(r.when))date=day(r.when);break;
   case 'Capturar':
    if(valid(r.capturedAt)){date=day(r.capturedAt);detail='Capturada em '+regionalDate(r.capturedAt);}else detail='Ideia sem data de captura registrada';
    if(r.archived)detail+=' · Arquivada';break;
   case 'Avaliar':if(r.date)date=r.date;detail=r.date?'Revisão de '+regionalDate(r.date):'Revisão registrada';break;
   default:continue;
  }
  rows.push({id:r.id,page:r.page,name:r.name,tagIds:r.tagIds||[],date,statusDate:date,slotId,detail,overview:true});
 }
 const live=orbitLiveFocus(focus,records,today,now);if(live&&orbitFiltered([live],tag,types).length)rows.push({...live,date:today,overview:true});
 if(!tag&&types.includes('Ressignificar'))rows.push(...privateOrbitRows(privateIndex,now).map(r=>({...r,overview:true})));
 const priority=['running','paused','resting','late','pending','done','inactive'];
 return rows.map(r=>({r,status:orbitRowStatus(r,records,now)})).filter(x=>statuses.includes(x.status)).sort((a,b)=>priority.indexOf(a.status)-priority.indexOf(b.status)).map(x=>x.r);
}
function orbitProjectionKey(snapshot){return JSON.stringify([snapshot.records,snapshot.focus??null,snapshot.tags,snapshot.preferences,snapshot.orbitStatuses,snapshot.ressignificarOrbital??null]);}
function orbitRowsSignature(rows,records,now){return JSON.stringify(rows.map(r=>[r.id,r.page,r.name,r.date,r.detail,r.planned,r.slotId,r.tagIds,orbitRowStatus(r,records,now)]));}
function orbitBucketRows(records,bucket,tag,types,now=Date.now(),focus=null,statuses=normalizeOrbitStatuses(),privateIndex=null){
 const rows=[];for(let d=new Date(bucket.from+'T12:00:00');day(d)<=bucket.to;d.setDate(d.getDate()+1)){const k=day(d);let daily=orbitFiltered([...orbitHistory(records,k,now),...orbitPlanning(records,k,now),...([orbitLiveFocus(focus,records,k,now)].filter(Boolean))],tag,types).map(r=>({...r,date:k}));
 if(k===day(now)){
  const active=t=>['running','paused'].includes(t?.status);
  const missing=records.filter(r=>types.includes(r.page)&&(!tag||(r.tagIds||[]).includes(tag))).filter(r=>{
   if(r.page==='Fazer')return !r.completedAt&&(r.started||r.taskPaused||!r.date||r.date<k);
   if(r.page==='Habituar')return active(r.habitTimer)||Object.values(r.habitSlotTimers||{}).some(active);
   return r.page==='Agendar'?active(r.eventTimer):r.page==='Lançar'?active(r.launchTimer):false;
  }).filter(r=>!daily.some(x=>x.id===r.id&&x.page===r.page));
  if(missing.length)daily=[...orbitOverviewRows(missing,tag,types,now),...daily];
 }
 rows.push(...daily);
 }if(!tag&&types.includes('Ressignificar'))rows.push(...privateOrbitRows(privateIndex,now).filter(r=>r.date>=bucket.from&&r.date<=bucket.to));return rows.filter(r=>statuses.includes(orbitRowStatus(r,records,now)));
}
let orbitPosition=29,orbitAudio,orbitSelectedDate=null,orbitStatusRefresh=null,orbitOverview=true;
// Estado exclusivamente visual: preservado nos redesenhos desta sessão, sem gravar no backup.
let orbitHistoryExpanded=true;
let orbitPrefs={mode:"30",from:"",to:"",tag:"",types:[...pages,"Ressignificar"]};
function orbitClick(direction=1){if(state.orbitSound===false)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;orbitAudio ||= new AC();if(orbitAudio.state==='suspended')orbitAudio.resume().catch(()=>{});const t=orbitAudio.currentTime,o=orbitAudio.createOscillator(),g=orbitAudio.createGain();o.type='triangle';o.frequency.setValueAtTime(direction<0?720:850,t);o.frequency.exponentialRampToValueAtTime(direction<0?230:180,t+.035);g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.001,t+.045);o.connect(g);g.connect(orbitAudio.destination);o.start(t);o.stop(t+.05)}catch(e){}}
function orbitDisplayName(value){return typeof value==='string' ? Array.from(value.trim()).slice(0,24).join('')||'Você' : 'Você'}
// Geometria local do navegador, independente dos dados e backups.
function orbitWindowBounds(x,y,width,height,vw,vh,top=12){
 const maxWidth=Math.max(1,vw-24),minWidth=Math.min(280,maxWidth);
 width=Math.max(minWidth,Math.min(maxWidth,width));
 return {x:Math.max(12,Math.min(Math.max(12,vw-width-12),x)),y:Math.max(top,Math.min(Math.max(top,vh-height-12),y)),width};
}
const orbitActionColors={Fazer:'#4094AD',Habituar:'#45A461',Focar:'#585AB9',Agendar:'#C28B35',Lançar:'#A05CBC',Capturar:'#C55860',Avaliar:'#A33A5E',Ressignificar:'#846DAD'};
function orbitCoreColor(tags,tag,types){const t=tags.find(t=>t.id===tag);if(t&&/^#[0-9a-f]{6}$/i.test(t.color))return {color:t.color,label:'Etiqueta: '+t.name};if(types.length===1&&Object.hasOwn(orbitActionColors,types[0]))return {color:orbitActionColors[types[0]],label:types[0]};return {color:'',label:'Cor do tema'};}
function orbitWindowMode(value){return ['floating','docked','collapsed'].includes(value)?value:'docked'}
function orbitGestureAllowed(kind,interactive){return kind==='resize'||!interactive}
function setupOrbitWindow(panel,heading,layout){
 const key='orbitar.orbitWindow.v1';let stored=null;
 try{stored=JSON.parse(localStorage.getItem(key))}catch(e){}
 const valid=stored&&['x','y','width'].every(k=>Number.isFinite(stored[k]));
 const handle=el('button','↘',panel);handle.type='button';handle.className='orbit-resize-handle';handle.title='Redimensionar painel';handle.setAttribute('aria-label','Redimensionar painel com as setas');
 heading.tabIndex=0;heading.setAttribute('aria-label','Mover painel com as setas');heading.title='Arraste para mover';
 let gesture=null,mode='floating',geometry=valid?{x:stored.x,y:stored.y,width:stored.width}:null;
 function apply(x,y,width){const b=orbitWindowBounds(x,y,width,panel.offsetHeight,innerWidth,innerHeight,appHeaderBottom()+12);panel.style.width=b.width+'px';panel.style.right='auto';panel.style.bottom='auto';panel.style.left=b.x+'px';panel.style.top=b.y+'px';layout.style.setProperty('--orbit-width',b.width+'px');const c=orbitWindowBounds(b.x,b.y,b.width,panel.offsetHeight,innerWidth,innerHeight,appHeaderBottom()+12);panel.style.top=c.y+'px';}
 function remember(){if(mode==='floating'){const r=panel.getBoundingClientRect();geometry={x:r.left,y:r.top,width:r.width}}try{localStorage.setItem(key,JSON.stringify({...geometry,mode,lastExpanded}))}catch(e){$('status').textContent='Não foi possível salvar a posição do painel.'}}
 function start(e,mode){if(panel.dataset.mode!=='floating'||e.button!==0||gesture||!orbitGestureAllowed(mode,!!e.target.closest('details,button,select,label')))return;const r=panel.getBoundingClientRect();gesture={id:e.pointerId,mode,x:e.clientX,y:e.clientY,left:r.left,top:r.top,width:r.width};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault()}
 for(const [target,mode] of [[heading,'move'],[handle,'resize']]){
 target.addEventListener('pointerdown',e=>start(e,mode));target.addEventListener('pointermove',e=>{if(gesture?.id!==e.pointerId)return;const g=gesture,dx=e.clientX-g.x,dy=e.clientY-g.y;apply(g.left+(mode==='move'?dx:0),g.top+(mode==='move'?dy:0),g.width+(mode==='resize'?(Math.abs(dx)>=Math.abs(dy)?dx:dy):0))});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(event,e=>{if(gesture?.id===e.pointerId){gesture=null;remember()}});
 target.addEventListener('keydown',e=>{if(panel.dataset.mode!=='floating'||e.target!==target||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=panel.getBoundingClientRect(),dx=e.key==='ArrowLeft'?-16:e.key==='ArrowRight'?16:0,dy=e.key==='ArrowUp'?-16:e.key==='ArrowDown'?16:0;apply(r.left+(mode==='move'?dx:0),r.top+(mode==='move'?dy:0),r.width+(mode==='resize'?dx||dy:0));remember()});
 }
 const reset=btn('Restaurar posição',heading,()=>{panel.style.width=panel.style.left=panel.style.top=panel.style.right=panel.style.bottom='';layout.style.removeProperty('--orbit-width');geometry=null;remember()});reset.className='orbit-reset';
 reset.addEventListener('pointerdown',e=>e.stopPropagation());
 const observer=new ResizeObserver(()=>{if(!panel.isConnected){observer.disconnect();return}if(gesture||mode!=='floating'||!panel.getClientRects().length)return;const r=panel.getBoundingClientRect();if(r.right>innerWidth-12||r.bottom>innerHeight-12||r.left<12||r.top<appHeaderBottom()+12)apply(r.left,r.top,r.width)});observer.observe(document.documentElement);observer.observe(panel);
 const modeSelect=el('select',undefined,heading);modeSelect.setAttribute('aria-label','Modo do navegador orbital');for(const [v,t] of [['floating','Flutuante'],['docked','Acoplado'],['collapsed','Recolhido']])el('option',t,modeSelect).value=v;
 $('orbit-tray-restore')?.remove();const reopen=btn('◉ Abrir órbita',windowTray(),()=>setMode(lastExpanded));reopen.id='orbit-tray-restore';reopen.className='orbit-reopen window-restore';reopen.hidden=true;
 let lastExpanded=orbitWindowMode(stored?.lastExpanded);if(lastExpanded==='collapsed')lastExpanded='docked';
 function setMode(next,save=true){next=orbitWindowMode(next);if(save&&mode==='floating'&&next!==mode){const r=panel.getBoundingClientRect();geometry={x:r.left,y:r.top,width:r.width}}mode=next;if(mode!=='collapsed')lastExpanded=mode;panel.dataset.mode=mode;layout.dataset.orbitMode=mode;modeSelect.value=mode;panel.hidden=mode==='collapsed';reopen.hidden=mode!=='collapsed';handle.hidden=reset.hidden=mode!=='floating';heading.tabIndex=mode==='floating'?0:-1;panel.style.width=panel.style.left=panel.style.top=panel.style.right=panel.style.bottom='';layout.style.removeProperty('--orbit-width');if(mode==='floating'&&geometry)apply(geometry.x,geometry.y,geometry.width);if(save){try{localStorage.setItem(key,JSON.stringify({...geometry,mode,lastExpanded}))}catch(e){$('status').textContent='Não foi possível salvar o modo orbital.'}if(mode==='collapsed')reopen.focus();else modeSelect.focus()}}
 modeSelect.addEventListener('change',()=>setMode(modeSelect.value));setMode(orbitWindowMode(stored?.mode),false);
}
// Estado do cartão relativo à data exibida, sem presumir presença.
function captureStatus(r){return orbitStatusOptions().some(([key])=>key===r.ideaStatus&&key!=='late')?r.ideaStatus:'inactive';}
function captureStatusControl(a,r){const label=el('label',undefined,a);label.className='capture-status';const dot=el('i',undefined,label);dot.dataset.state=captureStatus(r);dot.setAttribute('aria-hidden','true');const select=el('select',undefined,label);select.setAttribute('aria-label','Status da ideia');for(const [key,name] of orbitStatusOptions().filter(([key])=>key!=='late')){const option=el('option',name,select);option.value=key;}select.value=captureStatus(r);select.disabled=!!r.archived;select.onchange=()=>{if(!commit({...r,ideaStatus:select.value}))select.value=captureStatus(r);};}
function orbitCardStatus(r,k,records,now=Date.now()){
 const today=day(now), running=t=>t?.status==='running', paused=t=>t?.status==='paused';
 if(r.page==='Ressignificar')return r.privateStatus||'inactive';
 if(r.liveFocus)return r.detail==='Foco pausado'?'paused':r.detail==='Descanso programado'?'resting':'running';
 if(r.page==='Fazer'){if(r.completedAt)return 'done';if(r.started&&k===today)return 'running';if(r.taskPaused&&k===today)return 'paused';return r.date&&r.date<today?'late':'pending';}
 if(r.page==='Habituar'){const slots=Object.entries(r.habitSlotTimers||{}).filter(([key])=>key.startsWith(k+':')).map(([,t])=>t);
  if((k===today&&running(r.habitTimer))||slots.some(running))return 'running';
  if((k===today&&paused(r.habitTimer))||slots.some(paused))return 'paused';
  if(r.frozen?.includes(k))return 'inactive';const loose=OrbitarTemporal.isDayHabit(r),n=OrbitarTemporal.habitProgress(records,r,k,now).total,reached=OrbitarTemporal.habitDayReached(r,n);
  if(reached)return 'done';if(Array.isArray(r.days)&&!r.days.includes(new Date(k+'T12:00:00').getDay())&&!n)return 'inactive';return k<today?(loose?'inactive':'late'):'pending';}
 if(r.page==='Agendar'){const t=occurrence(r,+new Date(k+'T00:00:00'));if(OrbitarTemporal.eventHistory(r).some(x=>x.occurrence===t))return 'done';if(running(r.eventTimer)&&r.eventTimer.occurrence===t)return 'running';if(paused(r.eventTimer)&&r.eventTimer.occurrence===t)return 'paused';return t<now?'late':'pending';}
 if(r.page==='Lançar'&&running(r.launchTimer)&&k===today)return 'running';if(r.page==='Lançar'&&paused(r.launchTimer)&&k===today)return 'paused';if(r.page==='Capturar')return r.archived?'inactive':captureStatus(r);return 'done';
}
function orbitHabitProgress(r,k,records,now=Date.now()){
 if(r.page!=='Habituar'||r.habitScheduleMode!=='scheduled')return '';
 const slots=r.habitSlots||[]; const goal=slots.length||r.goal||0;
 const n=OrbitarTemporal.habitProgress(records,r,k,now).total;
 return Math.min(goal,n)+'/'+goal+' sessões';
}
// Expansão independente para cada registro, dia e tipo de ocorrência da órbita.
// Bulk presentation controls operate on the current list only. Reuse the
// individual expansion setter so the in-memory choices survive redraws.
function renderCardBatchControls(parent,getCards,label='Fichas'){
 const tools=el('div',undefined,parent);tools.className='card-batch-controls';tools.setAttribute('role','group');tools.setAttribute('aria-label','Abrir e fechar '+label.toLocaleLowerCase('pt-BR'));
 const cards=()=>Array.from(getCards()).filter(card=>!card.hidden&&typeof card.setCardExpanded==='function');
 const apply=expanded=>{for(const card of cards())card.setCardExpanded(expanded);};
 const open=btn('Abrir todos',tools,()=>apply(true));open.title='Expandir todas as fichas desta lista';
 const close=btn('Fechar todos',tools,()=>apply(false));close.title='Recolher todas as fichas desta lista';
 function sync(){open.disabled=close.disabled=cards().length===0;}
 sync();return sync;
}
const orbitExpandedEntries=new Set();
let orbitEntrySerial=0;
function orbitEntryKey(r){return JSON.stringify([r.page,r.id,r.date,!!r.planned]);}
function paintOrbitEntryStatus(card,status){
 const name=orbitStatusOptions().find(([key])=>key===status)?.[1]||'Inativo';
 const compact=card.querySelector('.orbit-status-dot');
 if(compact){compact.dataset.state=status;compact.title=name;compact.setAttribute('aria-label','Status: '+name);}
 for(const dot of card.querySelectorAll('.orbit-signal i'))dot.classList.toggle('lit',dot.dataset.state===status);
 const label=card.querySelector('.orbit-state-label');if(label)label.textContent=name;
 const signal=card.querySelector('.orbit-signal');if(signal)signal.title=name;
}
function renderOrbitEntry(host,r){
 const card=el('div',undefined,host);card.className='orbit-entry'+(r.planned?' orbit-planned':'');
 card.dataset.orbitId=r.id;card.dataset.orbitDate=r.statusDate||r.date;card.dataset.orbitPage=r.page;
 const key=orbitEntryKey(r);
 const toggle=btn('',card,()=>setExpanded(card.dataset.expanded!=='true'));toggle.className='orbit-entry-toggle';
 el('strong',(r.planned?'Previsto · ':'')+r.page+' · '+r.name,toggle).className='orbit-entry-name';
 const compact=el('span',undefined,toggle);compact.className='orbit-status-dot';compact.setAttribute('role','img');
 const details=el('div',undefined,card);details.className='orbit-entry-details';details.id='orbit-entry-details-'+(++orbitEntrySerial);toggle.setAttribute('aria-controls',details.id);
 el('span',r.overview?r.detail:regionalDate(r.date)+' · '+r.detail,details);
 const tags=r.tagIds.map(id=>state.tags.find(t=>t.id===id)?.name).filter(Boolean);
 if(tags.length)el('span',tags.join(' · '),details).className='muted';
 const record=orbitRecord(r.id,r.page);
 const signal=el('span',undefined,details);signal.className='orbit-signal';signal.setAttribute('aria-hidden','true');
 for(const key of ['running','paused','resting','pending','done','late']){const dot=el('i',undefined,signal);dot.dataset.state=key;dot.setAttribute('aria-hidden','true');}
 el('span','',details).className='orbit-state-label';
 if(record?.page==='Habituar'&&record.habitScheduleMode==='scheduled')el('span',orbitHabitProgress(record,r.date,state.records),details).className='orbit-habit-progress';
 const open=btn('Abrir',details,()=>{const record=orbitRecord(r.id,r.page);if(!record)return;if(r.slotId)openOrbitalControl(record,r.date,r.slotId);else openOrbitalControl(record,r.date)});open.className='orbit-entry-open';open.disabled=!record;
 open.setAttribute('aria-label','Abrir ficha: '+r.page+' · '+r.name);
 function setExpanded(expanded){
  if(expanded)orbitExpandedEntries.add(key);else orbitExpandedEntries.delete(key);
  card.dataset.expanded=String(expanded);details.hidden=!expanded;
  toggle.setAttribute('aria-expanded',String(expanded));toggle.title=expanded?'Recolher cartão':'Expandir cartão';
 }
 card.setCardExpanded=setExpanded;
 paintOrbitEntryStatus(card,record?orbitCardStatus(record,r.date,state.records):'inactive');
 setExpanded(orbitExpandedEntries.has(key));
 return card;
}
function refreshOrbitSignals(){
 if(current!=='Orbitar')return;
 orbitStatusRefresh?.();
 for(const a of document.querySelectorAll('.orbit-entry[data-orbit-id]')){
  const r=orbitRecord(a.dataset.orbitId,a.dataset.orbitPage|| (a.dataset.orbitId==='@live-focus'?'Focar':null));
  paintOrbitEntryStatus(a,r?orbitCardStatus(r,a.dataset.orbitDate,state.records):'inactive');
  const open=a.querySelector('.orbit-entry-open');if(open)open.disabled=!r;
  const progress=a.querySelector('.orbit-habit-progress');if(progress&&r)progress.textContent=orbitHabitProgress(r,a.dataset.orbitDate,state.records);
 }
}
// Estado exclusivamente visual, independente dos dados e do relógio das ações.
const recordCardVisibility=new Map();
function recordCardKey(record){return record.page+':'+record.id;}
// Somente execuções temporais ainda abertas; não confundir tarefas pendentes nem ideias em desenvolvimento com cronômetros.
function activeActionEntries(snapshot){
 const entries=[],active=t=>t?.status==='running'||t?.status==='paused';
 const add=(record,status,extra={})=>entries.push({page:record.page,id:record.id,name:record.name||record.page,status,...extra});
 if(snapshot?.focus){const f=snapshot.focus;add({page:'Focar',id:'@live-focus',name:f.name||'Foco livre'},f.paused?'paused':f.phase==='rest'?'resting':'running');}
 for(const r of snapshot?.records||[]){
  if(r.page==='Fazer'&&!r.completedAt&&(Number.isFinite(r.started)&&r.started>0||r.taskPaused===true))add(r,Number.isFinite(r.started)&&r.started>0?'running':'paused');
  if(r.page==='Habituar'){
   if(active(r.habitTimer))add(r,r.habitTimer.status);
   for(const [key,t] of Object.entries(r.habitSlotTimers||{}))if(active(t)){
    const [date,slotId]=key.split(':');const slot=r.habitSlots?.find(x=>x.id===slotId);
    add(r,t.status,{date,slotId,slotTime:slot?.time});
   }
  }
  if(r.page==='Agendar'&&active(r.eventTimer))add(r,r.eventTimer.status,{occurrence:r.eventTimer.occurrence});
  if(r.page==='Lançar'&&active(r.launchTimer))add(r,r.launchTimer.status);
 }
 if(snapshot?.ressignificarOrbital){const M=globalThis.OrbitarRessignificarModel,index=M?.validateOrbitalIndex(snapshot.ressignificarOrbital,snapshot.ressignificarVault);if(index)for(const r of M.orbitalRows(index))if(active({status:r.privateStatus}))add(r,r.privateStatus);}
 return entries;
}
var exitGuardAttached,confirmedUpdateReload;
function warnActiveActionsBeforeUnload(event){
 if(confirmedUpdateReload){confirmedUpdateReload=false;return;}
 if(!activeActionEntries(state).length)return;
 event.preventDefault();event.returnValue=true;
}
function refreshActiveActionsGuard(){
 if(typeof window==='undefined'||typeof document==='undefined')return;
 const count=activeActionEntries(state).length;
 if(count&&!exitGuardAttached){window.addEventListener('beforeunload',warnActiveActionsBeforeUnload);exitGuardAttached=true;}
 else if(!count&&exitGuardAttached){window.removeEventListener('beforeunload',warnActiveActionsBeforeUnload);exitGuardAttached=false;}
 const button=document.getElementById('active-actions-toggle');
 if(button){
  button.hidden=!count;
  button.textContent='Ativas ('+count+')';
  button.setAttribute('aria-label',count+' execução(ões) em andamento ou pausada(s). Consulte antes de fechar.');
  button.title='Consultar atividades antes de fechar';
  button.onclick=openActiveActions;
 }
}
function authorizeConfirmedUpdateReload(){
 confirmedUpdateReload=true;
 setTimeout(()=>{confirmedUpdateReload=false},1000);
}
function openActiveActions(){
 let d=document.getElementById('active-actions-dialog');
 if(!d){d=el('dialog',undefined,document.body);d.id='active-actions-dialog';d.setAttribute('aria-label','Ações em andamento');}
 let offset=0;
 const draw=()=>{
  const entries=activeActionEntries(state),size=3;offset=Math.min(offset,Math.max(0,Math.ceil(entries.length/size)-1));d.replaceChildren();
  el('h2','Ações em andamento',d);
  el('p',entries.length?'Conclua as execuções que desejar antes de fechar o Orbitar. Fechar sem concluir não encerra os cronômetros.':'Não há execuções abertas.',d);
  const list=el('div',undefined,d);list.className='active-actions-list';
  for(const item of entries.slice(offset*size,(offset+1)*size)){
   const row=el('div',undefined,list);row.className='active-actions-row';
   const info=el('div',undefined,row),title=el('strong',item.page+' · '+item.name,info);title.title=item.name;
   const labels={running:'Executando',paused:'Pausado',resting:'Descansando'};
   const date=item.date||(Number.isFinite(item.occurrence)?day(item.occurrence):'');
   el('small',labels[item.status]+(date?' · '+regionalDate(date):'')+(item.slotTime?' · '+regionalClock(item.slotTime):''),info);
   btn('Abrir',row,()=>{
    const record=state.records.find(r=>r.id===item.id&&r.page===item.page);
    d.close();
    if(item.page==='Focar')render('Focar');
    else if(item.page==='Ressignificar')openPrivateOrbital(item.id);
    else if(record)openOrbitalControl(record,date||day(),item.slotId);
   });
  }
  const nav=el('div',undefined,d);nav.className='active-actions-nav';
  if(entries.length>size){btn('Anterior',nav,()=>{offset--;draw()}).disabled=offset===0;el('span',(offset+1)+' / '+Math.ceil(entries.length/size),nav);btn('Próximo',nav,()=>{offset++;draw()}).disabled=(offset+1)*size>=entries.length;}
  btn('Fechar',nav,()=>d.close());
 };
 draw();if(!d.open)d.showModal();
}

function recordCardDefaultOpen(record){
 const active=timer=>timer?.status==='running'||timer?.status==='paused';
 return !!(record.started||active(record.habitTimer)||Object.values(record.habitSlotTimers||{}).some(active)||record.eventTimer||record.launchTimer);
}
function renderRecordHeading(card,record){
 const key=recordCardKey(record);
 const title=el('h3',undefined,card);title.className='action-card-title';
 const toggle=btn('',title,()=>setExpanded(card.dataset.expanded!=='true'));toggle.className='action-card-toggle';
 el('span',record.name,toggle).className='action-card-name';
 function setExpanded(expanded){
  recordCardVisibility.set(key,expanded);
  card.dataset.expanded=String(expanded);toggle.setAttribute('aria-expanded',String(expanded));
  toggle.title=expanded?'Recolher ficha':'Expandir ficha';
 }
 card.setCardExpanded=setExpanded;
 setExpanded(recordCardVisibility.has(key)?recordCardVisibility.get(key):recordCardDefaultOpen(record));
 return toggle;
}
let orbitalControlId=null, orbitalControlDate=null, orbitalPreviousTag=null, orbitalControlSlot=null;
// A navegação é somente de leitura; resolve novamente o ID e a ocorrência antes de sair do cofre.
let privateOccurrenceTarget=null;
function openRessignificarAction(link){
 const found=globalThis.OrbitarRessignificarLinks?.resolve(state.records,link);
 if(!found||!ressignificarMounted||ressignificarMounted.isDirty()||ressignificarMounted.isBusy())return false;
 const r=state.records.find(x=>x.id===found.row.recordId&&x.page===found.row.page);if(!r)return false;
 const occurrence=found.occurrence;
 privateOccurrenceTarget=occurrence?{recordId:r.id,id:occurrence.id}:null;
 try{
  openOrbitalControl(r,occurrence?.day||day(),occurrence?.slotId||null);
  if(current!==r.page)return false;
  // A ficha de origem permanece aberta; quando há histórico, posiciona exatamente
  // a ocorrência escolhida. O vínculo privado nunca é gravado na ficha externa.
  if(occurrence?.history==='event')eventHistoryView(r,occurrence.id);
  if(occurrence?.history==='launch')launchHistoryView(r,occurrence.id);
  return true;
 }
 finally{privateOccurrenceTarget=null;}
}
// Integrações unidirecionais: nenhum título, conteúdo, ID de crença, XP ou tempo sai do cofre.
function listRessignificarTools(){
 const M=globalThis.OrbitarRessignificarModel;
 let decks=[],maps=[],grades=[];
 try{decks=OrbitarMemorizadora.validate(state.memorizadora).decks}catch{}
 try{maps=validateMapear(state.mapear)?.maps||[]}catch{}
 try{grades=periodState().grades}catch{}
 return M.projectTools({decks,maps,grades});
}
function openRessignificarTool(request){
 const M=globalThis.OrbitarRessignificarModel;
 if(!ressignificarMounted||ressignificarMounted.isDirty()||ressignificarMounted.isBusy()||!ressignificarBridge?.isUnlocked()||!M.TOOLS.includes(request?.tool)||!['new','open'].includes(request.mode))return false;
 let ref=null;
 try{if(request.ref){ref=M.toolLink(request.ref);if(ref.tool!==request.tool||!listRessignificarTools().some(x=>M.toolKey(x.ref)===M.toolKey(ref)))return false;}}catch{return false;}
 if(request.mode==='open'&&!ref)return false;
 if($('dialog')?.open)return false;
 // O destino recebe somente recurso público selecionado ou intenção de criar.
 render('Orbitar');if(current!=='Orbitar'||ressignificarMounted)return false;
 const mode=request.mode;
 const warn=() => actionFeedback('Conclua ou cancele a edição aberta na ferramenta e tente novamente.');
 try{
  if(request.tool==='Memorizadora'){openMemorizadora();if(!$('memorizadora-window')?.ressignificarResource?.(mode,ref))warn();}
  else if(request.tool==='Periodizadora'){openPeriodizadora();if(!$('periodizadora-window')?.ressignificarResource?.(mode,ref))warn();}
  else if(request.tool==='Mapeadora'){
   openMapear();const frame=$('mapear-window')?.querySelector('iframe');
   if(!frame){warn();return true;}
   const launch=()=>{try{if(!frame.contentWindow.orbitarMapearResource?.(mode,ref?.containerId||null))warn();}catch{warn();}};
   if(typeof frame.contentWindow?.orbitarMapearResource==='function')launch();else frame.addEventListener('load',launch,{once:true});
  }
 }catch{warn();}
 return true;
}
function openPrivateOrbital(id){
 if(!privateOrbitRows(privateOrbitalIndex(state)).some(r=>r.id===id))return false;
 if(current==='Ressignificar'&&ressignificarMounted)return ressignificarMounted.openOrbital(id);
 render('Ressignificar',id);return current==='Ressignificar';
}
function openOrbitalControl(record,date,slotId=null){if(record.page==='Ressignificar'){openPrivateOrbital(record.id);return;}recordCardVisibility.set(recordCardKey(record),true);recordViewChoices.clear();orbitalPreviousTag=activeTag;activeTag='';orbitalControlId=record.id;orbitalControlDate=date;orbitalControlSlot=slotId;render(record.page);}
function markOrbitalControl(a,r){a.dataset.recordId=r.id;if(orbitalControlId!==r.id)return; a.tabIndex=-1;requestAnimationFrame(()=>{if(a.isConnected){a.focus({preventScroll:true});a.scrollIntoView({block:'start'});}});}
function renderOrbit(w,gravityState=null){
 const layout=el('div',undefined,w);layout.className='orbit-layout';
 const content=el('div',undefined,layout);content.className='orbit-content';
 const filterBar=el('div',undefined,content);filterBar.className='orbit-filter-bar';
 const filterSummary=el('span','',filterBar);filterSummary.className='orbit-filter-summary';filterSummary.setAttribute('aria-live','polite');
 const filterButton=btn('',filterBar,openFilters);filterButton.className='orbit-filter-launch';filterButton.setAttribute('aria-haspopup','dialog');filterButton.setAttribute('aria-controls','orbit-filters-dialog');filterButton.setAttribute('aria-expanded','false');
 const filterIcon=document.createElementNS('http://www.w3.org/2000/svg','svg');filterIcon.setAttribute('viewBox','0 0 24 24');filterIcon.setAttribute('aria-hidden','true');const filterPath=document.createElementNS('http://www.w3.org/2000/svg','path');filterPath.setAttribute('d','M3 6h18M3 12h18M3 18h18M8 3v6M16 9v6M10 15v6');filterIcon.append(filterPath);filterButton.append(filterIcon);el('span','Filtros',filterButton);
 const filterDialog=el('dialog',undefined,content);filterDialog.id='orbit-filters-dialog';filterDialog.className='orbit-filter-dialog';filterDialog.setAttribute('aria-labelledby','orbit-filter-title');
 const filterHead=el('div',undefined,filterDialog);filterHead.className='orbit-filter-head';const filterTitle=el('h3','Filtros da órbita',filterHead);filterTitle.id='orbit-filter-title';
 const filterClose=btn('×',filterHead,()=>filterDialog.close());filterClose.className='orbit-filter-close';filterClose.setAttribute('aria-label','Fechar filtros');
 const filterNav=el('div',undefined,filterDialog);filterNav.className='orbit-filter-nav';filterNav.setAttribute('aria-label','Seções dos filtros');const filterNavButtons=[];
 function filterStep(key){filterDialog.dataset.step=key;for(const [name,b] of filterNavButtons){b.classList.toggle('active',name===key);b.setAttribute('aria-pressed',String(name===key));}}
 for(const [key,label] of [['fields','Opções'],['actions','Ações'],['statuses','Status']])filterNavButtons.push([key,btn(label,filterNav,()=>filterStep(key))]);
 const filterBody=el('div',undefined,filterDialog);filterBody.className='orbit-filter-body';
 const fieldGrid=el('div',undefined,filterBody);fieldGrid.className='orbit-filter-fields';fieldGrid.dataset.filterStep='fields';
 const field=(name,kind,cls='')=>{const l=el('label',undefined,fieldGrid);l.className='orbit-filter-field '+cls;el('span',name,l);return el(kind,undefined,l)};
 const periodOptions=[['7','7 dias'],['30','30 dias'],['90','90 dias'],['year','12 meses'],['custom','Personalizado']];
 const period=field('Período','select','orbit-filter-period');for(const [v,t] of periodOptions)el('option',t,period).value=v;
 const directionOptions=[['all','Passado, presente e futuro'],['past','Passado'],['today','Presente'],['future','Futuro']];
 const direction=field('Direção temporal','select','orbit-filter-direction');for(const [v,t] of directionOptions)el('option',t,direction).value=v;
 const tagField=el('div',undefined,fieldGrid);tagField.className='orbit-filter-field orbit-filter-tag';el('span','Etiquetas',tagField);let draftTag='';
 const tagButton=btn('Todas',tagField,()=>openTagSelector(draftTag?[draftTag]:[],ids=>{draftTag=ids[0]||'';refreshTag()},true));tagButton.classList.add('orbit-tag-filter');
 function refreshTag(){const tag=state.tags.find(t=>t.id===draftTag);if(!tag)draftTag='';const name=tag?.name||'Todas';tagButton.textContent=name;tagButton.title='Filtrar por etiqueta: '+name;tagButton.setAttribute('aria-label',tagButton.title)}
 const from=field('De','input','orbit-filter-date'),to=field('Até','input','orbit-filter-date');from.type=to.type='date';regionalNativeInput(from);regionalNativeInput(to);
 function syncCustom(){from.parentElement.hidden=to.parentElement.hidden=period.value!=='custom'}
 period.onchange=syncCustom;
 const groups=el('div',undefined,filterBody);groups.className='orbit-filter-groups';const orbitalTypes=[...pages,'Ressignificar'],statusOptions=orbitStatusOptions();
 function filterGroup(title,key,options,status=false){
  const group=el('section',undefined,groups);group.className='orbit-filter-group';group.dataset.filterStep=key;
  const head=el('div',undefined,group);head.className='orbit-filter-group-head';el('strong',title,head);
  const bulk=el('div',undefined,head);bulk.className='orbit-filter-bulk';
  const items=el('div',undefined,group);items.className=status?'orbit-filter-grid orbit-signal-legend orbit-status-filter':'orbit-filter-grid orbit-types';items.setAttribute('role','group');items.setAttribute('aria-label','Filtrar por '+title.toLowerCase());
  const inputs=options.map(([value,label])=>{const item=el('label',undefined,items);item.className='orbit-filter-option';const c=el('input',undefined,item);c.type='checkbox';c.value=value;if(status){const dot=el('i',undefined,item);dot.dataset.state=value;dot.setAttribute('aria-hidden','true')}el('span',label,item).className='orbit-filter-option-label';const mark=el('span','✓',item);mark.className='orbit-filter-check';mark.setAttribute('aria-hidden','true');return c});
  btn('Selecionar todos',bulk,()=>inputs.forEach(c=>c.checked=true));btn('Limpar seleção',bulk,()=>inputs.forEach(c=>c.checked=false));return inputs;
 }
 const checks=filterGroup('Ações','actions',orbitalTypes.map(p=>[p,p])),statusChecks=filterGroup('Status','statuses',statusOptions,true);
 let resetOverview=false;
 const filterError=el('p','',filterBody);filterError.className='orbit-filter-error';filterError.setAttribute('role','alert');
 const filterFooter=el('div',undefined,filterDialog);filterFooter.className='orbit-filter-footer';
 btn('Limpar filtros',filterFooter,()=>{resetOverview=true;period.value='30';direction.value='all';from.value=day(orbitDate(0));to.value=day();draftTag='';refreshTag();syncCustom();checks.forEach(c=>c.checked=true);statusChecks.forEach(c=>c.checked=true);filterError.textContent=''});
 const applyFilter=btn('Aplicar filtros',filterFooter,applyFilters);applyFilter.className='primary orbit-filter-apply';const applyArrow=el('span','→',applyFilter);applyArrow.setAttribute('aria-hidden','true');
 filterDialog.addEventListener('close',()=>{filterButton.setAttribute('aria-expanded','false')});
 function openFilters(){
  period.value=orbitPrefs.mode;direction.value=orbitPrefs.direction||'all';from.value=orbitPrefs.from||day(orbitDate(0));to.value=orbitPrefs.to||day();draftTag=orbitPrefs.tag;refreshTag();syncCustom();
  checks.forEach((c,i)=>c.checked=orbitPrefs.types.includes(orbitalTypes[i]));const enabled=normalizeOrbitStatuses(state.orbitStatuses);statusChecks.forEach((c,i)=>c.checked=enabled.includes(statusOptions[i][0]));
  resetOverview=false;filterError.textContent='';filterStep('fields');filterDialog.showModal();filterButton.setAttribute('aria-expanded','true');
 }
 function refreshFilterSummary(){
  const p=periodOptions.find(x=>x[0]===orbitPrefs.mode)?.[1]||'30 dias',count=orbitPrefs.types.length,statusCount=normalizeOrbitStatuses(state.orbitStatuses).length;
  const tagName=state.tags.find(t=>t.id===orbitPrefs.tag)?.name||'',directionName=orbitPrefs.direction!=='all'?directionOptions.find(x=>x[0]===orbitPrefs.direction)?.[1]:'';
  const detail=[p,count+(count===1?' ação':' ações'),statusCount+' status',directionName,tagName].filter(Boolean).join(' · ');
  filterSummary.textContent=detail;filterSummary.title=orbitPrefs.mode==='custom'?detail+' · '+regionalDate(orbitPrefs.from)+' — '+regionalDate(orbitPrefs.to):detail;
 }
 function applyFilters(){
  refreshTag();const next={mode:period.value,direction:direction.value,from:from.value,to:to.value,tag:draftTag,types:orbitalTypes.filter((_,i)=>checks[i].checked)};
  if(!orbitBuckets(next.mode,next.from,next.to,new Date(),next.direction).length){filterError.textContent='Verifique as datas e a direção temporal (máximo de 3660 dias).';filterStep('fields');return;}
  const old=state.orbitStatuses,enabled=statusOptions.filter((_,i)=>statusChecks[i].checked).map(x=>x[0]);
  if(JSON.stringify(normalizeOrbitStatuses(old))!==JSON.stringify(enabled)){state.orbitStatuses=enabled;if(!save()){state.orbitStatuses=old;filterError.textContent='Não foi possível aplicar os filtros. Tente novamente.';return;}}
  const temporalChanged=next.mode!==orbitPrefs.mode||next.direction!==orbitPrefs.direction||(next.mode==='custom'&&(next.from!==orbitPrefs.from||next.to!==orbitPrefs.to));
  if(resetOverview&&next.mode==='30'&&next.direction==='all')orbitOverview=true;else if(temporalChanged)orbitOverview=false;
  orbitPrefs=next;filterDialog.close();rebuild(temporalChanged);
 }
 const error=el('p','',content);error.className='orbit-filter-notice';error.setAttribute('role','status');let buckets=[],cache=[],step=0,rotation=0,shown=-1,completed=false;
 const panel=el('section',undefined,layout);panel.className='orbit-panel orbit-floating';panel.setAttribute('aria-label','Navegador orbital');
 const heading=el('div',undefined,panel);heading.className='orbit-window-heading';el('strong','Navegador orbital',heading);const help=btn('?',heading,()=>{const existing=document.getElementById('orbit-help-pop');if(existing){existing.hidePopover();return}const box=el('aside',undefined,document.body);box.id='orbit-help-pop';box.className='orbit-help-pop';box.setAttribute('popover','auto');box.setAttribute('aria-label','Ajuda da órbita');el('strong','Ajuda da órbita',box);el('p','Gire nos dois sentidos. Arraste a esfera ou use a roda e as setas. Pontos maiores indicam mais registros.',box);el('p','No modo flutuante, arraste o cabeçalho para mover e a alça inferior direita para redimensionar.',box);btn('Fechar',box,()=>box.hidePopover());box.addEventListener('toggle',e=>{if(e.newState==='closed'){box.remove();help.setAttribute('aria-expanded','false')}});box.showPopover();const r=help.getBoundingClientRect();box.style.left=Math.max(8,Math.min(r.right-box.offsetWidth,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(r.bottom+8,innerHeight-box.offsetHeight-8))+'px';help.setAttribute('aria-expanded','true')});help.setAttribute('aria-label','Ajuda da órbita');help.setAttribute('aria-expanded','false');
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','-72 -52 484 394');svg.setAttribute('role','group');svg.setAttribute('aria-label','Catraca orbital de 30 dias');panel.append(svg);
 svg.innerHTML=`<defs><radialGradient id="orbit-core" cx="30%" cy="25%" r="85%"><stop offset="0%" stop-color="var(--color-1)"/><stop offset="55%" stop-color="var(--color-3)"/><stop offset="100%" stop-color="var(--color-5)"/></radialGradient><radialGradient id="orbit-user" cx="30%" cy="25%" r="85%"><stop offset="0%" stop-color="white"/><stop offset="45%" stop-color="var(--color-2)"/><stop offset="100%" stop-color="var(--color-4)"/></radialGradient></defs><circle cx="170" cy="145" r="108" class="orbit-track"/><circle cx="170" cy="145" r="103" class="orbit-inner"/><g class="orbit-marks"></g><path d="M170 37 A108 108 0 0 1 270 104" class="orbit-trail"/><circle cx="170" cy="145" r="58" class="orbit-halo"/><circle cx="170" cy="145" r="48" fill="url(#orbit-core)"/><g class="orbit-arm" tabindex="0" role="slider" aria-label="Dia na órbita" aria-valuemin="0" aria-valuemax="29"><circle cx="170" cy="37" r="22" fill="transparent"/><circle cx="170" cy="37" r="17" class="orbit-halo"/><circle cx="170" cy="37" r="10" fill="url(#orbit-user)" stroke="var(--surface)" stroke-width="1.5"/></g><g class="orbit-identity" tabindex="0" role="button" aria-label="Editar identidade orbital"><rect width="116" height="38" rx="9" class="orbit-id-bg"/><circle cx="19" cy="19" r="13" class="orbit-id-avatar"/><text x="19" y="23" text-anchor="middle" class="orbit-id-initial"></text><clipPath id="orbit-photo-clip"><circle cx="19" cy="19" r="13"/></clipPath><image x="6" y="6" width="26" height="26" clip-path="url(#orbit-photo-clip)"/><text x="38" y="23" class="orbit-label orbit-you"></text></g>`;
 const marks=svg.querySelector('.orbit-marks'),arm=svg.querySelector('.orbit-arm'),trail=svg.querySelector('.orbit-trail'),you=svg.querySelector('.orbit-you');
 const identity=svg.querySelector('.orbit-identity'),portrait=identity.querySelector('image'),initial=identity.querySelector('.orbit-id-initial');
 function editName(){const d=$('dialog');d.replaceChildren();el('h2','Identidade orbital',d);const f=el('form',undefined,d),l=el('label','Nome ou apelido',f),input=el('input',undefined,l);input.maxLength=24;input.value=state.orbitName||'';input.placeholder='Você';let photo=state.orbitPhoto||'',revision=0;const preview=el('img',undefined,f);preview.className='orbit-profile-preview';preview.alt='Prévia da fotografia';const file=el('input',undefined,el('label','Escolher fotografia',f));file.type='file';file.accept='image/jpeg,image/png,image/webp';const zoom=el('input',undefined,el('label','Ampliação do recorte',f));zoom.type='range';zoom.min=1;zoom.max=3;zoom.step=.05;zoom.value=1;const horizontal=el('input',undefined,el('label','Posição horizontal',f)),vertical=el('input',undefined,el('label','Posição vertical',f));for(const c of [horizontal,vertical]){c.type='range';c.min=0;c.max=100;c.value=50}let source=null;const error=el('p','',f);error.setAttribute('role','alert');const actions=el('div',undefined,f);actions.className='actions';const submit=el('button','Salvar',actions);submit.type='submit';btn('Cancelar',actions,()=>d.close());function show(){preview.hidden=!photo;if(photo)preview.src=photo;else preview.removeAttribute('src')}function crop(){if(!source)return;const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const size=Math.min(source.naturalWidth,source.naturalHeight)/Number(zoom.value);canvas.getContext('2d').drawImage(source,(source.naturalWidth-size)*horizontal.value/100,(source.naturalHeight-size)*vertical.value/100,size,size,0,0,256,256);photo=canvas.toDataURL('image/webp',.85);show()}for(const c of [zoom,horizontal,vertical])c.oninput=crop;btn('Remover foto',f,()=>{revision++;source=null;photo='';file.value='';submit.disabled=false;show()});file.onchange=async()=>{const selected=file.files[0];if(!selected)return;const token=++revision;submit.disabled=true;error.textContent='';let url;try{if(!['image/jpeg','image/png','image/webp'].includes(selected.type)||selected.size>15*1024*1024)throw Error('Escolha JPG, PNG ou WebP de até 15 MB.');url=URL.createObjectURL(selected);const img=new Image();img.src=url;await img.decode();if(token!==revision||!d.open)return;source=img;zoom.value=1;horizontal.value=vertical.value=50;crop()}catch(e){if(token===revision)error.textContent=e.message||'Não foi possível abrir a foto.'}finally{if(url)URL.revokeObjectURL(url);if(token===revision)submit.disabled=false}};show();f.onsubmit=e=>{e.preventDefault();if(submit.disabled)return;const oldName=state.orbitName,oldPhoto=state.orbitPhoto;state.orbitName=input.value.trim();state.orbitPhoto=photo;if(!save()){state.orbitName=oldName;state.orbitPhoto=oldPhoto;error.textContent='Não foi possível salvar a identidade.';return}updateName();d.close()};d.showModal();input.focus()}
 function updateName(){const name=orbitDisplayName(state.orbitName);you.textContent=name;identity.setAttribute('aria-label','Editar identidade orbital: '+name);identity.style.display=state.orbitIdentity===false?'none':'';identity.setAttribute('tabindex',state.orbitIdentity===false?'-1':'0');you.removeAttribute('textLength');if(you.getComputedTextLength()>72){you.setAttribute('textLength','72');you.setAttribute('lengthAdjust','spacingAndGlyphs')}initial.textContent=Array.from(name)[0].toUpperCase();if(state.orbitPhoto){portrait.setAttribute('href',state.orbitPhoto);portrait.style.display='';initial.style.display='none'}else{portrait.removeAttribute('href');portrait.style.display='none';initial.style.display=''}}
 identity.addEventListener('pointerdown',e=>e.stopPropagation());identity.addEventListener('click',editName);identity.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();editName()}});
 const coreLabel=el('p','',panel);coreLabel.className='orbit-core-label';const controls=el('div',undefined,panel);controls.className='orbit-controls';const prev=btn('← Anterior',controls,()=>select(orbitPosition-1)),date=el('strong','',controls),next=btn('Próximo →',controls,()=>select(orbitPosition+1));date.setAttribute('aria-live','polite');
 const dateButtons=el('div',undefined,panel);dateButtons.className='orbit-controls';const allActionsButton=btn('Todas',dateButtons,()=>{orbitOverview=true;showOverview()});allActionsButton.title='Exibir todas as ações, independentemente de data';const todayButton=btn('Hoje',dateButtons,()=>{const i=buckets.findIndex(b=>b.from<=day()&&b.to>=day());if(i>=0)select(Math.round(orbitNearest(i,rotation,buckets.length)),true,true)});todayButton.className='orbit-today-button';const options=el('div',undefined,panel);options.className='orbit-controls';const label=el('label',undefined,options),sound=el('input',undefined,label);sound.type='checkbox';sound.checked=state.orbitSound!==false;sound.onchange=()=>{const old=state.orbitSound;state.orbitSound=sound.checked;if(!save()){state.orbitSound=old;sound.checked=old!==false}orbitClick()};label.append(' Clique sonoro');const idLabel=el('label',undefined,options),visible=el('input',undefined,idLabel);visible.type='checkbox';visible.checked=state.orbitIdentity!==false;idLabel.append(' Exibir identidade');visible.onchange=()=>{const old=state.orbitIdentity;state.orbitIdentity=visible.checked;if(!save()){state.orbitIdentity=old;visible.checked=old!==false}updateName()};
 const history=el('section',undefined,content);history.className='orbit-history panel';
 const historyHeading=el('h3',undefined,history);historyHeading.className='orbit-history-title';
 const historyToggle=btn('',historyHeading,()=>setHistoryExpanded(!orbitHistoryExpanded));historyToggle.className='orbit-history-toggle';historyToggle.setAttribute('aria-controls','orbit-history-body');
 const historyTitle=el('span','Histórico do intervalo',historyToggle);historyTitle.className='orbit-history-name';
 const historyCount=el('span','',historyToggle);historyCount.className='orbit-history-count';historyCount.setAttribute('aria-live','polite');
 const historyBody=el('div',undefined,history);historyBody.id='orbit-history-body';historyBody.className='orbit-history-body';
 function setHistoryExpanded(expanded){orbitHistoryExpanded=expanded;history.dataset.expanded=String(expanded);historyToggle.setAttribute('aria-expanded',String(expanded));historyBody.hidden=!expanded;historyCount.hidden=expanded;}
 setHistoryExpanded(orbitHistoryExpanded);
 const historyHead=el('div',undefined,historyBody);historyHead.className='orbit-history-head';
 const summary=el('p','',historyBody);summary.className='orbit-history-summary';summary.setAttribute('aria-live','polite');
 if(state.ressignificarVault&&!privateOrbitalIndex(state))el('p','Desbloqueie Ressignificar uma vez para incluir as fichas privadas nesta visão.',historyBody).className='muted';
 const entries=el('div',undefined,historyBody);const syncBatch=renderCardBatchControls(historyHead,()=>entries.children,'cartões orbitais');
 let gravityRows=[],gravityScroll=0;
 const gravityAPI=globalThis.OrbitarGravidadeZero;
 function gravityProjection(rows){
  const now=Date.now(),today=day(now),next=new Date(now);next.setDate(next.getDate()+1);
  return gravityAPI.project(rows.map((r,i)=>{const record=orbitRecord(r.id,r.page);
   return {...r,key:JSON.stringify([r.page,r.id,r.date,r.slotId||'',!!r.planned,i]),status:orbitRowStatus(r,state.records,now),
    priority:record?.priority,due:r.page==='Fazer'?record?.date:r.page==='Agendar'||r.page==='Habituar'?r.date:r.page==='Ressignificar'&&r.privateDue!==null?r.date:''};
  }),today,day(next));
 }
 function leaveGravity(restore=true){
  w.gravityView?.destroy();w.gravityView=null;
  if(restore){w.scrollTop=gravityScroll;gravityButton?.focus({preventScroll:true});}
 }
 function enterGravity(initial={}){
  if(!gravityAPI||w.gravityView)return;
  gravityScroll=initial.scroll??w.scrollTop;
  w.gravityView=gravityAPI.mount(w,{items:gravityProjection(gravityRows),initial,speed:validatePreferences(state.preferences).gravitySpeed,onSpeedChange:gravitySpeed=>updatePreferences({gravitySpeed}),
   onBack:()=>leaveGravity(),onOpen:r=>{const record=orbitRecord(r.id,r.page);if(!record)return;leaveGravity(false);openOrbitalControl(record,r.date,r.slotId||null);}});
  const snapshot=w.gravityView.snapshot;w.gravityView.snapshot=()=>({...snapshot(),scroll:gravityScroll});
 }
 const gravityButton=gravityAPI?btn('Gravidade Zero',historyHead,()=>enterGravity()):null;
 if(gravityButton){gravityButton.title='Abrir visualização orbital em página inteira';gravityButton.classList.add('gravity-launch');}

 function updateHistory(rows){const total=state.records.length+(state.focus?1:0)+(privateOrbitalIndex(state)?.items.length||0);historyCount.textContent=orbitOverview?rows.length+' de '+total+(total===1?' ação':' ações'):rows.length+(rows.length===1?' registro':' registros');summary.textContent=orbitOverview?rows.length+' de '+total+' ação(ões) · todas as datas':rows.length+' registro(s) · '+rows.filter(r=>!r.planned&&r.page!=='Agendar'&&!r.overview).length+' ação(ões) registradas · '+rows.filter(r=>r.planned).length+' agendamento(s)';entries.replaceChildren();if(!rows.length)el('p','Nenhum registro para estes filtros.',entries).className='muted';for(const r of rows)renderOrbitEntry(entries,r);syncBatch();gravityRows=rows;if(w.gravityView&&gravityAPI)w.gravityView.update(gravityProjection(rows));}
 let overviewSignature='',intervalSignature='',projectionKey='',projectionDay='';
 function showOverview(){const now=Date.now(),rows=orbitOverviewRows(state.records,orbitPrefs.tag,orbitPrefs.types,now,state.focus,normalizeOrbitStatuses(state.orbitStatuses),privateOrbitalIndex(state));historyTitle.textContent='Todas as ações';allActionsButton.setAttribute('aria-pressed','true');overviewSignature=orbitRowsSignature(rows,state.records,now);updateHistory(rows);}
 function rebuild(reset=true){projectionKey=orbitProjectionKey(state);projectionDay=day();const selected=orbitSelectedDate;drag=null;wheel=0;orbitPrefs={...orbitPrefs,direction:orbitPrefs.direction||'all',from:orbitPrefs.from||day(orbitDate(0)),to:orbitPrefs.to||day(),tag:state.tags.some(t=>t.id===orbitPrefs.tag)?orbitPrefs.tag:''};refreshFilterSummary();const core=orbitCoreColor(state.tags,orbitPrefs.tag,orbitPrefs.types);coreLabel.textContent=core.label;const stops=svg.querySelectorAll('#orbit-core stop');['var(--color-1)','var(--color-3)','var(--color-5)'].forEach((fallback,i)=>stops[i].setAttribute('stop-color',core.color?[`color-mix(in srgb, ${core.color} 35%, white)`,core.color,`color-mix(in srgb, ${core.color} 65%, black)`][i]:fallback));buckets=orbitBuckets(orbitPrefs.mode,orbitPrefs.from,orbitPrefs.to,new Date(),orbitPrefs.direction);error.textContent=buckets.length?'':'Nenhuma data neste filtro. Verifique o intervalo e a direção temporal (máximo de 3660 dias).';svg.hidden=!buckets.length;controls.hidden=!buckets.length;todayButton.hidden=!buckets.some(b=>b.from<=day()&&b.to>=day());marks.replaceChildren();if(!buckets.length){date.textContent='';prev.disabled=next.disabled=true;if(orbitOverview)showOverview();else updateHistory([]);return}step=2*Math.PI/buckets.length;const now=Date.now();cache=buckets.map(b=>orbitBucketRows(state.records,b,orbitPrefs.tag,orbitPrefs.types,now,state.focus,normalizeOrbitStatuses(state.orbitStatuses),privateOrbitalIndex(state)));svg.setAttribute('aria-label','Catraca orbital de '+buckets.length+' encaixes');arm.setAttribute('aria-valuemax',buckets.length-1);for(let i=0;i<buckets.length;i++){const a=i*step,c=document.createElementNS(ns,'circle'),n=cache[i].length;c.setAttribute('cx',170+108*Math.sin(a));c.setAttribute('cy',145-108*Math.cos(a));c.setAttribute('r',n?Math.min(5,2.5+Math.log2(n+1)):1.6);c.classList.toggle('has-activity',n>0);c.classList.toggle('orbit-future',buckets[i].from>day());c.classList.toggle('orbit-today',buckets[i].from<=day()&&buckets[i].to>=day());const title=document.createElementNS(ns,'title');title.textContent=regionalDate(buckets[i].from)+' — '+regionalDate(buckets[i].to)+': '+n+' registros';c.append(title);marks.append(c)}const todayIndex=buckets.findIndex(b=>b.from<=day()&&b.to>=day());const retained=selected?buckets.findIndex(b=>b.from<=selected&&b.to>=selected):-1;rotation=orbitClamp(!reset&&retained>=0?retained:todayIndex>=0?todayIndex:buckets[buckets.length-1].to<day()?buckets.length-1:0,buckets.length);shown=-1;completed=false;arm.style.transition="none";select(rotation,false,true,true);arm.getBoundingClientRect();arm.style.transition=""}
 function select(i,audio=true,absolute=false,keepOverview=false){if(!buckets.length)return;const wasOverview=orbitOverview;if(!keepOverview)orbitOverview=false;const old=orbitPosition;orbitPosition=orbitWrap(i,buckets.length);const previousRotation=rotation;rotation=absolute?i:rotation+(i-old);if(rotation!==previousRotation&&orbitPosition===0&&rotation>previousRotation)completed=true;else if(orbitPosition!==0)completed=false;const a=orbitPosition*step,x=170+108*Math.sin(a),y=145-108*Math.cos(a),b=buckets[orbitPosition],fmt=k=>regionalDate(k),text=fmt(b.from)+(b.from===b.to?'':' – '+fmt(b.to));arm.style.transform=`rotate(${rotation*360/buckets.length}deg)`;arm.setAttribute('aria-valuenow',orbitPosition);arm.setAttribute('aria-valuetext',text);identity.setAttribute('transform',`translate(${170+155*Math.sin(a)-58} ${145-155*Math.cos(a)-19})`);updateName();trail.setAttribute('d',completed?'M170 37 A108 108 0 0 1 170 253 A108 108 0 0 1 170 37':orbitPosition?`M170 37 A108 108 0 ${a>Math.PI?1:0} 1 ${x} ${y}`:'');date.textContent=text;orbitSelectedDate=b.from<=day()&&b.to>=day()?day():b.from;historyTitle.textContent=b.from>day()?'Planejamento':b.to<day()?'Histórico':b.from===b.to?'Hoje':'Registros do intervalo';if(orbitOverview){showOverview();}else{allActionsButton.setAttribute('aria-pressed','false');if(shown!==orbitPosition||wasOverview){refreshSelectedInterval(true);shown=orbitPosition}}prev.disabled=next.disabled=buckets.length===1;Array.from(marks.children).forEach((c,j)=>c.classList.toggle('selected',j===orbitPosition));if(audio&&old!==orbitPosition)orbitClick(Math.sign(rotation-previousRotation))}
 function refreshSelectedInterval(force=false,now=Date.now()){
  const bucket=buckets[orbitPosition];if(!bucket)return;
  const next=orbitBucketRows(state.records,bucket,orbitPrefs.tag,orbitPrefs.types,now,state.focus,normalizeOrbitStatuses(state.orbitStatuses),privateOrbitalIndex(state));
  const signature=orbitRowsSignature(next,state.records,now);
  cache[orbitPosition]=next;
  const mark=marks.children[orbitPosition],n=next.length;
  if(mark){mark.setAttribute('r',n?Math.min(5,2.5+Math.log2(n+1)):1.6);mark.classList.toggle('has-activity',n>0);const title=mark.querySelector('title');if(title)title.textContent=regionalDate(bucket.from)+' — '+regionalDate(bucket.to)+': '+n+' registros';}
  if(force||signature!==intervalSignature){intervalSignature=signature;updateHistory(next);}
 }
 function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 let drag=null,wheel=0;
 svg.addEventListener('pointerdown',e=>{if(!buckets.length||e.button!==0)return;const p=point(e),r=Math.hypot(p.x-170,p.y-145);if(Math.abs(r-108)>23)return;const a=orbitAngle(p.x-170,p.y-145);if(!arm.contains(e.target))select(Math.round(orbitNearest(Math.round(a/step),rotation,buckets.length)),true,true);drag={id:e.pointerId,last:a,offset:0};svg.setPointerCapture(e.pointerId);arm.focus();e.preventDefault()});
 svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||buckets.length<2)return;const p=point(e);if(Math.hypot(p.x-170,p.y-145)<20)return;const a=orbitAngle(p.x-170,p.y-145);drag.offset+=orbitDelta(drag.last,a);drag.last=a;while(Math.abs(drag.offset)>=step*.65){const dir=Math.sign(drag.offset),old=orbitPosition;select(old+dir);if(old===orbitPosition){drag.offset=0;break}drag.offset-=dir*step}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null});
 svg.addEventListener('wheel',e=>{e.preventDefault();wheel+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?100:1);if(Math.abs(wheel)>=40){select(orbitPosition+Math.sign(wheel));wheel=0}},{passive:false});
 arm.addEventListener('keydown',e=>{const keys={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};if(e.key in keys){e.preventDefault();select(orbitPosition+keys[e.key])}else if(e.key==='Home'||e.key==='End'){e.preventDefault();select(Math.round(orbitNearest(e.key==='Home'?0:buckets.length-1,rotation,buckets.length)),true,true)}});
 rebuild(false);setupOrbitWindow(panel,heading,layout);if(gravityState&&gravityAPI)enterGravity(gravityState);
 let lastStatusCheck=0;orbitStatusRefresh=(force=false)=>{
  if(!layout.isConnected)return;const now=Date.now();if(!force&&now-lastStatusCheck<1000)return;lastStatusCheck=now;
  if(orbitProjectionKey(state)!==projectionKey||day(now)!==projectionDay){rebuild(false);return;}
  const statuses=normalizeOrbitStatuses(state.orbitStatuses);
  if(orbitOverview){const next=orbitOverviewRows(state.records,orbitPrefs.tag,orbitPrefs.types,now,state.focus,statuses,privateOrbitalIndex(state));if(orbitRowsSignature(next,state.records,now)!==overviewSignature)showOverview();return}
  if(!buckets.length)return;
  // Clock-driven membership changes also matter with every status enabled.
  if(statuses.length!==7){const next=buckets.map(b=>orbitBucketRows(state.records,b,orbitPrefs.tag,orbitPrefs.types,now,state.focus,statuses,privateOrbitalIndex(state)));const signature=rows=>JSON.stringify(rows.map(list=>list.map(r=>[r.id,r.date,r.detail,r.planned,r.privateStatus])));if(signature(next)!==signature(cache)){rebuild(false);return}}
  refreshSelectedInterval(false,now);
 };
}
// Módulos operacionais v0.3.0
function commit(r){const old=state.records,oldGame=state.gameProfile,prev=old.find(x=>x.id===r.id);if(r.page==='Lançar'&&old.find(x=>x.id===r.link)?.kind!=='negative'){const seen=new Set(prev?OrbitarTemporal.launchHistory(prev).map(x=>x.id):[]);for(const x of OrbitarTemporal.launchHistory(r))if(!seen.has(x.id))for(const [i,[a,b]] of x.intervals.entries())creditGameAction(r.page,a,b,r.id+':launch:'+x.id+':'+i);}if(r.page==='Fazer'){for(const [i,x] of (r.gameIntervals||[]).entries())if(i>=(prev?.gameIntervals?.length||0))creditGameAction(r.page,x[0],x[1],r.id+':'+i);}if(r.page==='Habituar'&&r.kind!=='negative'&&r.gameHabit&&r.gameHabit!==prev?.gameHabit){const x=r.gameHabit;creditGameAction(r.page,x.start,x.end,r.id+':'+x.day);}if(r.page==='Agendar'&&r.gameEvent&&r.gameEvent!==prev?.gameEvent){const x=r.gameEvent;creditGameAction(r.page,x.start,x.end,r.id+':'+x.start);}if(r.page==='Agendar'){const seen=new Set(OrbitarTemporal.eventHistory(prev||{}).map(x=>x.occurrence));for(const x of OrbitarTemporal.eventHistory(r))if(!seen.has(x.occurrence))for(const [i,[a,b]] of x.intervals.entries())creditGameAction(r.page,a,b,r.id+':event:'+x.occurrence+':'+i);}if(r.page==='Habituar'&&r.kind!=='negative'){const seen=new Set((prev?.habitSessions||[]).map(x=>x.id));for(const x of r.habitSessions||[])if(!seen.has(x.id))creditGameAction(r.page,x.start,x.end,r.id+':session:'+x.id);}if(typeof rewardCompletedActions==='function')rewardCompletedActions(prev,r,old);state.records=prev?old.map(x=>x.id===r.id?r:x):[...old,r];if(!save()){state.records=old;state.gameProfile=oldGame;showRecordSaveFailure();return false}refreshCommittedViews({record:r,confirmation:recordActionConfirmation(prev,r)});return true}
// Describe the actual committed transition, not the button that was clicked.
function recordActionConfirmation(before,after){
 const named=label=>label+' · '+String(after.name||after.page).slice(0,100);
 const added=k=>(after[k]?.length||0)>(before?.[k]?.length||0);
 const timer=t=>t?.status||'idle';
 const timerLabel=(a,b)=>timer(a)!==timer(b)?timer(b)==='running'?(timer(a)==='paused'?'Cronômetro retomado':'Cronômetro iniciado'):timer(b)==='paused'?'Cronômetro pausado':timer(b)==='idle'?'Cronômetro zerado':'':'';
 if(after.page==='Fazer'&&before){
  if(after.completedAt&&!before.completedAt)return named('Tarefa concluída');
  if(before.completedAt&&!after.completedAt)return named('Tarefa reaberta');
  if(after.started&&!before.started)return named(before.taskPaused?'Cronômetro retomado':'Cronômetro iniciado');
  if(after.taskPaused&&!before.taskPaused)return named('Cronômetro pausado');
  if(added('gameIntervals'))return named('Tempo registrado');
  if(before.started&&!after.started)return named('Sessão descartada');
 }
 if(after.page==='Habituar'&&before){
  if(added('habitCompletions'))return named('Sessão do hábito concluída');
  if(added('habitSessions')||added('habitMarkings')||Object.keys(after.logs||{}).some(k=>after.logs[k]!==before.logs?.[k]))return named('Hábito registrado');
  const change=timerLabel(before.habitTimer,after.habitTimer)||Object.keys({...before.habitSlotTimers,...after.habitSlotTimers}).map(k=>timerLabel(before.habitSlotTimers?.[k],after.habitSlotTimers?.[k])).find(Boolean);
  if(change)return named(change);
 }
 if(after.page==='Agendar'&&before){
  if(added('eventSessions')||after.gameEvent&&after.gameEvent!==before.gameEvent)return named('Compromisso registrado');
  const change=timerLabel(before.eventTimer,after.eventTimer);if(change)return named(change);
 }
 if(after.page==='Lançar'&&(!before||added('launchSessions')))return named('Lançamento registrado');
 if(after.page==='Capturar'&&after.ideaStatus==='done'&&before?.ideaStatus!=='done')return named('Ideia concluída');
 if(after.page==='Capturar'&&before&&!!before.archived!==!!after.archived)return named(after.archived?'Ideia arquivada':'Ideia restaurada');
 if(after.page==='Avaliar'&&!before)return named('Avaliação registrada');
 return 'Registro salvo.';
}
// Refresh is a presentation step, never a second persistence transaction.
// A background completion must not destroy a form that someone is editing.
var pendingRecordRefresh=false,recordRefreshFailures=0,recordViewChoices=new Map(),pendingExternalRecords=null;
function recordRefreshBlocked(){
 if(typeof document==='undefined')return false;
 if(document.querySelector?.('dialog[open]'))return true;
 const w=document.getElementById?.('workspace'),active=document.activeElement;
 return !!(w?.contains?.(active)&&active?.matches?.('input:not([type=button]):not([type=submit]),select,textarea,[contenteditable="true"]'));
}
function savedViewNotice(message){
 if(typeof $==='function'){const status=$('status');if(status)status.textContent=message;}
}
// A non-modal acknowledgement is shown only on a confirmed transaction.
var actionFeedbackTimer;
function actionFeedback(message,kind='success'){
 try{
  if(typeof $==='function'){const status=$('status');if(status)status.textContent=message;}
  const node=typeof document!=='undefined'?document.getElementById?.('action-feedback'):null;
  if(!node)return;
  clearTimeout(actionFeedbackTimer);
  const isolated=!!document.body?.classList?.contains('isolated');
  node.setAttribute('aria-hidden',String(!isolated));node.setAttribute('role','status');
  node.dataset.kind=kind;node.textContent=message;node.hidden=false;
  actionFeedbackTimer=setTimeout(()=>{node.hidden=true;node.textContent='';},kind==='error'?7000:4200);
 }catch{/* Feedback must never turn a successful persistence into a failure. */}
}
function showRecordSaveFailure(){
 if(typeof document==='undefined'||typeof $!=='function')return;
 const d=$('dialog');if(!d?.open||!d.querySelector)return;
 const status=$('status')?.textContent||'Não foi possível salvar.';
 let error=d.querySelector('.record-save-error,.actual-error');
 if(!error){error=el('p','',d.querySelector('form')||d);error.className='record-save-error actual-error';error.setAttribute('role','alert');}
 error.textContent=status+' A ficha continua aberta; nenhuma alteração foi confirmada.';
}
function refreshCommittedViews({background=false,record=null,confirmation=''}={}){
 let message='';
 if(record){
  recordRefreshFailures=0;
  // Keep the saved record visible even if the previous label filter excludes it.
  if(typeof activeTag!=='undefined'&&activeTag&&current===record.page&&!(record.tagIds||[]).includes(activeTag)){
   activeTag='';message='Registro salvo. Filtro de etiquetas removido para exibir a ficha.';
  }
  if(record.page==='Capturar'&&record.archived&&current==='Capturar')message='Ideia arquivada e salva. Consulte Arquivo para localizá-la.';
  if(record.page==='Fazer'&&record.completedAt&&typeof validateActionPrefs==='function'&&!validateActionPrefs(state.actionPrefs).showDone)
   message='Tarefa concluída e salva. A exibição de tarefas concluídas está desativada nas configurações.';
 }
 if(background&&recordRefreshBlocked()){pendingRecordRefresh=true;return;}
 pendingRecordRefresh=false;
 try{
  renderTags();
  document.getElementById?.('memorizadora-window')?.refreshHabitLink?.();
  document.getElementById?.('periodizadora-window')?.refreshPeriod?.();
  const workspace=typeof document!=='undefined'?document.getElementById?.('workspace'):null;
  const panel=workspace?.querySelector?.('.data-panel');
  const live=workspace?.querySelector?.('.game-shop,.gallery-panel');
  if(typeof panel?.refreshRecords==='function')panel.refreshRecords();
  else if(typeof live?.refreshRecords==='function')live.refreshRecords();
  else{
   const drafts=background?new Map(Array.from(workspace?.querySelectorAll?.('[data-record-draft]')||[],n=>[n.dataset.recordDraft,n.value])):null;
   render(current);
   if(drafts)for(const n of workspace?.querySelectorAll?.('[data-record-draft]')||[])if(drafts.has(n.dataset.recordDraft))n.value=drafts.get(n.dataset.recordDraft);
  }
  recordRefreshFailures=0;
  if(message)actionFeedback(message);
  else if(record)actionFeedback(confirmation||'Registro salvo.');
 }catch(err){
  // The durable write already succeeded; never tell the user to save it again.
  pendingRecordRefresh=++recordRefreshFailures<3;const warning=pendingRecordRefresh?'Registro salvo. Atualização da ficha pendente.':'Registro salvo, mas a ficha não pôde ser redesenhada. Abra outra página e retorne.';if(record)actionFeedback(warning,'info');else savedViewNotice(warning);
 }
}
function flushRecordRefresh(){
 if(pendingRecordRefresh&&!recordRefreshBlocked())refreshCommittedViews({background:true});
}
function trackRecordView(input,key,locked=false){
 const value=recordViewChoices.get(key);
 if(!locked&&typeof value==='string'&&value){const previous=input.value;input.value=value;if(!input.value||(input.max&&input.value>input.max)||(input.min&&input.value<input.min))input.value=previous;}
 const changed=()=>{if(input.value)recordViewChoices.set(key,input.value);};input.addEventListener?.('input',changed);input.addEventListener?.('change',changed);
 return input;
}
// Same-origin windows may receive record-only changes without a reload.
// Never merge divergent drafts, overwrite local preferences or take over a running focus timer.
function syncExternalRecords(raw){
 if(typeof openBusy!=='undefined'&&openBusy)return false;
 if(typeof raw!=='string'||typeof storageBaseline!=='string'||storageInvalid||state.focus)return false;
 if(recordRefreshBlocked()){pendingExternalRecords=raw;return false;}
 try{
  if(localStorage.getItem('orbitar.v1')!==raw)return false;
  const previous=JSON.parse(storageBaseline),incoming=JSON.parse(raw),keys=['records','analytics','gameProfile'];
  if(!previous||!incoming||incoming.focus)return false;
  const other=x=>Object.fromEntries(Object.keys(x).filter(k=>!keys.includes(k)).sort().map(k=>[k,x[k]]));
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(!equal(other(previous),other(incoming)))return false;
  const before=validateBackup(previous),next=validateBackup(incoming);
  const live={records:state.records,analytics:validateAnalytics(state.analytics),gameProfile:validateGameProfile(state.gameProfile)};
  if(!keys.every(k=>equal(live[k],before[k])))return false;
  for(const k of keys)state[k]=next[k];
  storageBaseline=raw;pendingExternalRecords=null;
  if(typeof notifyOrbitalSaved==='function')notifyOrbitalSaved();
  if(typeof refreshActiveActionsGuard==='function')refreshActiveActionsGuard();
  refreshCommittedViews({background:true});savedViewNotice('Registros sincronizados com outra janela.');
  return true;
 }catch{return false;}
}
function flushExternalRecords(){
 if(pendingExternalRecords===null||recordRefreshBlocked())return;
 const raw=pendingExternalRecords;pendingExternalRecords=null;
 syncExternalRecords(raw);
}
// Preserve historical records while detaching deleted activities.
function detachActivity(records,id){return records.filter(r=>r.id!==id).map(r=>({...r,...(r.link===id?{link:''}:{}),...(r.stack===id?{stack:''}:{})}));}
function removeRecord(r){if(!confirmRecordDelete('Excluir permanentemente este registro? Os históricos vinculados serão preservados sem vínculo.'))return;const old=state.records,oldFocus=state.focus,oldPeriod=state.periodizadora;if(r.periodOrigin&&oldPeriod)state.periodizadora=OrbitarPeriodizadora.exclude(oldPeriod,r);state.records=detachActivity(old,r.id);if(oldFocus?.link===r.id)state.focus={...oldFocus,link:''};if(!save()){state.records=old;state.focus=oldFocus;state.periodizadora=oldPeriod;return}refreshCommittedViews();$('periodizadora-window')?.refreshPeriod?.();actionFeedback('Registro excluído · '+String(r.name||r.page).slice(0,100))}
function field(host,label,type,value){const l=el('label',label,host),i=el('input',undefined,l);l.classList.add('orbitar-field');i.type=type;i.value=value??'';if(typeof regionalNativeInput==='function')regionalNativeInput(i);return i}
function choice(host,label,options,value){const l=el('label',label,host),s=el('select',undefined,l);l.classList.add('orbitar-field');for(const [id,name] of options)el('option',name,s).value=id;s.value=value??options[0][0];return s}
function day(t=Date.now()){const d=new Date(t);return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
// Intervalos reais: o usuário informa os horários; o motor calcula a duração.
function actualRange(host,{optional=false,endValue=localDateTime(Date.now()),startValue='',readOnly=false}={}){
 const group=el('div',undefined,host);group.className='actual-range';
 const start=field(group,optional?'Início (opcional)':'Início','datetime-local',startValue),end=field(group,'Término','datetime-local',endValue);
 start.required=!optional;end.required=true;start.readOnly=end.readOnly=readOnly;start.step=end.step=1;
 const total=el('p','',group);total.className='actual-duration';total.setAttribute('aria-live','polite');
 function read(now=Date.now()){return OrbitarTemporal.actualInterval(start.value,end.value,now,optional);}
 function refresh(){const max=localDateTimeExact(Date.now());start.max=end.max=max;try{const [a,b]=read();total.textContent=a===null?'Sem duração registrada':'Duração: '+duration(b-a);}catch{total.textContent='Informe início e término válidos.';}}
 start.oninput=end.oninput=refresh;refresh();return {start,end,read,group,total};
}
function actualDialog(title,onSave,{endValue=localDateTime(Date.now()),context=''}={}){
 const d=$('dialog');d.replaceChildren();el('h2',title,d);const f=el('form',undefined,d);f.className='actual-editor';
 if(context)el('p',context,f).className='muted';
 const range=actualRange(f,{endValue}),error=el('p','',f);error.setAttribute('role','alert');error.className='actual-error';
 const actions=el('div',undefined,f);actions.className='editor-buttons';el('button','Registrar',actions).type='submit';btn('Cancelar',actions,()=>d.close());
 f.onsubmit=e=>{e.preventDefault();try{const [a,b]=range.read();if(onSave(a,b)!==false)d.close();}catch(err){error.textContent=err.message;}};
 d.showModal();
}
function duration(ms){const n=Math.max(0,Math.floor(ms/1000));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')}
function editor(page,r={},source=null){const d=$('dialog');d.replaceChildren();el('h2',r.id?'Editar '+page:'Novo registro — '+page,d);const f=el('form',undefined,d),name=field(f,'Nome','text',r.name);name.required=true;let extra=()=>({});if(page==='Fazer'){const date=field(f,'Data','date',r.date??day()),priority=choice(f,'Prioridade',[['normal','Normal'],['urgent','Urgente'],['highlight','Destaque do dia']],r.priority??validateActionPrefs(state.actionPrefs).priority);const l=el('label','Subtarefas (uma por linha)',f),sub=el('textarea',undefined,l);sub.value=(r.sub||[]).map(x=>x.name).join('\n');f.classList.add('task-editor');extra=()=>({date:date.value,priority:priority.value,sub:sub.value.split('\n').map(x=>x.trim()).filter(Boolean).map(name=>({name,done:r.sub?.find(x=>x.name===name)?.done||false}))})}else if(page==='Habituar'){const kind=choice(f,'Tipo',[['positive','Positivar'],['negative','Negativar'],['numeric','Mirar']],r.kind),goal=field(f,'Meta numérica','number',r.goal||1);goal.min=1;f.classList.add('habit-editor');const freq=el('fieldset',undefined,f);freq.className='habit-days';el('legend','Dias da semana',freq);['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].forEach((n,i)=>{const l=el('label',n,freq),c=el('input',undefined,l);c.type='checkbox';c.value=i;c.checked=(r.days||validateActionPrefs(state.actionPrefs).days).includes(i)});const stack=choice(f,'Empilhar após',[['','Nenhum'],...state.records.filter(x=>x.page==='Habituar'&&x.id!==r.id).map(x=>[x.id,x.name])],r.stack);const durationMode=choice(f,'Duração',[['yes','Com duração'],['no','Sem duração']],r.habitUntimed?'no':'yes');const tabs=el('div',undefined,f);tabs.className='habit-tabs';f.prepend(tabs);const general=[name.parentElement,kind.parentElement,goal.parentElement,freq,stack.parentElement];const timing=[durationMode.parentElement];const schedule=el('section',undefined,f),scheduleMode=choice(schedule,'Horários',[['free','Livre'],['scheduled','Programado']],r.habitScheduleMode||'free');const slots=(r.habitSlots||[]).map(x=>({...x}));const period=choice(schedule,'Período',[['Madrugada','Madrugada'],['Manhã','Manhã'],['Tarde','Tarde'],['Noite','Noite'],['Dia','Dia']],r.habitScheduleMode==='scheduled'?'Manhã':r.habitPeriod||'Manhã');goal.parentElement.classList.add('habit-day-goal');const periodHelp=el('small','Dia inteiro: registre quantas realizações quiser, a qualquer hora.',schedule);periodHelp.className='habit-day-help';const isDay=()=>scheduleMode.value==='free'&&period.value==='Dia';schedule.className='habit-schedule';const slotList=el('div',undefined,schedule);slotList.className='habit-slot-list';let slotPage=0;const addSlot=()=>slots.push({id:crypto.randomUUID(),period:period.value,time:({Madrugada:'03:00',Manhã:'08:00',Tarde:'14:00',Noite:'20:00'})[period.value]});if(scheduleMode.value==='scheduled'&&!slots.length)addSlot();function drawSlots(){slotList.replaceChildren();const subset=slots.filter(x=>x.period===period.value);slotPage=Math.min(slotPage,Math.max(0,Math.ceil(subset.length/2)-1));for(const slot of subset.slice(slotPage*2,slotPage*2+2)){const row=el('div',undefined,slotList);const time=field(row,'Horário','time',slot.time);time.required=scheduleMode.value==='scheduled';time.oninput=()=>{slot.time=time.value};btn('Excluir',row,()=>{slots.splice(slots.indexOf(slot),1);drawSlots()})}if(!subset.length)el('p','Nenhum horário neste período.',slotList);const nav=el('div',undefined,slotList);nav.className='habit-slot-nav';btn('Anterior',nav,()=>{slotPage--;drawSlots()}).disabled=slotPage===0;el('span',`${slotPage+1} / ${Math.max(1,Math.ceil(subset.length/2))}`,nav);btn('Próximo',nav,()=>{slotPage++;drawSlots()}).disabled=(slotPage+1)*2>=subset.length;const scheduled=scheduleMode.value==='scheduled';goal.readOnly=scheduled;goal.disabled=isDay();goal.parentElement.hidden=isDay();if(scheduled)goal.value=Math.max(1,slots.length);slotList.hidden=!scheduled;addButton.hidden=!scheduled;periodHelp.hidden=!isDay();for(const option of period.options)if(option.value==='Dia')option.disabled=scheduled}period.onchange=()=>{slotPage=0;drawSlots()};scheduleMode.onchange=()=>{if(scheduleMode.value==='scheduled'){if(period.value==='Dia')period.value='Manhã';if(!slots.length)addSlot()}slotPage=0;drawSlots()};const addButton=btn('Adicionar',schedule,()=>{if(scheduleMode.value==='scheduled'){addSlot();slotPage=999;drawSlots()}});drawSlots();const panels=[general,[schedule],timing];let active=0;function showTab(i){active=i;panels.forEach((nodes,j)=>nodes.forEach(node=>node.classList.toggle('habit-tab-hidden',i!==j)));tabs.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}btn('Geral',tabs,()=>showTab(0));btn('Horários',tabs,()=>showTab(1));btn('Duração',tabs,()=>showTab(2));showTab(0);f.addEventListener('invalid',e=>{if(general.some(n=>n.contains(e.target)))showTab(0);else if(schedule.contains(e.target))showTab(1);else if(timing.some(n=>n.contains(e.target)))showTab(2)},true);extra=()=>({habitScheduleMode:scheduleMode.value,habitPeriod:scheduleMode.value==='free'?period.value:undefined,habitSlots:slots,habitUntimed:durationMode.value==='no',kind:kind.value,goal:isDay()?Math.max(1,Number(goal.value)||1):Number(goal.value),days:[...freq.querySelectorAll('input:checked')].map(x=>Number(x.value)),stack:stack.value})}const tags=tagPicker(f,r.tagIds||[]);const buttons=el('div',undefined,f);buttons.className='editor-buttons';el('button','Salvar',buttons).type='submit';btn('Cancelar',buttons,()=>d.close());f.onsubmit=e=>{e.preventDefault();if(!name.value.trim())return;const x={...r,id:r.id||crypto.randomUUID(),page,name:name.value.trim(),tagIds:tags(),...extra()};if(page==='Habituar'&&r.id&&(r.habitScheduleMode||'free')!==x.habitScheduleMode&&[r.habitTimer,...Object.values(r.habitSlotTimers||{})].some(t=>t&&(t.status==='running'||t.status==='paused'||t.intervals?.length))){alert('Conclua ou zere as sessões em andamento antes de alterar os horários.');return}if(page==='Habituar'&&x.habitScheduleMode==='scheduled'&&(!x.habitSlots.length||x.habitSlots.some(t=>!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t.time)))){alert('Cadastre horários válidos.');return}if(page==='Habituar'&&x.stack){const seen=new Set([x.id]);let id=x.stack;while(id){if(seen.has(id)){alert('O encadeamento não pode formar um ciclo.');return}seen.add(id);id=state.records.find(y=>y.id===id)?.stack}}if(page==='Habituar'&&!x.days.length){alert('Selecione ao menos um dia.');return}if(commit(source?{...x,id:source.id}:x)){d.close();if(source)render(page)}};d.showModal()}
function streak(r){let count=0;const d=new Date();for(let i=0;i<3660;i++){const k=day(d);if((r.days||[]).includes(d.getDay())){if(OrbitarTemporal.habitDayReached(r,OrbitarTemporal.habitProgress(state.records,r,k).total))count++;else if(!r.frozen?.includes(k)&&i!==0)break}d.setDate(d.getDate()-1)}return count}
function quickTags(r){const d=$('dialog');d.replaceChildren();el('h2','Etiquetar',d);const get=tagPicker(d,r.tagIds);btn('Salvar',d,()=>{if(commit({...state.records.find(x=>x.id===r.id),tagIds:get(),...(r.periodOrigin?{periodOverride:true}:{})}))d.close()});btn('Cancelar',d,()=>d.close());d.showModal()}
function renderScheduledHabit(a,r,k){
 const slots=(r.habitSlots||[]).slice().sort((x,y)=>x.time.localeCompare(y.time)),T=OrbitarTemporal;
 if(!(r.days||[]).includes(new Date(k+'T12:00:00').getDay())){el('p','Sem sessões programadas neste dia.',a);return;}
 const pageKey='habit-slots:'+r.id+':'+k;const selectedSlot=typeof orbitalControlSlot!=='undefined'&&orbitalControlId===r.id&&orbitalControlDate===k?slots.findIndex(x=>x.id===orbitalControlSlot):-1;let page=Math.min(Number(recordViewChoices.get(pageKey)??(selectedSlot>=0?Math.floor(selectedSlot/2):0)),Math.max(0,Math.ceil(slots.length/2)-1));const host=el('div',undefined,a);
 function draw(){recordViewChoices.set(pageKey,page);host.replaceChildren();for(const slot of slots.slice(page*2,page*2+2)){
 const row=el('section',undefined,host),key=k+':'+slot.id,completed=T.habitProgress(state.records,r,k).slots.includes(slot.id);
 row.className='habit-slot';el('h4',regionalClock(slot.time)+' · '+slot.period+(completed?' · Concluído':' · Pendente'),row);if(completed)continue;
 const timer=r.habitSlotTimers?.[key]||T.timer('Habituar',r.id), hasTimer=timer.status==='running'||timer.status==='paused'||timer.intervals.length>0;
 const freshRecord=()=>{const v=state.records.find(x=>x.id===r.id);if(!v||T.habitProgress(state.records,v,k).slots.includes(slot.id))throw Error('Sessão indisponível ou já concluída.');return v};
 const finish=(intervals,method)=>{const fresh=freshRecord(),end=Date.now();if(!r.habitUntimed&&!intervals.length)throw Error('Registre o intervalo realizado.');T.checkHabitIntervals(fresh,intervals,end);const completions=[...(fresh.habitCompletions||[]),{key,day:k,slotId:slot.id,time:slot.time,completedAt:end}];const timers={...fresh.habitSlotTimers};delete timers[key];return commit({...fresh,habitSlotTimers:timers,habitCompletions:completions,habitSessions:[...(fresh.habitSessions||[]),...intervals.map(([start,end],i)=>({id:key+':'+i,day:k,start,end,method}))],logs:{...fresh.logs,[k]:slots.filter(s=>completions.some(c=>c.key===k+':'+s.id)).length}})};
 const run=fn=>{try{fn()}catch(e){alert(e.message)}};
 if(r.habitUntimed&&!hasTimer){btn('Concluir',row,()=>run(()=>finish([],'manual')));continue;}
 if(hasTimer||k===day()){
 const live=el('p','',row);live.className='live-clock';live.dataset.start=timer.started??0;live.dataset.elapsed=timer.intervals.reduce((n,[a,b])=>n+b-a,0);
 if(!r.habitUntimed)btn(timer.status==='running'?'Pausar':timer.status==='paused'?'Retomar':'Iniciar',row,()=>run(()=>{if(timer.status==='running'&&!confirm('Confirma o tempo dedicado ao hábito?'))return;const fresh=freshRecord();commit({...fresh,habitSlotTimers:{...fresh.habitSlotTimers,[key]:T.transition(timer,timer.status==='running'?'pause':'start',Date.now())}})}));
 if(hasTimer){btn('Concluir',row,()=>run(()=>{if(timer.status==='running'&&!confirm('Confirma o tempo cronometrado?'))return;finish(T.transition(timer,'complete',Date.now()).intervals,'clock')}));btn('Zerar',row,()=>run(()=>{if(!confirm('Descartar o cronômetro desta sessão?'))return;const fresh=freshRecord(),timers={...fresh.habitSlotTimers};delete timers[key];commit({...fresh,habitSlotTimers:timers})}));}
 }
 btn('Registrar',row,()=>actualDialog('Registrar hábito',(start,end)=>{if(day(start)!==k)throw Error('O início deve pertencer ao dia da sessão.');const fresh=freshRecord();const t=fresh.habitSlotTimers?.[key];if(t&&(t.status!=='idle'||t.intervals.length))throw Error('Conclua ou zere o cronômetro primeiro.');return finish([[start,end]],'manual')},{endValue:k===day()?localDateTime(Date.now()):'',context:r.name+' · '+regionalDate(k)+' · '+regionalClock(slot.time)})).disabled=hasTimer;
 }const nav=el('div',undefined,host);nav.className='habit-slot-nav';btn('Anterior',nav,()=>{page--;draw()}).disabled=page===0;el('span',`${page+1} / ${Math.max(1,Math.ceil(slots.length/2))}`,nav);btn('Próximo',nav,()=>{page++;draw()}).disabled=(page+1)*2>=slots.length;}
 draw();
}
function renderHabitTime(a,r,n,k){
 const T=OrbitarTemporal,t=r.habitTimer||T.timer('Habituar',r.id),hasTimer=t.status==='running'||t.status==='paused'||t.intervals.length>0;
 const history=r.habitSessions||[],today=history.filter(x=>x.day===k),sum=xs=>xs.reduce((v,x)=>v+x.end-x.start,0);
 const metrics=el('div',undefined,a);metrics.className='habit-metrics';const cell=el('div',undefined,metrics);el('span','Realizado no dia',cell);el('strong',duration(sum(today)),cell);
 const execution=el('div',undefined,a);execution.className='habit-execution';const timer=el('div',undefined,execution);el('span','Cronômetro',timer).className='task-label';
 const clock=el('p','',timer);clock.className='live-clock';clock.dataset.start=t.started??0;clock.dataset.elapsed=t.intervals.reduce((v,x)=>v+x[1]-x[0],0);
 const controls=el('div',undefined,execution);controls.className='actions';
 const change=event=>{try{if(t.status==='running'&&!confirm('Confirma o tempo efetivamente dedicado?'))return;commit({...r,habitTimer:T.transition(t,event,Date.now())});}catch(e){alert(e.message)}};
 if(t.status==='running')btn('Pausar',controls,()=>change('pause'));else btn(t.status==='paused'?'Retomar':'Iniciar',controls,()=>change('start')).disabled=!hasTimer&&k!==day();
 if(hasTimer)btn('Zerar',controls,()=>{if(confirm('Descartar o cronômetro atual?'))commit({...r,habitTimer:null})});
 const finish=(intervals,method)=>{if(!n.checkValidity())return false;const fresh=state.records.find(x=>x.id===r.id);if(!fresh)throw Error('Hábito indisponível.');if(!intervals.length)throw Error('Registre o intervalo realizado.');T.checkHabitIntervals(fresh,intervals,Date.now());const recordedDay=day(intervals[0][0]);if(recordedDay!==k)throw Error('O início deve pertencer ao dia selecionado.');const loose=T.isDayHabit(fresh),value=loose?T.habitDayLog(fresh,k,Number(n.value)):r.kind==='numeric'?Number(n.value):1;const added=intervals.map(([start,end])=>({id:crypto.randomUUID(),day:k,start,end,method}));const ok=commit({...fresh,habitTimer:null,habitSessions:[...(fresh.habitSessions||[]),...added],logs:{...fresh.logs,[k]:value}});if(ok&&(loose?value>0:value>=(r.kind==='numeric'?r.goal:1))){const next=state.records.filter(x=>x.stack===r.id);if(next.length)$('status').textContent='Próximo hábito: '+next.map(x=>x.name).join(', ')}return ok};
 if(hasTimer)btn('Concluir',controls,()=>{try{if(t.status==='running'&&!confirm('Confirma o tempo cronometrado?'))return;finish(T.transition(t,'complete',Date.now()).intervals,'clock')}catch(e){alert(e.message)}});
 const manual=btn('Registrar',controls,()=>{if(!n.checkValidity())return;actualDialog('Registrar hábito',(start,end)=>{const fresh=state.records.find(x=>x.id===r.id);if(!fresh||fresh.habitTimer&&(fresh.habitTimer.status!=='idle'||fresh.habitTimer.intervals.length))throw Error('Conclua ou zere o cronômetro primeiro.');return finish([[start,end]],'manual')},{endValue:k===day()?localDateTime(Date.now()):'',context:r.name+' · '+regionalDate(k)})});manual.disabled=hasTimer;
 const details=el('details',undefined,a);details.className='habit-history';el('summary','Histórico ('+history.length+')',details);const target=typeof privateOccurrenceTarget!=='undefined'&&privateOccurrenceTarget?.recordId===r.id?privateOccurrenceTarget.id:null;const index=target?history.slice().reverse().findIndex(x=>globalThis.OrbitarRessignificarLinks.habitInterval(x)===target):-1;let offset=index>=0?Math.floor(index/5)*5:0;if(index>=0)details.open=true;const list=el('div',undefined,details),nav=el('div',undefined,details);const draw=()=>{list.replaceChildren();for(const x of history.slice().reverse().slice(offset,offset+5)){const line=el('p',regionalStamp(x.start)+' → '+regionalStamp(x.end)+' · '+duration(x.end-x.start),list);if(target&&globalThis.OrbitarRessignificarLinks.habitInterval(x)===target)line.style.fontWeight='bold';}};btn('Anterior',nav,()=>{offset=Math.max(0,offset-5);draw()});btn('Próximo',nav,()=>{if(offset+5<history.length)offset+=5;draw()});draw();
}
function renderTaskTime(a,r){
 const T=globalThis.OrbitarTemporal, history=r.gameIntervals||[], linked=state.records.filter(x=>x.link===r.id&&['Focar','Lançar'].includes(x.page));
 const actual=T.taskTime(r,linked,Date.now());
 const metrics=el('div',undefined,a);metrics.className='task-metrics';
 for(const [label,value] of [['Realizado',duration(actual)],['Foco vinculado',duration(focusTotal(r.id))]]){const cell=el('div',undefined,metrics);el('span',label,cell);el('strong',value,cell);}
 const execution=el('div',undefined,a);execution.className='task-execution';const timer=el('div',undefined,execution);el('span','Cronômetro',timer).className='task-label';
 const clock=el('p','',timer);clock.className='live-clock';clock.dataset.start=r.started||0;clock.dataset.elapsed=0;
 const controls=el('div',undefined,execution);controls.className='actions';
 const change=event=>{try{const now=Date.now();if(r.started&&['pause','complete'].includes(event)&&!confirm('Confirma o tempo efetivamente dedicado desde o início?'))return;commit(T.taskChange(r,event,now));}catch(e){alert(e.message)}};
 if(r.completedAt)btn('Reabrir',controls,()=>change('reopen'));else{
 btn(r.started?'Pausar':history.length?'Retomar':'Iniciar',controls,()=>change(r.started?'pause':'start'));
 if(r.started)btn('Descartar',controls,()=>{if(confirm('Descartar apenas a sessão em andamento?'))change('discard')});
 btn('Concluir',controls,()=>change('complete'));
 btn('Registrar',controls,()=>actualDialog('Registrar tarefa',(start,end)=>{const fresh=state.records.find(x=>x.id===r.id);if(!fresh)throw Error('Tarefa indisponível.');return commit(T.taskInterval(fresh,start,end,Date.now()))},{context:r.name})).disabled=!!r.started;}
 const details=el('details',undefined,a);details.className='task-history';el('summary','Sessões ('+history.length+')',details);const list=el('div',undefined,details);const target=typeof privateOccurrenceTarget!=='undefined'&&privateOccurrenceTarget?.recordId===r.id?privateOccurrenceTarget.id:null;const index=target?history.slice().reverse().findIndex(([start,end])=>globalThis.OrbitarRessignificarLinks.taskInterval(start,end)===target):-1;let offset=index>=0?Math.floor(index/4)*4:0;if(index>=0)details.open=true;const draw=()=>{list.replaceChildren();for(const [start,end] of history.slice().reverse().slice(offset,offset+4)){const line=el('p',regionalStamp(start)+' → '+regionalStamp(end)+' · '+duration(end-start),list);if(target&&globalThis.OrbitarRessignificarLinks.taskInterval(start,end)===target)line.style.fontWeight='bold';}};btn('Anterior',details,()=>{offset=Math.max(0,offset-4);draw()});btn('Próximo',details,()=>{if(offset+4<history.length)offset+=4;draw()});draw();
}
function operational(page,w){if(page==='Focar')focusPanel(w);else btn('+ '+(page==='Fazer'?'Nova tarefa':'Novo hábito'),w,()=>editor(page));const syncBatch=renderCardBatchControls(w,()=>w.children,page==='Focar'?'sessões de foco':'fichas de '+page);for(const r of recordsFor(page)){const a=el('article',undefined,w);markOrbitalControl(a,r);a.classList.add('action-card');a.dataset.action=r.page;renderRecordHeading(a,r);const tags=el('p',(r.tagIds||[]).map(id=>state.tags.find(t=>t.id===id)?.name).filter(Boolean).join(' · '),a);tags.className='muted';if(page==='Fazer'){const meta=el('p',(r.date?regionalDate(r.date):'Algum dia')+' · '+({urgent:'Urgente',highlight:'Destaque',normal:'Normal'}[r.priority]||'Normal'),a);meta.className='task-meta';renderTaskTime(a,r);const manage=el('div',undefined,a);manage.className='task-manage';btn('Priorizar',manage,()=>commit({...r,priority:r.priority==='urgent'?'normal':'urgent'}));btn('Adiar para amanhã',manage,()=>{const d=new Date();d.setDate(d.getDate()+1);commit({...r,date:day(d)})});btn('Algum dia',manage,()=>commit({...r,date:''}));const subs=el('div',undefined,a);subs.className='task-subtasks';if(r.sub?.length)el('h4','Subtarefas',subs);(r.sub||[]).forEach((x,i)=>{const l=el('label',x.name,subs),c=el('input',undefined,l);c.type='checkbox';c.checked=x.done;c.onchange=()=>{if(!commit({...r,sub:r.sub.map((y,j)=>j===i?{...y,done:c.checked}:y)}))c.checked=x.done}})}else if(page==='Habituar'){const k=day();const metrics=el('div',undefined,a);metrics.className='habit-metrics';for(const [label,value] of [[OrbitarTemporal.isDayHabit(r)?'Dias com realização em sequência':'Sequência',streak(r)+' dia(s)'],['Hoje',OrbitarTemporal.habitProgress(state.records,r,k).total+(OrbitarTemporal.isDayHabit(r)?' · sem meta':' / '+OrbitarTemporal.habitGoal(r))]]){const cell=el('div',undefined,metrics);el('span',label,cell);el('strong',value,cell);}if(r.habitScheduleMode==='scheduled'){const date=field(a,'Dia das sessões','date',orbitalControlId===r.id&&orbitalControlDate<=k?orbitalControlDate:k);date.max=k;trackRecordView(date,'habit-scheduled:'+r.id);const sessions=el('div',undefined,a);sessions.className='habit-sessions';const redraw=()=>{sessions.replaceChildren();if(date.value&&date.value<=k)renderScheduledHabit(sessions,r,date.value)};date.onchange=redraw;redraw()}else{const date=field(a,'Dia do registro','date',r.habitTimer?.intervals?.[0]?day(r.habitTimer.intervals[0][0]):r.habitTimer?.started?day(r.habitTimer.started):orbitalControlId===r.id&&orbitalControlDate&&orbitalControlDate<=k?orbitalControlDate:k);date.max=k;trackRecordView(date,'habit-free:'+r.id,!!r.habitTimer);const host=el('div',undefined,a);const draw=()=>{host.replaceChildren();const key=date.value;if(!key||key>k)return;const loose=OrbitarTemporal.isDayHabit(r),n=field(host,loose?(r.kind==='numeric'?'Quantidade a acrescentar':r.kind==='negative'?'Evitações a acrescentar':'Realizações a acrescentar'):(r.kind==='numeric'?'Quantidade no dia':'Realizações no dia'),'number',loose?1:r.kind==='numeric'?(r.logs?.[key]||0):1);n.min=loose&&r.kind!=='numeric'?1:0;n.step=loose&&r.kind!=='numeric'?'1':'any';n.required=true;n.dataset.recordDraft=r.id+':'+key;if(loose)el('small','Dia inteiro · total registrado: '+OrbitarTemporal.habitProgress(state.records,r,key).total,host).className='habit-day-total';if(r.habitUntimed&&!r.habitTimer){btn(loose?'Registrar':'Concluir',host,()=>{if(!n.checkValidity())return;try{const fresh=state.records.find(x=>x.id===r.id);if(!fresh)return;const value=loose?OrbitarTemporal.habitDayLog(fresh,key,Number(n.value)):r.kind==='numeric'?Number(n.value):Math.min(r.goal||1,(r.logs?.[key]||0)+1);commit(OrbitarTemporal.recordHabitMark(fresh,key,value,Date.now(),crypto.randomUUID()))}catch(e){alert(e.message)}});}else renderHabitTime(host,r,n,key);tick()};date.onchange=draw;draw();}btn(r.frozen?.includes(k)?'Descongelar hoje':'Congelar hoje',a,()=>commit({...r,frozen:r.frozen?.includes(k)?r.frozen.filter(x=>x!==k):[...(r.frozen||[]),k]}))}else el('p',duration(r.elapsed||0)+' · '+regionalStamp(r.finished),a);if(page!=='Focar')btn('Editar',a,()=>editor(page,r));btn('Etiquetar',a,()=>quickTags(r));btn('Excluir',a,()=>removeRecord(r))}syncBatch();tick()}
let audio=null,ambientGain=null,soundKind="";let volume=Number.isFinite(state.volume)?Math.max(0,Math.min(100,state.volume)):12;function ambient(kind){if(audio){audio.close().catch(()=>{});audio=null;ambientGain=null}soundKind=kind;if(!kind)return;audio=new AudioContext();const gain=audio.createGain();ambientGain=gain;gain.gain.value=volume/100;gain.connect(audio.destination);if(kind==='binaural'){[200,210].forEach((hz,i)=>{const o=audio.createOscillator(),p=audio.createStereoPanner();o.frequency.value=hz;p.pan.value=i?1:-1;o.connect(p).connect(gain);o.start()})}else{const b=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),v=b.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;const src=audio.createBufferSource();src.buffer=b;src.loop=true;if(kind==='rain'){const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=900;src.connect(filter).connect(gain)}else src.connect(gain);src.start()}}
let focusStudyPreset=null,focusStudyHabitPreset='';
function focusPanel(w){const a=el('section',undefined,w);a.className='panel focus-panel';const setup=el('div',undefined,a);setup.className='focus-setup';el('h3','Configurações',setup).className='focus-section-title';const control=el('div',undefined,a);control.className='focus-control';const f=state.focus;const preset=focusStudyPreset,habitPreset=focusStudyHabitPreset;focusStudyPreset=null;focusStudyHabitPreset='';const link=choice(setup,'Atividade',[['','Foco livre'],...state.records.filter(x=>['Fazer','Habituar','Agendar'].includes(x.page)).map(x=>[x.id,x.name])],f?.link??(state.records.some(x=>x.id===habitPreset&&x.page==='Habituar')?habitPreset:''));const freeName=field(setup,'Nome do foco livre','text',preset||'');freeName.disabled=!!f;freeName.maxLength=120;const work=field(setup,'Foco (minutos)','number',f?.work||validateActionPrefs(state.actionPrefs).work),rest=field(setup,'Pausa (minutos)','number',f?.rest||validateActionPrefs(state.actionPrefs).rest);work.required=rest.required=true;work.min=rest.min=1;work.max=rest.max=240;link.disabled=work.disabled=rest.disabled=!!f;const visual=choice(setup,'Descanso',[['immersivo','Imersivo'],['discreto','Discreto'],['nenhum','Desativado']],validateActionPrefs(state.actionPrefs).restVisual);visual.onchange=()=>{updateActionPrefs({restVisual:visual.value});syncFocusRest(state.focus,Date.now())};const bell=choice(setup,'Avisos',[['on','Sonoros'],['off','Silenciosos']],validateActionPrefs(state.actionPrefs).restSound?'on':'off');bell.onchange=()=>{updateActionPrefs({restSound:bell.value==='on'});if(bell.value==='on')prepareRestAudio()};const notice=btn(validateActionPrefs(state.actionPrefs).restNotify?'Desativar':'Notificar',setup,async()=>{notice.disabled=true;try{if(validateActionPrefs(state.actionPrefs).restNotify){updateActionPrefs({restNotify:false});return}if(!window.Notification||!navigator.serviceWorker){$('status').textContent='Notificações indisponíveis.';return}const permission=await Notification.requestPermission();if(permission==='granted')updateActionPrefs({restNotify:true});else $('status').textContent='Notificações não autorizadas.';}catch(e){$('status').textContent='Não foi possível ativar notificações.';}finally{notice.disabled=false;notice.textContent=validateActionPrefs(state.actionPrefs).restNotify?'Desativar':'Notificar'}});notice.title='Notificações de descanso';notice.setAttribute('aria-label','Alternar notificações de descanso');const execution=el('div',undefined,control);execution.className='focus-execution';el('h3','Concentração',execution).className='focus-section-title';const status=el('div','',execution);status.id='focus-state';status.className='focus-state';const clock=el('div','',execution);clock.id='focus-clock';clock.setAttribute('role','timer');clock.className='clock';const buttons=el('div',undefined,execution);buttons.className='focus-buttons';btn(f?'Encerrar':'Iniciar',buttons,()=>{if(f){finishFocus(f,false);return}if(!work.checkValidity()||!rest.checkValidity())return;prepareRestAudio();const now=Date.now();state.focus={link:link.value,name:state.records.find(x=>x.id===link.value)?.name||freeName.value.trim()||'Foco livre',work:Number(work.value),rest:Number(rest.value),phase:'focus',end:now+Number(work.value)*60000,segmentStart:now,intervals:[]};if(!save()){state.focus=null;return}render(current);actionFeedback('Foco iniciado · '+state.focus.name)});if(f){btn(f.paused?'Retomar':'Pausar',buttons,()=>{const now=Date.now();if(!f.paused&&now>=f.end){tick();return}state.focus=OrbitarTemporal.focusPause(f,now);if(!save()){state.focus=f;render(current);return}render(current);actionFeedback(f.paused?'Cronômetro retomado':'Cronômetro pausado')});btn('Cancelar',buttons,()=>{if(!confirm('Descartar o ciclo atual?'))return;state.focus=null;if(!save()){state.focus=f;render(current);return}render(current);actionFeedback('Ciclo de foco cancelado')});}const isolate=btn(document.body.classList.contains('isolated')?'Voltar à interface':'Isolar',buttons,()=>{const on=document.body.classList.toggle('isolated');isolate.textContent=on?'Voltar à interface':'Isolar';isolate.setAttribute('aria-pressed',String(on))});isolate.className='isolate-toggle';isolate.setAttribute('aria-pressed',String(document.body.classList.contains('isolated')));el('p',f?.name||'Foco livre',execution).className='focus-activity';const ambiance=el('div',undefined,control);ambiance.className='focus-ambiance';el('h3','Ambiente',ambiance).className='focus-section-title';const sound=choice(ambiance,'Ambientar',[['','Silêncio'],['white','Ruído branco'],['rain','Chuva sintetizada'],['binaural','Batidas binaurais']],soundKind);sound.onchange=()=>{try{ambient(sound.value)}catch(e){ambient('');sound.value='';$('status').textContent='Áudio indisponível neste navegador.'}};const level=field(ambiance,'Volume do ambiente (%)','range',volume);level.min=0;level.max=100;level.oninput=()=>{volume=Number(level.value);state.volume=volume;if(ambientGain&&audio)ambientGain.gain.setTargetAtTime(volume/100,audio.currentTime,.03);save()};}
function focusTotal(id){return state.records.filter(x=>x.page==='Focar'&&x.link===id).reduce((a,x)=>a+(x.elapsed||0),0)}
// Recupera somente a primeira fase vencida; não contabiliza ciclos ausentes.
function recoverFocus(f,now){
 if(!f||f.paused||now<f.end)return null;
 const completed=f.phase==='focus';
 const next={...f,phase:completed?'rest':'focus'};
 next.end=now+(completed?f.rest:f.work)*60000;
 next.segmentStart=now;next.intervals=[];next.paused=false;delete next.remaining;
 return {next,completed};
}
function finishFocus(f,advance,now=Date.now()){const old=state.records,oldGame=state.gameProfile;const recovery=advance?recoverFocus(f,now):null;const intervals=f.phase==='focus'?OrbitarTemporal.focusIntervals(f,now):[];const elapsed=intervals.reduce((n,[a,b])=>n+b-a,0);if(elapsed>0){const id=crypto.randomUUID();for(const [i,[a,b]] of intervals.entries())creditGameAction('Focar',a,b,id+':'+i);if(advance&&typeof creditGameCompletion==='function')creditGameCompletion(JSON.stringify(['Focar',id,'conclusao']),gameCreditUnits(intervals.map((_,i)=>id+':'+i)));if(recovery?.next.phase==='rest')recovery.next.restRecordId=id;state.records=[...old,{id,page:'Focar',name:f.name,link:f.link,elapsed,finished:intervals.at(-1)[1],focusIntervals:intervals,plannedMs:f.work*60000,focusResult:advance?'completed':'interrupted',tagIds:[...(state.records.find(x=>x.id===f.link)?.tagIds||[])]}]}if(f.phase==='rest'&&f.restRecordId){const rest=OrbitarTemporal.focusIntervals(f,now);if(rest.length)state.records=old.map(r=>r.id===f.restRecordId&&r.page==='Focar'?{...r,restIntervals:rest}:r);}if(recovery?.next.phase==='focus')delete recovery.next.restRecordId;state.focus=recovery?.next||null;if(!save()){state.records=old;state.gameProfile=oldGame;state.focus=f;return}if(!advance)ambient('');refreshCommittedViews({background:true});if(typeof actionFeedback==='function'&&(elapsed>0||!advance))actionFeedback((elapsed>0?(advance?'Foco concluído':'Foco registrado'):f.phase==='rest'?'Descanso encerrado':'Foco encerrado')+' · '+String(f.name||'Foco livre').slice(0,100));}
// Descanso automático: apenas apresentação, sem gerar intervalos ou XP.
function restProgress(remaining,minutes){const total=Number(minutes)*60000;return total>0&&Number.isFinite(remaining)?Math.max(0,Math.min(1,remaining/total)):0;}
function focusRestView(f,now,mode){return f&&f.phase==='rest'&&!f.paused&&mode!=='nenhum'?{remaining:Math.max(0,f.end-now),mode}:null;}
let restAudio=null, lastRestPhase=null;
function prepareRestAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;restAudio ||= new AC();restAudio.resume().catch(()=>{});}catch(e){}}
function restTransition(previous,f){if(!f||f.paused)return null;return previous==='focus'&&f.phase==='rest'?'start':previous==='rest'&&f.phase==='focus'?'end':null;}
function restChime(kind){try{if(!restAudio||restAudio.state!=='running')return;const t=restAudio.currentTime;[kind==='start'?440:660,kind==='start'?330:880].forEach((hz,i)=>{const o=restAudio.createOscillator(),g=restAudio.createGain(),a=t+i*.22;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.07,a+.03);g.gain.exponentialRampToValueAtTime(.0001,a+.20);o.connect(g);g.connect(restAudio.destination);o.start(a);o.stop(a+.21);});}catch(e){}}
function restNotificationText(kind){return kind==='start'?{title:'Hora de descansar',body:'Seu ciclo de foco terminou. Aproveite a pausa.'}:kind==='end'?{title:'Hora de focar',body:'O descanso terminou. Um novo ciclo começou.'}:null;}
async function notifyRest(kind){try{const message=restNotificationText(kind);if(!message||!window.Notification||Notification.permission!=='granted'||!navigator.serviceWorker)return;const registration=await navigator.serviceWorker.getRegistration();if(!registration?.active)return;await registration.showNotification(message.title,{body:message.body,tag:'orbitar-rest',icon:'./assets/icons/icon-192.png'});}catch(e){/* Notification failure must not interrupt focus. */}}
function syncRestNotice(f){const kind=restTransition(lastRestPhase,f);lastRestPhase=f?.phase||null;if(!kind)return;const prefs=validateActionPrefs(state.actionPrefs);if(prefs.restSound)restChime(kind);if(prefs.restNotify)void notifyRest(kind);}
function syncFocusRest(f,now){
 const view=focusRestView(f,now,validateActionPrefs(state.actionPrefs).restVisual);let panel=document.getElementById('focus-rest-overlay');
 if(!view){panel?.remove();return;}
 if(!panel){panel=el('section',undefined,document.body);panel.id='focus-rest-overlay';panel.setAttribute('aria-label','Descanso programado');const body=el('div',undefined,panel);body.className='focus-rest-body';el('h2','Hora de descansar',body);const clock=el('div','',body);clock.className='focus-rest-clock';clock.setAttribute('role','timer');const tips=['Descanse os olhos e olhe para longe.','Beba água e relaxe os ombros.','Alongue-se suavemente, se desejar.'];el('p',tips[Math.floor(Math.random()*tips.length)],body);btn('Antecipar',body,()=>{const currentFocus=state.focus;if(currentFocus?.phase==='rest'&&!currentFocus.paused){finishFocus({...currentFocus,end:Date.now()},true);syncFocusRest(state.focus,Date.now());}});}
 panel.dataset.mode=view.mode;const clock=panel.querySelector('.focus-rest-clock');clock.textContent=duration(view.remaining);clock.style.setProperty('--rest-progress',`${restProgress(view.remaining,f.rest)*100}%`);
}
function tick(){flushExternalRecords();flushRecordRefresh();refreshOrbitSignals();document.querySelectorAll('.live-clock').forEach(n=>n.textContent=duration(Number(n.dataset.elapsed)+(Number(n.dataset.start)?Date.now()-Number(n.dataset.start):0)));let f=state.focus;const now=Date.now();if(recoverFocus(f,now)){if(now-f.end>60000&&f.phase==='focus'&&!confirm('O ciclo terminou enquanto o aplicativo estava inativo. Confirma o tempo de foco?')){state.focus=null;if(!save())state.focus=f;else if(current==='Focar'||current==='Orbitar')render(current)}else finishFocus(f,true,now);f=state.focus}syncRestNotice(f);syncFocusRest(f,now);const c=$('focus-clock');if(c)c.textContent=f?duration(f.paused?f.remaining:Math.max(0,f.end-Date.now())):'00:00:00';const status=$('focus-state');if(status){status.textContent=f?(f.paused?'Pausado':f.phase==='focus'?'Executando':'Descansando'):'Inativo';status.dataset.state=f?(f.paused?'paused':f.phase==='focus'?'running':'resting'):'inactive'}}
// v0.4.0 — Agenda, lançamentos, caixa de entrada e revisão.
function localDateTimeExact(t){const d=new Date(t);return localDateTime(t)+':'+String(d.getSeconds()).padStart(2,'0');}
function localDateTime(t){const d=new Date(t);return day(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function notesField(f,label,value){const l=el('label',label,f),n=el('textarea',undefined,l);n.value=value||'';return n}
// Lançar: nenhum progresso implícito; o controle depende do hábito vinculado.
function launchHabitControl(f,link,r,range){
 const T=OrbitarTemporal,host=el('div',undefined,f);host.className='launch-habit-control';let control=null,mode='none',active=null,activeDay='',sameLegacy=false;
 const getDay=()=>{if(r.id)return T.habitProgressDay(r);try{const [a,b]=range.read();return day(a===null?b:a)}catch{return ''}};
 function available(h,k,slot){if(!k||!(h.days||[]).includes(new Date(k+'T12:00:00').getDay()))return false;const timer=h.habitSlotTimers?.[k+':'+slot.id];if(timer&&(timer.status!=='idle'||timer.intervals?.length))return false;return !T.habitProgress(state.records,h,k,Date.now(),r.id||null).slots.includes(slot.id)}
 function draw(){
  const h=state.records.find(x=>x.id===link.value&&x.page==='Habituar'),k=getDay();
  // Ao ajustar os horários de uma sessão, recalcular a lista sem apagar uma escolha válida.
  const old=active===h?.id?control?.value:null,previousMode=mode;
  active=h?.id||null;activeDay=k;host.replaceChildren();host.hidden=!h;control=null;mode='none';sameLegacy=false;if(!h)return;
  const same=!!r.id&&r.link===h.id,legacy=same&&!r.habitProgressMode,kind=h.habitScheduleMode==='scheduled'?'scheduled':h.kind;
  mode=kind;sameLegacy=legacy;
  if(same&&r.habitProgressMode&&r.habitProgressMode!=='none'&&r.habitProgressMode!==kind){mode='historical';control=choice(host,'Registro anterior',[['keep','Manter progresso registrado'],['clear','Remover contribuição']],'keep');return;}
  if(kind==='scheduled'){
   const options=[['','Não marcar sessão']];
   if(legacy)options.push(['@legacy','Manter registro anterior ('+r.progress+')']);
   const slots=(h.habitSlots||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
   for(const slot of slots){const saved=same&&r.habitProgressSlotId===slot.id;const free=available(h,k,slot);if(free||saved)options.push([slot.id,regionalClock(slot.time)+' · '+slot.period+(!free?' (já registrada)':'')]);}
   if(same&&r.habitProgressSlotId&&!options.some(o=>o[0]===r.habitProgressSlotId))options.push([r.habitProgressSlotId,'Manter sessão anterior']);
   const saved=same?(legacy?'@legacy':r.habitProgressSlotId||''):'';
   const selected=old!==null&&previousMode===kind?old:saved;
   control=choice(host,'Sessão realizada',options,options.some(o=>o[0]===selected)?selected:'');
   if(k)el('small','Dia: '+regionalDate(k)+(options.length===1?' · sem sessão disponível':''),host);
   else el('small','Informe o início ou término para listar as sessões.',host);
  }else if(kind==='numeric'){
   const value=old!==null&&previousMode===kind?old:same&&(legacy||r.habitProgressMode==='numeric')?r.progress:'';
   control=field(host,'Quantidade realizada','number',value);control.min=0;control.step='any';control.placeholder='Sem registro';
   el('small',(T.isDayHabit(h)?'Dia inteiro · quantidade adicional sem meta':'Meta diária: '+h.goal)+' · deixe vazio para não registrar',host);
  }else{
   const options=[['','Não informar'],['yes','Sim'],['no','Não']];
   if(legacy&&r.progress!==0&&r.progress!==1)options.push(['@legacy','Manter registro anterior ('+r.progress+')']);
   const saved=same?(legacy?(r.progress===1?'yes':r.progress===0?'no':'@legacy'):r.habitProgressMode===kind?(r.progress===1?'yes':'no'):''):'';
   const selected=old!==null&&previousMode===kind?old:saved;
   control=choice(host,kind==='negative'?'Comportamento evitado?':'Hábito realizado?',options,options.some(o=>o[0]===selected)?selected:'');
  }
 }
 link.onchange=()=>{active=null;draw()};
 if(range){for(const i of [range.start,range.end]){const previous=i.oninput;i.oninput=()=>{previous?.();if(getDay()!==activeDay)draw()};i.onchange=()=>{if(getDay()!==activeDay)draw()}}}
 draw();
 function read(){
  const h=state.records.find(x=>x.id===link.value&&x.page==='Habituar'),k=getDay();
  const empty={progress:0,habitProgressMode:'none',habitProgressDay:undefined,habitProgressSlotId:undefined};
  if(!h||!control||active!==h.id||!control.value)return empty;
  if(mode==='historical')return control.value==='keep'?{progress:r.progress,habitProgressMode:r.habitProgressMode,habitProgressDay:r.habitProgressDay,habitProgressSlotId:r.habitProgressSlotId}:empty;
  if(!k)throw Error('Informe a data do registro.');
  if(control.value==='@legacy'&&sameLegacy)return {progress:r.progress,habitProgressMode:undefined,habitProgressDay:undefined,habitProgressSlotId:undefined};
  if(mode==='scheduled'){
   const slot=(h.habitSlots||[]).find(x=>x.id===control.value),saved=r.id&&r.link===h.id&&r.habitProgressSlotId===control.value&&T.habitProgressDay(r)===k;
   if(!saved&&(!slot||!available(h,k,slot)))throw Error('Esta sessão já foi registrada ou está indisponível.');
   return {progress:1,habitProgressMode:'scheduled',habitProgressDay:k,habitProgressSlotId:control.value};
  }
  if(mode==='numeric'){const progress=Number(control.value);if(!Number.isFinite(progress)||progress<0)throw Error('Informe uma quantidade válida.');return {progress,habitProgressMode:'numeric',habitProgressDay:k,habitProgressSlotId:undefined}}
  return {progress:control.value==='yes'?1:0,habitProgressMode:mode,habitProgressDay:k,habitProgressSlotId:undefined};
 }
 return read;
}
function launchHabitDescription(r,records){
 const h=records.find(x=>x.id===r.link&&x.page==='Habituar');if(!h||r.habitProgressMode==='none')return '';
 switch(r.habitProgressMode){
 case 'scheduled':{const slot=(h.habitSlots||[]).find(x=>x.id===r.habitProgressSlotId);return (slot?'Sessão '+regionalClock(slot.time):'Sessão registrada')+' · '+regionalDate(OrbitarTemporal.habitProgressDay(r))}
 case 'positive':return r.progress?'Hábito realizado':'Hábito não realizado';
 case 'negative':return r.progress?'Comportamento evitado':'Comportamento não evitado';
 case 'numeric':return 'Quantidade: '+r.progress;
 default:return Number.isFinite(r.progress)?'Registro anterior: '+r.progress:'';
 }
}
function extendedEditor(page,r={},source=null){
 const d=$('dialog');d.replaceChildren();el('h2',r.id?'Editar '+page:'Novo — '+page,d);const f=el('form',undefined,d);f.className='compact-editor';
 const name=field(f,page==='Capturar'?'Ideia':'Nome','text',r.name||source?.name||(page==='Avaliar'?'Revisão diária':''));name.required=true;let extra=()=>({});
 if(page==='Agendar'){const date=field(f,'Início agendado','datetime-local',Number.isFinite(r.when)?localDateTime(r.when):'');date.required=true;const end=field(f,'Término agendado (opcional)','datetime-local',Number.isFinite(r.eventEnd)?localDateTime(r.eventEnd):'');const repeat=choice(f,'Repetir',r.periodOrigin?[['none','Ocorrência da grade']]:[['none','Único'],['daily','Diário'],['weekly','Semanal'],['monthly','Mensal']],r.repeat);if(r.periodOrigin)el('p','Esta edição vale apenas para esta ocorrência. Edite a grade na Periodizadora para alterar a recorrência.',f).className='muted';const alert=field(f,'Alertar (minutos antes; vazio = sem alerta)','number',r.alert??'');alert.min=0;alert.max=10080;extra=()=>{const when=new Date(date.value).getTime(),eventEnd=end.value?new Date(end.value).getTime():null;if(!Number.isSafeInteger(when)||(eventEnd!==null&&(!Number.isSafeInteger(eventEnd)||eventEnd<=when)))throw Error('O término agendado deve ser posterior ao início.');if(r.eventTimer&&(when!==r.when||repeat.value!==r.repeat))throw Error('Conclua ou cancele a sessão antes de alterar a agenda.');return {when,eventEnd,repeat:repeat.value,alert:alert.value===''?null:Number(alert.value),notified:null,...(r.periodOrigin?{periodOverride:true}:{})}};}
 if(page==='Lançar'){
 let range=null;
 if(r.id){const date=field(f,'Ocorrência original','datetime-local',localDateTime(r.when));date.readOnly=true;el('p','Intervalos preservados. Use Histórico ou Complementar no cartão.',f).className='muted';}
 else range=actualRange(f,{optional:true,startValue:Number.isFinite(r.studyStart)?localDateTimeExact(r.studyStart):'',endValue:Number.isFinite(r.when)?localDateTimeExact(r.when):localDateTime(Date.now())});
 const link=choice(f,'Vincular',[['','Sem vínculo'],...state.records.filter(x=>['Fazer','Habituar','Agendar'].includes(x.page)).map(x=>[x.id,x.name])],r.link);
 const readHabit=launchHabitControl(f,link,r,range);const note=notesField(f,'Justificar',r.note);
 extra=()=>{const data={link:link.value,...readHabit(),note:note.value};if(r.id)return data;const [a,b]=range.read();return {...data,studyStart:undefined,when:b,minutes:a===null?0:(b-a)/60000,launchSessions:a===null?[]:[{id:crypto.randomUUID(),method:'manual',intervals:[[a,b]]}]}};
 }
 if(page==='Capturar'){const note=notesField(f,'Detalhes opcionais',r.note);extra=()=>({note:note.value,archived:r.archived||false,capturedAt:r.id?r.capturedAt:Date.now()});}
 if(page==='Avaliar'){const date=field(f,'Dia','date',r.date||day());date.required=true;date.max=day();const scale=[1,2,3,4,5].map(x=>[String(x),String(x)]);const energy=choice(f,'Sentir — energia',scale,String(r.energy||3)),mood=choice(f,'Sentir — humor',scale,String(r.mood||3));const lessons=notesField(f,'Refletir — aprendizados',r.lessons),wins=notesField(f,'Vitórias',r.wins),improve=notesField(f,'Pontos de melhoria',r.improve);extra=()=>({date:date.value,reviewedAt:r.reviewedAt??Date.now(),energy:Number(energy.value),mood:Number(mood.value),lessons:lessons.value,wins:wins.value,improve:improve.value});}
 const tags=tagPicker(f,r.tagIds||source?.tagIds||[]);const buttons=el('div',undefined,f);buttons.className='editor-buttons';el('button','Salvar',buttons).type='submit';btn('Cancelar',buttons,()=>d.close());f.onsubmit=e=>{e.preventDefault();if(!name.value.trim())return;let x;try{x={...r,id:r.id||crypto.randomUUID(),page,name:name.value.trim(),tagIds:tags(),...extra()};if(page==='Lançar'&&(!OrbitarTemporal.validLaunch(x)||x.when>Date.now()))throw Error('Tempo inválido.');}catch(err){alert(err.message);return}if(page==='Avaliar'&&state.records.some(y=>y.page===page&&y.date===x.date&&y.id!==x.id)){window.alert('Já existe uma revisão neste dia. Edite o registro existente.');return}if(commit(source?{...x,id:source.id}:x)){d.close();if(source)render(page)}};d.showModal();
}
// Recorrências ancoradas na data original, sem iteração por todos os dias.
function occurrence(r,now=Date.now()){
 const base=new Date(r.when);if(!Number.isFinite(r.when)||!['daily','weekly','monthly'].includes(r.repeat)||r.when>=now)return r.when;
 const target=new Date(now), ordinal=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 const step=r.repeat==='weekly'?7:1;
 let n=r.repeat==='monthly'?(target.getFullYear()-base.getFullYear())*12+target.getMonth()-base.getMonth():Math.floor((ordinal(target)-ordinal(base))/step);
 const at=i=>{const d=new Date(base);if(r.repeat==='monthly'){d.setDate(1);d.setMonth(base.getMonth()+i);d.setDate(Math.min(base.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}else d.setDate(base.getDate()+i*step);return d.getTime()};
 n=Math.max(0,n);return at(n)>=now?at(n):at(n+1);
}
function agendaTick(){const now=Date.now();document.querySelectorAll('[data-event]').forEach(n=>{const r=state.records.find(x=>x.id===n.dataset.event);if(r){const t=occurrence(r,now);n.textContent=regionalStamp(t)+' · '+(t<now?'Encerrado':duration(t-now))}});document.querySelectorAll('[data-event-end]').forEach(n=>{const r=state.records.find(x=>x.id===n.dataset.eventEnd);if(r&&Number.isFinite(r.eventEnd))n.textContent='Término agendado: '+regionalStamp(occurrence(r,now)+r.eventEnd-r.when)});const prefs=validateNotificationPrefs(state.notificationPrefs);if(!prefs.enabled||(!prefs.internal&&!prefs.desktop))return;let changed=false;for(const r of state.records.filter(x=>x.page==='Agendar'&&x.alert!=null)){const t=occurrence(r,now-60000);if(now>=t-r.alert*60000&&now<=t+60000&&r.notified!==t){r.notified=t;changed=true;if(prefs.internal)$('status').textContent='Lembrete: '+(agendaReminderText(r.name,prefs,state.privacyPrefs));if(prefs.desktop)sendAgendaNotification(agendaReminderText(r.name,prefs,state.privacyPrefs));}}if(changed)save()}
// Daily reminders use only records that already express a schedule or due date.
function dailyReminderRows(records,now=Date.now(),privateIndex=null){
 const k=day(now),start=new Date(k+'T00:00:00'),end=new Date(start);end.setDate(end.getDate()+1);
 const T=OrbitarTemporal,rows=[],active=t=>t?.status==='running'||t?.status==='paused';
 const atHour=h=>{const t=new Date(start);t.setHours(h,0,0,0);return +t};
 function add(r,extra){
  rows.push({id:r.id,page:r.page,name:r.name,date:k,...extra,key:JSON.stringify([r.page,r.id,k,extra.slotId||'',extra.occurrence??'',extra.date||k]),due:extra.notifyAt<=now});
 }
 for(const r of records){
  if(!r||r.archived)continue;
  if(r.page==='Fazer'&&!r.completedAt&&!r.started&&!r.taskPaused&&r.date&&r.date<=k){
   const late=r.date<k;add(r,{date:r.date,notifyAt:+start,late,priority:r.priority==='urgent'?0:r.priority==='highlight'?1:2,detail:late?'Tarefa atrasada · '+regionalDate(r.date):'Tarefa de hoje'});
  }else if(r.page==='Habituar'&&(r.days||[]).includes(start.getDay())&&!r.frozen?.includes(k)){
   const progress=T.habitProgress(records,r,k,now);
   if(T.habitDayReached(r,progress.total))continue;
   if(r.habitScheduleMode==='scheduled'){
    for(const slot of r.habitSlots||[]){
     if(progress.slots.includes(slot.id)||active(r.habitSlotTimers?.[k+':'+slot.id]))continue;
     const at=+new Date(k+'T'+slot.time+':00');if(!Number.isFinite(at))continue;
     add(r,{slotId:slot.id,notifyAt:at,when:at,late:now>at,priority:2,detail:'Sessão · '+regionalClock(slot.time)+(now>at?' · horário passado':'')});
    }
   }else if(!active(r.habitTimer)){
    const hour=({Madrugada:0,'Manhã':6,Tarde:12,Noite:18,Dia:0})[r.habitPeriod]??0;
    add(r,{notifyAt:atHour(hour),late:false,priority:2,detail:T.isDayHabit(r)?'Hábito livre · sem meta':r.habitPeriod?'Hábito · '+r.habitPeriod:'Hábito de hoje'});
   }
  }else if(r.page==='Agendar'&&!active(r.eventTimer)){
   const t=occurrence(r,+start);
   if(!Number.isFinite(t)||t<+start||t>=+end||T.eventHistory(r).some(x=>x.occurrence===t))continue;
   const lead=Number.isFinite(r.alert)&&r.alert>=0?r.alert:0;
   add(r,{occurrence:t,when:t,notifyAt:t-lead*60000,late:now>t,priority:1,detail:'Compromisso · '+regionalTime(t)+(now>t?' · horário passado':'')});
  }
 }
 if(privateIndex?.reminders){
  const lead=privateIndex.reminderLead??0;
  for(const r of privateOrbitRows(privateIndex,now))if(r.privateDue!==null&&r.privateDue-lead*60000<+end)add(r,{date:r.date,occurrence:r.privateDue,notifyAt:r.privateDue-lead*60000,when:r.privateDue,late:r.privateDue<now,priority:2,detail:'Revisão privada · '+(r.date!==k?regionalDate(r.privateDue)+' · ':'')+regionalTime(r.privateDue)+(r.privateDue<now?' · horário passado':'')});
 }
 return rows.sort((a,b)=>Number(b.due)-Number(a.due)||Number(b.late)-Number(a.late)||a.priority-b.priority||(a.when??a.notifyAt)-(b.when??b.notifyAt)||String(a.name||'').localeCompare(String(b.name||''),'pt-BR')||a.key.localeCompare(b.key));
}
function dailyReminderTitle(row,prefs,privacy){
 if(prefs.details&&!validatePrivacyPrefs(privacy).hideReminderDetails)return row.name||row.page;
 return ({Fazer:'Tarefa',Habituar:'Hábito',Agendar:'Compromisso',Ressignificar:'Revisão privada'})[row.page]||'Ação';
}
// UI state is session-only: not a record, not XP, not a new persistence transaction.
var dailyReminderStartupFinished=false,dailyReminderUI;
function dailyReminderSession(){
 const panel=$('daily-reminder-panel'),toggle=$('daily-reminder-toggle');
 if(!panel||!toggle)return null;
 if(dailyReminderUI)return dailyReminderUI;
 const ui={panel,toggle,day:'',seen:new Set(),openedOnce:false,open:false,key:'',rows:[],signature:''};
 const close=()=>{ui.open=false;refreshDailyReminders();};
 const step=delta=>{const i=ui.rows.findIndex(r=>r.key===ui.key),next=ui.rows[i+delta];if(next){ui.key=next.key;refreshDailyReminders();}};
 $('daily-reminder-close').onclick=close;
 $('daily-reminder-prev').onclick=()=>step(-1);
 $('daily-reminder-next').onclick=()=>step(1);
 toggle.onclick=()=>{ui.open=!ui.open;refreshDailyReminders();if(ui.open&&!panel.hidden)$('daily-reminder-go').focus();};
 $('daily-reminder-go').onclick=()=>{
  if(panel.hidden)return;
  const prefs=validateNotificationPrefs(state.notificationPrefs);
  if(!prefs.enabled||!prefs.internal||!prefs.daily||document.querySelector('dialog[open]')){refreshDailyReminders();return;}
  const row=dailyReminderRows(state.records,Date.now(),typeof privateOrbitalIndex==='function'?privateOrbitalIndex(state):null).find(r=>r.key===ui.key);
  const record=row&&(row.page==='Ressignificar'?row:state.records.find(r=>r.id===row.id&&r.page===row.page));
  if(!record){refreshDailyReminders();return;}
  ui.open=false;panel.hidden=true;toggle.setAttribute('aria-expanded','false');
  openOrbitalControl(record,row.date,row.slotId||null);
  refreshDailyReminders();
 };
 // Escape only when the panel owns focus; no interference with dialogs or text editors.
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();toggle.focus();}});
 dailyReminderUI=ui;return ui;
}
function refreshDailyReminders(now=Date.now()){
 if(!dailyReminderStartupFinished||typeof document==='undefined')return;
 if(storageInvalid||!vaultSession||vaultPending||document.documentElement.classList.contains('orbitar-phone')){
  const panel=$('daily-reminder-panel'),toggle=$('daily-reminder-toggle');if(panel)panel.hidden=true;if(toggle){toggle.hidden=true;toggle.setAttribute('aria-expanded','false');}return;
 }
 const ui=dailyReminderSession();if(!ui)return;
 const prefs=validateNotificationPrefs(state.notificationPrefs),k=day(now);
 if(ui.day!==k){ui.day=k;ui.seen.clear();ui.openedOnce=false;ui.open=false;ui.key='';}
 if(!prefs.enabled||!prefs.internal||!prefs.daily){ui.rows=[];ui.panel.hidden=ui.toggle.hidden=true;ui.toggle.setAttribute('aria-expanded','false');ui.open=false;ui.openedOnce=false;ui.seen.clear();return;}
 ui.rows=dailyReminderRows(state.records,now,typeof privateOrbitalIndex==='function'?privateOrbitalIndex(state):null);
 const blocked=document.hidden||document.body.classList.contains('isolated')||!!document.querySelector('dialog[open]');
 if(!ui.rows.length){ui.open=false;ui.panel.hidden=ui.toggle.hidden=true;ui.toggle.setAttribute('aria-expanded','false');ui.key='';return;}
 const newDue=ui.rows.filter(r=>r.due&&!ui.seen.has(r.key));
 if(!blocked&&((!ui.openedOnce&&ui.rows.some(r=>r.page!=='Ressignificar'||r.due))||newDue.length)){
  if(!ui.open){ui.open=true;ui.key=(newDue[0]||ui.rows.find(r=>r.page!=='Ressignificar'||r.due)||ui.rows[0]).key;}
  ui.openedOnce=true;for(const r of newDue)ui.seen.add(r.key);
 }
 let index=ui.rows.findIndex(r=>r.key===ui.key);if(index<0){index=0;ui.key=ui.rows[0].key;}
 const row=ui.rows[index],title=dailyReminderTitle(row,prefs,state.privacyPrefs),count=ui.rows.length;
 const countLabel='Lembretes ('+count+')';if(ui.toggle.textContent!==countLabel)ui.toggle.textContent=countLabel;
 ui.toggle.hidden=false;ui.panel.hidden=blocked||!ui.open;ui.toggle.setAttribute('aria-expanded',String(!ui.panel.hidden));
 const signature=JSON.stringify([row.key,title,row.detail,index,count]);
 if(ui.signature===signature)return;ui.signature=signature;
 $('daily-reminder-title').textContent=title;$('daily-reminder-title').title=title;
 $('daily-reminder-type').textContent=row.page+' · '+row.detail;
 $('daily-reminder-count').textContent=(index+1)+' de '+count;
 $('daily-reminder-prev').disabled=index===0;$('daily-reminder-next').disabled=index===count-1;
 $('daily-reminder-go').setAttribute('aria-label','Ir para '+title);
}
// Estatísticas derivadas dos registros, sem duplicar duração de foco e relógio de ponto.
function dailyStats(records,k){const rows=records.filter(r=>!activeTag||(r.tagIds||[]).includes(activeTag));const intervals=OrbitarTemporal.dailyData(records,k).rows.filter(x=>rows.some(r=>r.id===x.recordId));return {tasks:rows.filter(r=>r.page==='Fazer'&&r.completedAt&&day(r.completedAt)===k).length,focus:OrbitarTemporal.summarize(intervals.filter(x=>x.action==='Focar')).totalMs,manual:OrbitarTemporal.summarize(intervals.filter(x=>x.action==='Lançar')).totalMs/60000,habits:rows.filter(r=>r.page==='Habituar'&&(r.days||[]).includes(new Date(k+'T12:00:00').getDay())&&OrbitarTemporal.habitDayReached(r,OrbitarTemporal.habitProgress(records,r,k).total)).length}}
function dailyPanel(w){const a=el('section',undefined,w);a.className='panel';el('h3','Resumo por dia',a);const date=field(a,'Dia','date',day());trackRecordView(date,'review-summary-day');const output=el('p','',a);function update(){const x=dailyStats(state.records,date.value);output.textContent=x.tasks+' tarefas concluídas · '+x.habits+' hábitos realizados · '+duration(x.focus)+' de foco · '+duration(x.manual*60000)+' em lançamentos'}date.onchange=update;update()}
function openDataPage(page){const name=page==='Histórico'||page==='Indicadores'?'Meu Dia':page;if(menus.Dados.includes(name))render(name);}
function renderTemporalData(page,panel){
 const T=globalThis.OrbitarTemporal, controls=el('div',undefined,panel);controls.className='data-period';
 const select=el('select',undefined,controls);select.setAttribute('aria-label','Período temporal');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
 const out=el('div',undefined,panel);let index=0;
 function draw(){out.replaceChildren();const r=T.periodData(state.records,Number(select.value));const action={Tarefas:'Fazer','Hábitos':'Habituar'}[page];const rows=action?r.rows.filter(x=>x.action===action||state.records.some(y=>y.page===action&&y.id===x.link)):r.rows;
 const total=T.summarize(rows).totalMs;el('p',rows.length?('Tempo registrado: '+duration(total)):'Nenhuma sessão registrada no período.',out);
 if(!action)el('p','Período anterior: '+duration(r.previousMs),out);
 if(page==='Ferramentas')el('p','Tempo das ações, não das ferramentas auxiliares; não gera XP por abertura.',out);
 if(page==='Correlações'||page==='Descobertas')el('p','Contexto temporal descritivo; não demonstra causalidade.',out);
 if(page==='Descobertas'||page==='Correlações'){
 const v=T.discoveries(state.records,Number(select.value));el('p',v.active+' de '+v.days+' dias completos com tempo registrado; hoje excluído.',out);
 if(page==='Descobertas'){if(!v.findings.length)el('p','Amostra insuficiente para comparar as metades do período.',out);for(const x of v.findings){el('h3','Tendência de dedicação',out);el('p',duration(x.early)+' → '+duration(x.late)+' por dia registrado ('+Math.round(x.change*100)+'%). Amostras: '+x.nEarly+' e '+x.nLate+' dias.',out);el('p','Metades de igual duração; dia central omitido em períodos ímpares. O que mudou na sua rotina?',out);}}
 else {el('h3','Tempo de foco e hábitos',out);el('p',v.paired+' dias pareados · '+(v.correlation===null?'Dados insuficientes ou sem variação':'Pearson: '+v.correlation.toFixed(2).replace('.',',')),out);el('p','Mínimo de cinco dias com ambas as durações registradas. Sobreposições podem influenciar a associação; não implica causalidade.',out);}
 el('p','Dias sem registro não são tratados como zero. A seleção de dias registrados pode enviesar os resultados.',out);
 }else if(page==='Indicadores'){
 const v=T.indicators(state.records,Number(select.value));const pct=n=>n==null?'—':Math.round(n*100)+'%';const fmt=n=>n==null?'—':duration(n);
 const grid=el('div',undefined,out);grid.className='data-metrics';for(const [label,value] of [['Dias com tempo registrado',v.active+' / '+v.daily.length],['Média por dia registrado',fmt(v.meanActive)],['Mediana por dia registrado',fmt(v.medianActive)],['Variação temporal',pct(v.change)],['Parcela em foco',pct(v.focusShare)],['Tarefas concluídas com tempo',v.timedTasks]]){const cell=el('div',undefined,grid);el('span',label,cell);el('strong',value,cell);}
 el('p','Comparação com período anterior completo; hoje pode estar incompleto. Tarefas com tempo incluem sessões vinculadas de todo o histórico.',out);
 const chart=el('div',undefined,out);let offset=0;function chartDraw(){chart.replaceChildren();el('h3','Dedicação diária',chart);const max=Math.max(1,...v.daily.map(x=>x.ms));for(const x of (panel.closest('[data-print-all="true"]')?v.daily:v.daily.slice(offset,offset+7))){const row=el('div',undefined,chart);row.className='data-bar';const label=regionalDate(x.start);el('span',label+' · '+(x.ms?duration(x.ms):'Sem registro'),row);const bar=el('progress',undefined,row);bar.max=max;bar.value=x.ms;bar.setAttribute('aria-label',label+' — '+duration(x.ms));}const nav=el('div',undefined,chart);btn('Anterior',nav,()=>{offset-=7;chartDraw()}).disabled=offset===0;btn('Próxima',nav,()=>{offset+=7;chartDraw()}).disabled=offset+7>=v.daily.length;}chartDraw();
 }else if(page==='Histórico'||page==='Gerenciamento'){const sorted=[...rows].sort((a,b)=>b.start-a.start);const max=Math.max(0,Math.ceil(sorted.length/5)-1);index=Math.min(index,max);for(const x of sorted.slice(index*5,index*5+5))el('p',regionalStamp(x.start)+' · '+x.action+' · '+duration(x.end-x.start),out);const nav=el('div',undefined,out);nav.className='actions';btn('Anterior',nav,()=>{index--;draw()}).disabled=index===0;el('span',(index+1)+' / '+(max+1),nav);btn('Próxima',nav,()=>{index++;draw()}).disabled=index===max;}
 else {const grid=el('div',undefined,out);grid.className='data-metrics';for(const k of Object.keys(T.rates)){const cell=el('div',undefined,grid);el('span',k,cell);el('strong',duration(T.summarize(rows.filter(x=>x.action===k)).totalMs),cell);}}
 el('p','Perspectivas por ação podem se sobrepor; o total consolidado não duplica intervalos. Sessões sem duração conhecida não são estimadas.',out);
 }select.onchange=()=>{index=0;draw()};panel.onreportprint=draw;panel.refreshRecords=draw;draw();
}
function renderMyDay(panel){
 let key=day(),tagIds=[],period="week",chartPage=0,privateTag="",privatePrompt=false,privateMessage="",privateBusy=false,disposed=false;
 const api=globalThis.OrbitarRessignificarProjections;
 const available=!!state.ressignificarVault&&!!api&&typeof getRessignificarBridge==='function';
 const bridge=available?getRessignificarBridge():null;
 const controls=el('div',undefined,panel);controls.className='actions myday-controls';
 const shift=n=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);key=day(+d);input.value=key;draw()};
 btn('‹',controls,()=>shift(-1)).setAttribute('aria-label','Dia anterior');
 const input=el('input',undefined,controls);input.type='date';regionalNativeInput(input);input.value=key;input.setAttribute('aria-label','Dia');input.onchange=()=>{if(input.value){key=input.value;draw()}};
 btn('›',controls,()=>shift(1)).setAttribute('aria-label','Dia seguinte');btn('Hoje',controls,()=>{key=day();input.value=key;draw()});
 const filter=btn('Etiquetas',controls,()=>openTagSelector(tagIds,next=>{tagIds=next;privateTag='';filter.textContent=next.length?'Etiquetas ('+next.length+')':'Etiquetas';draw()}));
 const privateControls=available?el('div',undefined,panel):null;if(privateControls)privateControls.className='myday-private-controls';
 const out=el('div',undefined,panel);
 function lockDiary(){bridge?.lock();privateTag='';privatePrompt=false;privateBusy=false;privateMessage='';out.replaceChildren();privateControls?.replaceChildren();try{draw();}catch{el('p','Histórico privado bloqueado. Reabra Meu Dia.',out);}}
 // The view owns a temporary authentication session. Never retain a snapshot
 // across draws, route changes, storage conflicts or pagehide.
 if(bridge)ressignificarDiaryClose=()=>{disposed=true;lockDiary();};
 function draw(){
 out.replaceChildren();
 const printing=panel.dataset.printAll==='true',now=Date.now();let domain=null;
 if(bridge&&!disposed&&bridge.isUnlocked()){try{domain=bridge.snapshot();}catch{bridge.lock();privateTag='';privatePrompt=false;privateMessage='Cofre bloqueado. Reabra o Orbitar se os dados foram alterados.';}}
 if(!domain)privateTag='';
 if(privateControls){
  privateControls.replaceChildren();
  const line=el('div',undefined,privateControls);line.className='actions';el('strong','Ressignificar',line);
  if(domain){
   el('span',tagIds.length?'Oculto pelo filtro de etiquetas gerais.':'Histórico privado incluído.',line).className='myday-private-state';
   btn('Bloquear',line,lockDiary);
   if(!printing){
    const choice=el('select',undefined,line);choice.setAttribute('aria-label','Etiquetas privadas');
    for(const [id,label] of [['','Todas as etiquetas privadas'],['@untagged','Sem etiqueta privada'],...globalThis.OrbitarRessignificarModel.listTags(domain).map(x=>[x.id,x.name])]){const o=el('option',label,choice);o.value=id;}
    choice.value=privateTag;choice.onchange=()=>{privateTag=choice.value;tagIds=[];filter.textContent='Etiquetas';chartPage=0;draw();};
   }
   if(privateTag)el('small','Filtro privado: somente Ressignificar.',privateControls);
   el('small','A impressão mantém os horários, mas oculta todos os títulos e nomes de etiquetas privadas.',privateControls);
  }else{
   el('span','Histórico e tempo privados não incluídos.',line).className='myday-private-state';
   if(!printing&&!disposed)btn(privatePrompt?'Cancelar':'Desbloquear',line,()=>{privatePrompt=!privatePrompt;privateMessage='';draw();}).disabled=privateBusy;
   if(privatePrompt&&!printing&&!disposed){
    const form=el('form',undefined,privateControls);form.className='actions myday-private-login';
    const pass=el('input',undefined,form);pass.type='password';pass.autocomplete='current-password';pass.maxLength=256;pass.required=true;pass.placeholder='PIN';pass.setAttribute('aria-label','PIN ou senha de Ressignificar');pass.disabled=privateBusy;globalThis.OrbitarRessignificarRecordsUI?.fitSecretInput?.(pass);
    const submit=el('button','Confirmar',form);submit.type='submit';submit.disabled=privateBusy;
    form.onsubmit=async e=>{e.preventDefault();if(privateBusy||disposed||!pass.value)return;let secret=pass.value;pass.value='';privateBusy=true;privateMessage='Desbloqueando…';draw();try{await bridge.unlock(secret);if(!disposed){privatePrompt=false;privateMessage='';}}catch{if(!disposed)privateMessage='Não foi possível desbloquear. Verifique o PIN ou a senha e tente novamente.';}finally{secret='';privateBusy=false;if(!disposed)draw();}};
   }
   if(privateMessage&&!printing)el('small',privateMessage,privateControls).setAttribute('role','status');
  }
 }
 out.replaceChildren();
 const all=privateTag?[]:state.records,match=r=>!tagIds.length||(r.tagIds||[]).some(t=>tagIds.includes(t));
 const projection=domain&&!tagIds.length?api.project(domain,{now,tag:privateTag,showTitles:!printing}):null;
 const privateDay=projection?api.daySlice(projection,key,now):{rows:[],entries:[]};
 const data=OrbitarTemporal.dailyData(all,key,now);const rows=data.rows.filter(match);const total=OrbitarTemporal.summarizeDiary(rows,privateDay.rows);
 const analyticsEvents=!privateTag&&state.analytics?.enabled?state.analytics.events||[]:[],events=analyticsEvents.filter(e=>day(e.at)===key&&match(e));
 const entries=[...OrbitarTemporal.dayTimeline(all,key,now,analyticsEvents,tagIds,rows),...privateDay.entries].sort((a,b)=>(a.at??Infinity)-(b.at??Infinity));
 el('p',entries.length+' registros · intervalos simultâneos contabilizados uma única vez.',out);
 const restStart=new Date(key+'T00:00:00'),restEnd=new Date(restStart);restEnd.setDate(restEnd.getDate()+1);const restMs=OrbitarTemporal.restStats(all.filter(match),+restStart,+restEnd).ms;el('p','Descanso programado registrado: '+duration(restMs)+' · fora do total trabalhado e XP.',out);
 el('h3','Distribuição de tempo',out);const distribution=el('div',undefined,out);distribution.className='myday-bars';const peak=Math.max(1,...Object.values(total.byAction));for(const a of [...Object.keys(OrbitarTemporal.rates),...(projection?['Ressignificar']:[])]){const row=el('div',undefined,distribution);row.className='data-bar';const heading=el('div',undefined,row);heading.className='myday-bar-label';el('span',a,heading);el('span',duration(total.byAction[a]||0),heading);const bar=el('progress',undefined,row);bar.max=peak;bar.value=total.byAction[a]||0;bar.setAttribute('aria-label',a+' · '+duration(bar.value));}
 if(!privateTag&&state.analytics?.enabled){el('h3',projection?'Indicadores das demais ações':'Indicadores',out);const metrics=el('div',undefined,out);metrics.className='data-metrics day-indicators';const v=OrbitarTemporal.indicators(all.filter(match),30,Math.min(Date.now(),+new Date(key+'T23:59:59.999')));const fmt=n=>n==null?'—':duration(n),pct=n=>n==null?'—':Math.round(n*100)+'%';for(const [label,value] of [['Eventos do dia',events.length],['Dias registrados (30 dias)',v.active],['Média por dia',fmt(v.meanActive)],['Mediana',fmt(v.medianActive)],['Variação',pct(v.change)],['Parcela em foco',pct(v.focusShare)],['Tarefas concluídas com tempo',v.timedTasks]]){const cell=el('div',undefined,metrics);el('span',label,cell);el('strong',String(value),cell);}}
 el('h3','Registro cronológico',out);if(!entries.length)el('p','Nenhuma atividade registrada neste dia.',out);
 const table=el('table',undefined,out);table.className='myday-table';const head=el('tr',undefined,el('thead',undefined,table));for(const label of ['Horário','Atividade','Duração'])el('th',label,head);const body=el('tbody',undefined,table);
 for(const x of entries){const tr=el('tr',undefined,body);const timestamp=el('td',x.at==null?'Sem horário':day(x.at)===key?regionalTime(x.at):regionalStamp(x.at),tr);timestamp.title=x.source||'';const cell=el('td',undefined,tr);const label=[x.page,x.name,x.label,x.finishedAt!=null?((x.outsideTotal?'Cancelamento':'Conclusão')+' '+regionalTime(x.finishedAt)):''].filter(Boolean).join(' · ');const r=x.privateEntry?null:all.find(y=>y.id===x.id);if(x.privateEntry&&!printing){const b=btn(label,cell,()=>openPrivateOrbital(x.cardId));b.className='myday-entry';}else if(r){const b=btn(label,cell,()=>openOrbitalControl(r,key,x.slotId));b.className='myday-entry';}else cell.textContent=label;el('td',x.durationMs==null?'—':duration(x.durationMs)+(x.outsideTotal?' · fora do total':''),tr);}
 const foot=el('tr',undefined,el('tfoot',undefined,table));el('th','Total consolidado',foot).colSpan=2;el('td',duration(total.totalMs),foot).className='myday-total';
 el('h3','Evolução diária',out);const options=el('div',undefined,out);options.className='actions';for(const [id,label] of [['week','7 dias'],['fortnight','15 dias'],['month','30 dias'],['year','365 dias']]){const b=btn(label,options,()=>{period=id;chartPage=0;draw()});b.setAttribute('aria-pressed',String(period===id));b.disabled=period===id;}
 const v=OrbitarTemporal.dayComparison(all,key,period,tagIds,now,projection?.intervals||[]);el('p','Total: '+duration(v.totalMs)+' · Dias com tempo: '+v.active+' · Média por dia registrado: '+(v.meanActive===null?'—':duration(Math.round(v.meanActive))),out);
 const trend=OrbitarTemporal.dayTrend(all,key,period,tagIds,now,projection?.intervals||[]);el('p','Comparação de '+trend.days+' dias completos: '+duration(trend.previousMs)+' → '+duration(trend.currentMs)+' · '+(trend.change===null?'Sem base anterior para variação':(trend.change>0?'+':'')+Math.round(trend.change*100)+'%')+' · Dias registrados: '+trend.previousActive+' → '+trend.currentActive,out);el('small','Comparação exclui hoje; ausência de registro não significa ausência de atividade.',out);
 const compare=el('div',undefined,out);compare.className='myday-chart';const step=Math.max(1,Math.ceil(Math.max(0,...v.groups.map(x=>x.ms))/3600000/4))*3600000;const maxBar=step*4;const lastPage=Math.max(0,Math.ceil(v.groups.length/7)-1);chartPage=Math.min(chartPage,lastPage);const groups=printing?v.groups:v.groups.slice(chartPage*7,chartPage*7+7);const axis=el('div',undefined,compare);axis.className='myday-axis';for(let i=4;i>=0;i--)el('small',(step*i/3600000)+'h',axis);for(const [i,x] of groups.entries()){if(printing&&i>0&&i%7===0){const repeat=el('div',undefined,compare);repeat.className='myday-axis';for(let j=4;j>=0;j--)el('small',(step*j/3600000)+'h',repeat);}const row=el('div',undefined,compare);row.className='myday-column';const track=el('div',undefined,row);track.className='myday-track';const bar=el('div',undefined,track);bar.className='myday-vertical';bar.style.height=(x.ms/maxBar*100)+'%';const label=regionalDate(x.start,validatePreferences(state.preferences),{precision:period==='year'?'month':'short'}),full=regionalDate(x.start,validatePreferences(state.preferences),{precision:period==='year'?'month':'day'});bar.title=full+' · '+duration(x.ms);bar.setAttribute('aria-label',bar.title);el('small',label,row).title=full;el('small',duration(x.ms),row);}const chartNav=el('div',undefined,out);chartNav.className='actions';btn('Anterior',chartNav,()=>{chartPage--;draw()}).disabled=chartPage===0;el('span',(chartPage+1)+' / '+(lastPage+1),chartNav);btn('Próximo',chartNav,()=>{chartPage++;draw()}).disabled=chartPage===lastPage;
 el('small','Horários reais de início, conclusão ou marcação. Registros antigos sem hora conhecida são identificados. Para marcações de outro dia, a data acompanha o horário. Apenas intervalos elegíveis integram o total temporal.',out);
 if(projection)el('small','Ressignificar: somente intervalos gravados, sem pausas nem sessões canceladas no total. Em sobreposição, o tempo exclusivo de reflexão é atribuído a Ressignificar.',out);
 }panel.refreshRecords=draw;panel.addEventListener('reportprint',()=>draw());draw();
}
function printDataReport(page,panel){
 const root=el('section',undefined,document.body);root.className='report-print-sheet';
 try{panel.dataset.printAll='true';panel.dispatchEvent(new Event('reportprint'));panel.querySelectorAll('.report-temporal').forEach(n=>n.onreportprint?.());el('h1','Orbitar — '+page,root);el('p','Emissão: '+regionalStamp(Date.now()),root);
 const clone=panel.cloneNode(true);const originals=panel.querySelectorAll('input,select,textarea,progress');clone.querySelectorAll('input,select,textarea,progress').forEach((n,i)=>{const o=originals[i];if(!o)return;if(n.tagName==='PROGRESS'){n.value=o.value;return;}const label=o.getAttribute('aria-label')||'';const value=o.tagName==='SELECT'?o.selectedOptions[0]?.textContent:o.type==='checkbox'?(o.checked?'Sim':'Não'):o.type==='date'&&o.value?regionalDate(o.value):o.type==='datetime-local'&&o.value?regionalStamp(o.value):o.type==='time'&&o.value?regionalClock(o.value):o.value;const t=document.createElement('span');t.textContent=(label?label+': ':'')+(value||'');n.replaceWith(t);});
 clone.querySelectorAll('button').forEach(b=>{if(b.classList.contains('myday-entry')){const t=document.createElement('span');t.textContent=b.textContent;b.replaceWith(t);}else if(b.textContent.startsWith('Etiquetas')||b.getAttribute('aria-pressed')==='true'){const t=document.createElement('span');t.textContent=b.textContent;b.replaceWith(t);}else b.remove();});clone.querySelectorAll('.actions').forEach(n=>{if(!n.textContent.trim()||/^\s*\d+\s*\/\s*\d+\s*$/.test(n.textContent))n.remove()});root.append(clone);document.body.classList.add('printing-data-report');window.print();
 }finally{document.body.classList.remove('printing-data-report');root.remove();delete panel.dataset.printAll;panel.dispatchEvent(new Event('reportprint'));panel.querySelectorAll('.report-temporal').forEach(n=>n.onreportprint?.());}
}
function renderDataPage(page,w){
 document.querySelectorAll('#pages button').forEach(b=>{b.classList.remove('active');b.removeAttribute('aria-current')});
 const panel=el('section',undefined,w);panel.className='panel data-panel';
 if(page==='Ressignificações'){
  const ui=globalThis.OrbitarRessignificarDataUI;
  if(!ui){el('p','Consulta indisponível. Verifique as atualizações do Orbitar.',panel);return;}
  const bridge=state.ressignificarVault?getRessignificarBridge():null;
  const view=ui.mount(panel,{bridge,formatDate:regionalStamp,formatDay:regionalDate,duration,openCard:id=>openPrivateOrbital(id),openAction:()=>render('Ressignificar'),onPrint:()=>printDataReport(page,panel),onReopen:()=>render(page)});
  ressignificarDiaryClose=()=>view.dispose();return;
 }
 const relatedUI=globalThis.OrbitarRessignificarRelatedUI;
 let relatedView=null,printTarget=panel;
 {const bar=el('div',undefined,w);bar.className='report-print-toolbar';w.insertBefore(bar,panel);btn('Imprimir',bar,()=>{if(relatedView)relatedView.print();else printDataReport(page,printTarget);});}
 if(page==='Meu Dia'){renderMyDay(panel);return;}
 if(relatedUI?.supports(page)){
  const nav=el('div',undefined,panel);nav.className='actions rs-related-nav';nav.setAttribute('role','group');nav.setAttribute('aria-label','Consultas de '+page);
  const general=el('div',undefined,panel),privateHost=el('div',undefined,panel);privateHost.hidden=true;printTarget=general;
  const generalButton=btn('Geral',nav,()=>show('general')),privateButton=btn('Ressignificar',nav,()=>show('private'));
  function mark(privateMode){for(const [b,active] of [[generalButton,!privateMode],[privateButton,privateMode]]){b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}}
  function closeRelated(){if(relatedView){relatedView.dispose();relatedView=null;}privateHost.replaceChildren();privateHost.hidden=true;general.hidden=false;printTarget=general;mark(false);if(ressignificarDiaryClose===closeRelated)ressignificarDiaryClose=null;}
  function show(which){
   if(which==='general'){if(!relatedView)return;closeRelated();general.refreshRecords?.();return;}
   if(relatedView)return;general.hidden=true;privateHost.hidden=false;mark(true);printTarget=privateHost;
   const bridge=state.ressignificarVault?getRessignificarBridge():null;
   relatedView=relatedUI.mount(privateHost,{page,bridge,recordsProvider:()=>state.records,generalEnabled:()=>state.analytics?.enabled===true,formatDate:regionalStamp,formatDay:regionalDate,duration,weekOrder:regionalWeek,openAction:()=>render('Ressignificar'),openData:target=>render(target),onPrint:()=>printDataReport(page,privateHost)});
   ressignificarDiaryClose=closeRelated;
  }
  mark(false);renderGeneralDataPage(page,general);
  panel.refreshRecords=()=>{if(relatedView)relatedView.refresh();else general.refreshRecords?.();};
  return;
 }
 return renderGeneralDataPage(page,panel);
}
function renderGeneralDataPage(page,panel){
 const enabled=state.analytics?.enabled===true;
 if(enabled){
 const tabs=el('div',undefined,panel);tabs.className='actions data-view-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Perspectiva dos dados');
 const original=el('div',undefined,panel),temporal=el('div',undefined,panel);temporal.hidden=true;temporal.classList.add('report-temporal');
 let temporalReady=false;
 const recordsButton=btn('Registros',tabs,()=>show(false)),timeButton=btn('Tempo',tabs,()=>show(true));
 function mark(showTime){
  original.hidden=showTime;temporal.hidden=!showTime;
  for(const [button,selected] of [[recordsButton,!showTime],[timeButton,showTime]]){button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));}
 }
 function show(showTime){
  if(temporal.hidden===!showTime)return;
  mark(showTime);
  if(showTime){
   if(!temporalReady){renderTemporalData(page,temporal);temporalReady=true;}
   else temporal.refreshRecords?.();
  }
 }
 mark(false);
 panel.refreshRecords=()=>{if(typeof original.refreshRecords==='function')original.refreshRecords();else{original.replaceChildren();renderDataContent(page,original,state.analytics?.enabled===true);}if(!temporal.hidden&&temporalReady)temporal.refreshRecords?.();};
 panel.replaceChildren(tabs,original,temporal);return renderDataContent(page,original,enabled);
 }
 return renderDataContent(page,panel,enabled);
}
function refreshAnalyticsReports(){
 if(typeof current!=='undefined'&&menus.Dados.includes(current)){try{render(current);}catch{}}
}
function analyticsSettingsWindow(){
 const d=floatingWindow('analytics-settings-window','Análise');
 let body=d.querySelector('.analytics-settings-body');if(!body){body=el('div',undefined,d);body.className='floating-body analytics-settings-body';d.addEventListener('floating-restore',()=>renderAnalyticsSettings(body));}
 renderAnalyticsSettings(body);
}
function renderAnalyticsSettings(panel){
  panel.replaceChildren();const enabled=state.analytics?.enabled===true;
  el('h3','Controle pessoal',panel);
  el('p',enabled?'Análise pessoal ativa.':'Análise pessoal desativada.',panel);
  el('p','Análise voluntária, calculada neste dispositivo a partir dos registros. Selecione as categorias de coleta.',panel);
  const commit=patch=>{const old=state.analytics;state.analytics=validateAnalytics({...old,enabled:old?.enabled===true,...patch});if(!save(true)){state.analytics=old;return;}renderAnalyticsSettings(panel);refreshAnalyticsReports();};
  const toggle=btn(enabled?'Desativar':'Ativar',panel,()=>{if(!enabled&&!confirm('Ativar análise local dos registros existentes e a coleta conforme as preferências abaixo?'))return;commit({enabled:!enabled});});
  toggle.setAttribute('aria-pressed',String(enabled));
  for(const [key,label,description] of [['actions','Eventos de ações','Tipo de ação, alteração e horário; sem textos.'],['tools','Aberturas de ferramentas','Nome da ferramenta e horário; sem conteúdo ou resultados.']]){
   const row=el('div',undefined,panel),l=el('label',undefined,row),input=el('input',undefined,l);input.type='checkbox';input.checked=state.analytics?.collection?.[key]!==false;l.append(document.createTextNode(' '+label));el('p',description,row);input.onchange=()=>commit({collection:{...state.analytics?.collection,[key]:input.checked}});
  }
  el('p','Desativar não apaga os registros anteriores. Até 2.000 eventos recentes por categoria, sem coleta retroativa.',panel);
  el('p','O JSON geral inclui preferências e registros comuns sem criptografia. Cópias já exportadas não são apagadas. Ressignificar tem proteção e autorização independentes.',panel);
  el('p',String(state.analytics?.events?.length||0)+' eventos de ações armazenados · '+(state.analytics?.toolEvents?.length||0)+' aberturas de ferramentas.',panel);
  const controls=el('div',undefined,panel);controls.className='actions';btn('Gerenciamento',controls,managementSettingsWindow);
  btn('Apagar',controls,()=>{if(!confirm('Desativar a análise e apagar todos os dados analíticos, incluindo dimensões personalizadas, metas, reflexões e rascunhos? As ações originais e arquivos exportados serão preservados.'))return;commit({enabled:false,events:[],toolEvents:[],dimensions:[],goals:[],snapshots:[],reflections:[],reflectionDraft:null});});return;

}
function managementSettingsWindow(){
 const d=floatingWindow('analytics-management-window','Gerenciamento');
 let body=d.querySelector('.analytics-management-body');if(!body){body=el('div',undefined,d);body.className='floating-body analytics-management-body';d.addEventListener('floating-restore',()=>renderManagement(body));}
 renderManagement(body);
}
function renderDataContent(page,panel,enabled){
 if(page==='Correlações'){
  el('p','Associações descritivas entre registros do mesmo dia. Correlação não implica causalidade.',panel);
  if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período',controls);const select=el('select',undefined,controls);select.setAttribute('aria-label','Período das correlações');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
  const output=el('div',undefined,panel);
  function update(){output.replaceChildren();const rows=analyticsCorrelations(state.records,state.analytics,Number(select.value),Date.now());el('p','Dias completos com registros de ambas as variáveis; hoje não é incluído. Mínimo de 5 dias pareados, com variação em ambas as medidas. Dias sem registro não são zeros; a exclusão pode enviesar o resultado.',output);for(const r of rows){el('h3',r.title,output);el('p',r.r===null?`${r.n} dias pareados — dados insuficientes ou sem variação.`:`${r.n} dias pareados · coeficiente de Pearson: ${r.r.toFixed(2).replace('.',',')}`,output);}el('p','Valores próximos de +1 ou −1 indicam associação linear positiva ou negativa; próximos de zero indicam pouca associação linear. Não são provas de causalidade ou significância estatística.',output);el('p','Usa registros existentes, médias diárias de avaliações e metas e calendários atuais dos hábitos. Dias sem registro são omitidos; resultados podem refletir seleção de dias e registros excluídos.',output);el('p','Que outras circunstâncias podem explicar essas associações?',output);}
  select.onchange=()=>update();panel.refreshRecords=update;update();return;
 }
 if(page==='Descobertas'){
  el('p','Observações locais baseadas nos seus registros, não diagnósticos nem explicações causais.',panel);
  if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período',controls);const select=el('select',undefined,controls);select.setAttribute('aria-label','Período das descobertas');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
  const output=el('div',undefined,panel);
  function update(){output.replaceChildren();const period=Number(select.value),now=Date.now(),start=new Date(now);start.setDate(start.getDate()-period+1);el('p',regionalDate(start)+' a '+regionalDate(now)+' (hoje parcial).',output);const rows=analyticsDiscoveries(state.records,state.analytics,period,now);if(!rows.length)el('p','Ainda não há amostras suficientes para as regras de descoberta. Continue registrando apenas se desejar.',output);for(const r of rows){el('h3',r.title,output);el('p',r.evidence,output);el('p',r.limit,output);el('p',r.question,output);}el('p','A ausência de registros não indica ausência de atividade. Históricos de eventos podem estar incompletos (até 2.000 por grupo).',output);}
  select.onchange=()=>update();panel.refreshRecords=update;update();return;
 }
 if(page==='Relatórios'){renderReports(panel,enabled);return;}
 if(page==='Indicadores'){
  el('h3','Registro de eventos',panel);if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const events=state.analytics?.events||[];el('p',events.length+' eventos armazenados · últimos 20 abaixo.',panel);
  const labels={created:'Criação',deleted:'Exclusão',completed:'Conclusão',reopened:'Reabertura','habit-progress':'Alteração de progresso','focus-finished':'Foco encerrado'};
  for(const e of events.slice(-20).reverse())el('p',regionalStamp(e.at)+' · '+e.page+' · '+labels[e.kind],panel);
  if(!events.length)el('p','Nenhum evento registrado desde a ativação.',panel);return;
 }
 if(page==='Ferramentas'){
  el('p','Conheça a frequência de abertura das ferramentas. Aberturas não medem tempo de uso, resultados ou produtividade.',panel);
  if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período',controls);const select=el('select',undefined,controls);select.setAttribute('aria-label','Período das ferramentas');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
  const output=el('div',undefined,panel);
  function update(){output.replaceChildren();const rows=analyticsTools(state.analytics?.toolEvents||[],Number(select.value),Date.now());const total=rows.reduce((a,r)=>a+r.current,0),previous=rows.reduce((a,r)=>a+r.previous,0);
   el('p',total+' aberturas no período · '+previous+' no período anterior.',output);
   if(!total)el('p','Nenhuma abertura registrada neste período; isso não indica ausência de uso.',output);
   for(const r of rows){const row=el('div',undefined,output);row.className='data-bar';el('span',r.tool+' · '+r.current+' aberturas · '+r.activeDays+' dias · anterior: '+r.previous,row);const bar=el('progress',undefined,row);bar.max=Math.max(1,total);bar.value=r.current;bar.setAttribute('aria-label',r.tool+' — '+r.current+' aberturas');}
   if(state.periodizadora&&typeof OrbitarPeriodizadora!=='undefined'){const end=day(),start=OrbitarPeriodizadora.move(end,1-Number(select.value)),p=OrbitarPeriodizadora.summary(state.records,start,end);el('h4','Periodizadora · ocorrências preparadas',output);el('p',p.occurrences+' atividades · '+p.completed+' cumpridas · Programado: '+duration(p.plannedMs)+' · Realizado sem sobreposição: '+duration(p.actualMs),output);el('p','O período considera as datas das ocorrências preparadas, sem fabricar registros antigos.',output).className='muted';}
   el('p','Convite à reflexão: quais ferramentas ajudam você a organizar, aprender ou tomar decisões?',output);
   el('p','Histórico voluntário de até 2.000 aberturas, sem reconstrução retroativa. Reabrir pelo menu conta novamente; restaurar pela bandeja não conta. Períodos podem ter cobertura desigual.',output);
  }select.onchange=()=>update();panel.refreshRecords=update;update();return;
 }
 if(page==='Hábitos'){
  el('p','Observe frequência e regularidade dos registros, sem transformar pausas em falhas.',panel);
  if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período',controls);const select=el('select',undefined,controls);select.setAttribute('aria-label','Período dos hábitos');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
  const output=el('div',undefined,panel);const ratio=b=>b.recorded?Math.round(100*b.reached/b.recorded)+'%':'—';
  function update(){output.replaceChildren();const r=analyticsHabits(state.records,Number(select.value),Date.now()),c=r.current;
   const grid=el('div',undefined,output);grid.className='data-metrics';for(const [label,value] of [['Hábitos existentes',r.items.length],['Dias-hábito programados',c.planned],['Dias-hábito com registro',c.recorded],['Meta atingida',c.reached],['Dias congelados',c.frozen],['Meta atingida entre registros',ratio(c)],['Sem registro',c.planned-c.recorded],['Meta atingida no período anterior',ratio(r.previous)],...(r.items.some(h=>h.flexible)?[['Dia livre · dias com realização',c.freeActive],['Dia livre · dias com registro',c.freeRecorded],['Dia livre · dias congelados',c.freeFrozen]]:[])]){const cell=el('div',undefined,grid);el('span',label,cell);el('strong',String(value),cell);}
   el('h3','Por hábito',output);for(const h of r.items)el('p',h.name+' · '+({positive:'Positivar',negative:'Negativar',numeric:'Mirar'}[h.kind]||'')+' · '+(h.flexible?'Dia livre · '+h.freeTotal+' de total registrado · '+h.freeActive+' dia(s) com realização · '+h.freeFrozen+' pausas':h.reached+'/'+h.recorded+' registros com meta atingida · '+h.frozen+' pausas'),output);
   el('h3','Dias da semana',output);for(const i of regionalWeek()){const label=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][i],b=r.week[i],row=el('div',undefined,output);row.className='data-bar';el('span',label+' · '+b.reached+'/'+b.recorded+' registros'+(b.freeRecorded?' · Dia livre: '+b.freeActive+' dia(s) com realização':''),row);const bar=el('progress',undefined,row);bar.max=b.recorded||1;bar.value=b.reached;bar.setAttribute('aria-label',label+' — metas atingidas entre registros');}
   el('p',(c.recorded||c.freeRecorded)?'Em quais circunstâncias seus hábitos parecem mais fáceis de realizar?':'Ainda não há registros elegíveis neste período.',output);el('p','Estimativas usam os hábitos, metas e dias atuais, inclusive antes da criação (data de criação indisponível). Dias congelados são excluídos das proporções. Dia livre não entra nas taxas de metas: são contabilizados separadamente os dias com realização e o total de cada hábito. Progresso direto e lançamentos vinculados são somados. Ausência de registro não significa ausência de atividade. Hábitos excluídos não aparecem.',output);
  }select.onchange=()=>update();panel.refreshRecords=update;update();return;
 }
 if(page==='Tarefas'){
  el('p','Observe os registros de Fazer sem atribuir notas pessoais.',panel);
  if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período das conclusões',controls);
  const select=el('select',undefined,controls);select.setAttribute('aria-label','Período das conclusões');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
  const output=el('div',undefined,panel);
  function update(){output.replaceChildren();const r=analyticsTasks(state.records,state.analytics?.events||[],Number(select.value),Date.now());
   function metrics(title,items){el('h3',title,output);const grid=el('div',undefined,output);grid.className='data-metrics';for(const [label,value] of items){const cell=el('div',undefined,grid);el('span',label,cell);el('strong',String(value),cell);}}
   metrics('Situação atual',[['Tarefas existentes',r.total],['Concluídas',r.done],['Pendentes',r.pending],['Pendentes com data vencida',r.overdue]]);
   metrics('Conclusões de tarefas existentes no período',[['Concluídas',r.periodDone],['Período anterior',r.previousDone],['Até a data planejada',r.onTime],['Após a data planejada',r.late],['Sem data planejada',r.undated],['Proporção no prazo',r.onTime+r.late?Math.round(100*r.onTime/(r.onTime+r.late))+'%':'—']]);
   const tasks=state.records.filter(x=>x.page==='Fazer'), T=OrbitarTemporal;const actual=x=>T.taskTime(x,state.records.filter(y=>y.link===x.id),Date.now());metrics('Tempo das tarefas existentes (total histórico)',[['Tempo consolidado',duration(T.summarize(T.sessions(state.records).filter(x=>x.action==='Fazer'||tasks.some(t=>t.id===x.link))).totalMs)],['Tarefas com tempo registrado',tasks.filter(x=>actual(x)>0).length],['Concluídas com tempo registrado',tasks.filter(x=>x.completedAt&&actual(x)>0).length]]);
   el('h3','Prioridades atuais',output);for(const [label,k] of [['Normal','normal'],['Urgente','urgent'],['Destaque do dia','highlight'],['Não informada','other']]){const row=el('div',undefined,output);row.className='data-bar';el('span',label+' · '+r.priorities[k].done+'/'+r.priorities[k].total,row);const bar=el('progress',undefined,row);bar.max=r.priorities[k].total||1;bar.value=r.priorities[k].done;bar.setAttribute('aria-label',label+' — concluídas de existentes');}
   metrics('Eventos registrados no período',[['Criações',r.events.created],['Conclusões',r.events.completed],['Reaberturas',r.events.reopened],['Exclusões',r.events.deleted]]);
   el('p',r.overdue?'Há tarefas pendentes com data vencida. As datas ainda refletem suas prioridades?':'Nenhuma tarefa pendente com data vencida nos registros atuais.',output);
   el('p','As datas e prioridades são as atuais, não as originais. Tarefas excluídas ou reabertas não entram nas conclusões de registros existentes. Eventos podem contar a mesma tarefa mais de uma vez; cobertura limitada a 2.000 eventos, sem coleta retroativa. Ausência de registros não significa ausência de atividade.',output);
  }
  select.onchange=()=>update();panel.refreshRecords=update;update();return;
 }
 if(page==='Ritmos'){
  el('p','Observe quando as ações são registradas, sem confundir registros com tempo de trabalho.',panel);
  if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período dos eventos',controls);
  const select=el('select',undefined,controls);select.setAttribute('aria-label','Período dos eventos');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
  const output=el('div',undefined,panel);
  function update(){output.replaceChildren();const r=analyticsTemporal(state.analytics?.events||[],Number(select.value),Date.now());
   const end=new Date();const start=new Date(end);start.setHours(0,0,0,0);start.setDate(start.getDate()-Number(select.value)+1);el('p','Descanso programado registrado: '+duration(OrbitarTemporal.restStats(state.records,+start,+end).ms)+' · não contabilizado como trabalho.',output);
   el('p',r.total+' eventos em '+r.activeDays+' dias com registros; '+r.previous+' eventos no período anterior.',output);
   if(!r.total){el('p','Nenhum evento registrado neste período. Isso não significa ausência de atividade.',output);return;}
   function bars(title,labels,values){el('h3',title,output);for(let i=0;i<labels.length;i++){const row=el('div',undefined,output);row.className='data-bar';el('span',labels[i]+' · '+values[i],row);const bar=el('progress',undefined,row);bar.max=r.total;bar.value=values[i];bar.setAttribute('aria-label',labels[i]+' — '+values[i]+' eventos');}}
   bars('Faixas horárias',['Madrugada (00–05h)','Manhã (06–11h)','Tarde (12–17h)','Noite (18–23h)'],r.bands);
   bars('Dias da semana',['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'],r.weekdays);
   bars('Eventos por hora',r.hours.map((_,i)=>String(i).padStart(2,'0')+'h'),r.hours);
   el('p','Convite à reflexão: os horários em que você registra ações correspondem aos momentos em que prefere realizá-las?',output);
   el('p','Horários locais do dispositivo na consulta; eventos representam o momento do registro, não necessariamente da atividade. Contagens por dia da semana não são ajustadas pelo número de ocorrências de cada dia. Hoje pode estar incompleto. Histórico limitado a 2.000 eventos, sem coleta retroativa; comparações podem ter cobertura desigual.',output);
  }
  select.onchange=()=>update();panel.refreshRecords=update;update();return;
 }
 if(page==='Panorama'){
  el('p','Conhecer-se para evoluir. Uma visão inicial dos registros existentes, sem notas de desempenho pessoal.',panel);
  if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
  const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período dos eventos',controls);
  const select=el('select',undefined,controls);select.setAttribute('aria-label','Período dos eventos');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics?.period||30);
  const output=el('div',undefined,panel);
  function update(){output.replaceChildren();const summary=analyticsSummary(state.records), report=analyticsPanorama(state.analytics?.events||[],Number(select.value),Date.now());
   el('h3','Atividade registrada no período',output);const grid=el('div',undefined,output);grid.className='data-metrics';
   for(const [label,value] of [['Eventos registrados',report.total],['Dias com registros',report.activeDays],['Conclusões de tarefas',report.completed],['Focos encerrados',report.focus]]){const cell=el('div',undefined,grid);el('span',label,cell);el('strong',report.total?String(value):'—',cell);}
   el('p',report.total?'Comparação: '+report.previous+' eventos no período anterior. A cobertura pode ser incompleta.':'Nenhum evento registrado neste período. Isso não significa ausência de atividade.',output);
   if(report.total){el('h3','Distribuição dos eventos por ação',output);for(const [label,value] of Object.entries(report.counts)){const row=el('div',undefined,output);row.className='data-bar';el('span',label+' · '+value,row);const bar=el('progress',undefined,row);bar.max=report.total;bar.value=value;bar.setAttribute('aria-label',label+' — '+value+' eventos');}}
   el('h3','Registros existentes · todos os períodos',output);const all=el('div',undefined,output);all.className='data-metrics';for(const [label,value] of [['Total de registros',summary.total],['Tarefas concluídas',summary.completed],...Object.entries(summary.counts)]){const cell=el('div',undefined,all);el('span',label,cell);el('strong',String(value),cell);}
   el('p','Eventos não equivalem a realizações únicas. O histórico é limitado a 2.000 eventos e não é retroativo. Registros existentes excluídos não são contabilizados. Nenhuma conclusão sobre bem-estar é inferida.',output);
  }
  select.onchange=()=>update();panel.refreshRecords=update;update();return;
 }
 const planned={'Descobertas':'Descobertas fundamentadas sobre seus registros.','Indicadores':'Métricas e tendências pessoais.','Ritmos':'Ritmos e distribuição das atividades.','Correlações':'Associações entre registros, sem inferir causalidade.','Evolução':'Acompanhamento de objetivos pessoais.','Relatórios':'Sínteses periódicas.','Gerenciamento':'Controle e integridade dos conteúdos.'};
 el('p',planned[page]||'',panel);el('p','Em desenvolvimento — esta seção ainda não realiza análises.',panel);btn('Voltar',panel,()=>render('Panorama'));
}
function historyView(){const d=$('dialog');d.replaceChildren();el('h2','Histórico',d);dailyPanel(d);const rows=state.records.filter(r=>!activeTag||(r.tagIds||[]).includes(activeTag));for(const r of rows){const t=r.finished||r.when||r.completedAt;el('p',r.page+' · '+r.name+(t?' · '+regionalStamp(t):r.date?' · '+regionalDate(r.date):''),d)}btn('Fechar',d,()=>d.close());d.showModal()}
function linkedMinutes(id){return state.records.filter(x=>x.page==='Lançar'&&x.link===id).reduce((a,x)=>a+x.minutes,0)}

// Converter somente após confirmação no formulário de destino.
function triage(r){const d=$('dialog');d.replaceChildren();el('h2','Triar — '+r.name,d);const target=choice(d,'Destino',[['Fazer','Fazer'],['Habituar','Habituar'],['Agendar','Agendar']]);btn('Converter',d,()=>{const p=target.value;d.close();const draft={name:r.name,note:r.note,tagIds:r.tagIds};if(p==='Agendar')extendedEditor(p,draft,r);else editor(p,draft,r)});btn('Cancelar',d,()=>d.close());d.showModal()}
function archiveGroups(records){const groups=new Map();for(const r of records){if(r.archived!==true)continue;if(!groups.has(r.page))groups.set(r.page,[]);groups.get(r.page).push(r)}return groups;}
function archiveView(){render('Arquivo')}
function renderArchive(w){el('p','Conteúdos arquivados por ação. Restaurar devolve o registro à origem.',w);const groups=archiveGroups(state.records);if(!groups.size){el('p','Nenhum conteúdo arquivado.',w);return}for(const [page,rows] of groups){const drawer=el('details',undefined,w);drawer.className='panel archive-drawer';el('summary',page+' ('+rows.length+')',drawer);const syncBatch=renderCardBatchControls(drawer,()=>drawer.children,'fichas arquivadas de '+page);for(const r of rows){const a=el('article',undefined,drawer);a.classList.add('action-card');a.dataset.action=r.page;renderRecordHeading(a,r);if(r.note)el('p',r.note,a);el('p',(r.tagIds||[]).map(id=>state.tags.find(t=>t.id===id)?.name).filter(Boolean).join(' · '),a);btn('Restaurar',a,()=>commit({...r,archived:false}));if(['Capturar','Agendar','Lançar','Avaliar'].includes(page))btn('Editar',a,()=>extendedEditor(page,r));}syncBatch();}}

function launchComplement(r){actualDialog('Complementar',(start,end)=>{const fresh=state.records.find(x=>x.id===r.id);if(!fresh||fresh.launchTimer)throw Error('Resolva a sessão anterior primeiro.');return commit(OrbitarTemporal.launchComplete(fresh,crypto.randomUUID(),[[start,end]],'manual',Date.now()))},{context:r.name})}
function launchControls(a,r){const T=OrbitarTemporal,t=r.launchTimer;if(t){const legacy=el('div',undefined,a);legacy.className='launch-execution';el('span','Sessão anterior em aberto',legacy);btn('Concluir',legacy,()=>{try{if(confirm('Confirma o tempo efetivamente dedicado?'))commit(T.launchComplete(r,crypto.randomUUID(),T.transition(t,'complete',Date.now()).intervals,'clock',Date.now()))}catch(e){alert(e.message)}});btn('Cancelar',legacy,()=>{if(confirm('Descartar sessão sem XP?'))commit({...r,launchTimer:null})})}}
function launchHistoryView(r,target=null){
 const L=globalThis.OrbitarRessignificarLinks;
 const intervals=OrbitarTemporal.launchHistory(r).flatMap(x=>x.intervals.map(([a,b])=>({a,b,method:x.method,id:L?.launchInterval(x.id,a,b)}))).sort((x,y)=>y.a-x.a);
 const found=target?intervals.findIndex(x=>x.id===target):-1;if(target&&found<0)return false;
 const d=$('dialog');d.replaceChildren();el('h2','Histórico',d);
 let page=found>=0?Math.floor(found/2):0;const h=el('div',undefined,d);h.className='launch-history';
 function draw(){h.replaceChildren();for(const {a,b,method,id} of intervals.slice(page*2,page*2+2)){
  const p=el('p',regionalStamp(a)+' → '+regionalStamp(b)+' · '+duration(b-a)+' · '+(method==='clock'?'Cronômetro':'Manual'),h);
  if(target&&id===target){p.className='history-selected';p.setAttribute('aria-current','true');}
 }
 if(!intervals.length)el('p','Nenhuma sessão registrada.',h);
 btn('Anterior',h,()=>{page--;draw()}).disabled=page===0;btn('Próximo',h,()=>{page++;draw()}).disabled=(page+1)*2>=intervals.length;}
 draw();btn('Fechar',d,()=>d.close());d.showModal();return true;
}
function eventHistoryView(r,target=null){
 const L=globalThis.OrbitarRessignificarLinks,history=OrbitarTemporal.eventHistory(r).slice().reverse();
 const intervals=history.flatMap(x=>x.intervals.length?x.intervals.map(([a,b])=>({a,b,occurrence:x.occurrence,id:L?.eventInterval(x.occurrence,a,b)})):[{occurrence:x.occurrence,confirmedAt:x.confirmedAt,id:L?.eventConfirmation(x.occurrence,x.confirmedAt)}]);
 const found=target?intervals.findIndex(x=>x.id===target):-1;if(target&&found<0)return false;
 const d=$('dialog');d.replaceChildren();el('h2','Histórico',d);const host=el('div',undefined,d);host.className='launch-history';
 let page=found>=0?Math.floor(found/2):0;
 function draw(){host.replaceChildren();for(const {a,b,occurrence,confirmedAt,id} of intervals.slice(page*2,page*2+2)){
  const heading=el('p','Ocorrência: '+regionalStamp(occurrence),host);
  const line=el('p',confirmedAt!=null?'Presença confirmada em '+regionalStamp(confirmedAt)+' · Sem duração':regionalStamp(a)+' → '+regionalStamp(b)+' · '+duration(b-a),host);
  if(target&&id===target){heading.className='history-selected';line.className='history-selected';line.setAttribute('aria-current','true');}
 }
 if(!intervals.length)el('p','Nenhuma ocorrência registrada.',host);
 const nav=el('div',undefined,host);btn('Anterior',nav,()=>{page--;draw()}).disabled=page===0;btn('Próximo',nav,()=>{page++;draw()}).disabled=(page+1)*2>=intervals.length;}
 draw();btn('Fechar',d,()=>d.close());d.showModal();return true;
}
function extendedPage(page,w){btn('+ '+({Agendar:'Novo acontecimento',Lançar:'Novo lançamento',Capturar:'Capturar ideia',Avaliar:'Nova revisão'}[page]),w,()=>extendedEditor(page));if(page==='Agendar')btn('Permitir notificações',w,async()=>{if(!('Notification'in window)){alert('Notificações indisponíveis.');return}try{$('status').textContent='Notificações: '+await Notification.requestPermission()}catch(e){$('status').textContent='Não foi possível solicitar permissão.'}});if(page==='Capturar')btn('Arquivo',w,archiveView);if(page==='Avaliar'){dailyPanel(w);const k=day();const tasks=state.records.filter(x=>x.page==='Fazer'&&x.date===k);const focus=state.records.filter(x=>x.page==='Focar'&&day(x.finished)===k).reduce((a,x)=>a+x.elapsed,0);const logs=state.records.filter(x=>x.page==='Lançar'&&day(x.when)===k);el('p','Hoje: '+tasks.length+' tarefas agendadas · '+duration(focus)+' de foco · '+logs.length+' lançamentos',w)}
 let rows=recordsFor(page);if(page==='Capturar')rows=rows.filter(x=>!x.archived||x.id===orbitalControlId);if(page==='Agendar')rows.sort((a,b)=>occurrence(a)-occurrence(b));const syncBatch=renderCardBatchControls(w,()=>w.children,'fichas de '+page);if(!rows.length)el('p','Nenhum registro nesta visualização.',w).className='muted';for(const r of rows){const a=el('article',undefined,w);markOrbitalControl(a,r);a.classList.add('action-card');a.dataset.action=r.page;renderRecordHeading(a,r);el('p',(r.tagIds||[]).map(id=>state.tags.find(t=>t.id===id)?.name).filter(Boolean).join(' · '),a).className='muted';if(page==='Agendar'){const T=OrbitarTemporal, now=Date.now(), history=T.eventHistory(r), timer=r.eventTimer;const metrics=el('div',undefined,a);metrics.className='event-metrics';for(const [label,value] of [['Realizado',duration(history.reduce((n,x)=>n+x.intervals.reduce((m,[a,b])=>m+b-a,0),0))],['Cumpridas',String(history.length)]]){const cell=el('div',undefined,metrics);el('span',label,cell);el('strong',value,cell)}const entry=el('div',undefined,a);entry.className='event-entry';const done=field(entry,'Ocorrência','datetime-local',localDateTime(timer?.occurrence??(orbitalControlId===r.id?occurrence(r,+new Date(orbitalControlDate+'T00:00:00')):r.when)));done.disabled=!!timer;trackRecordView(done,'event-occurrence:'+r.id,!!timer);const apply=fn=>{try{commit(fn())}catch(e){alert(e.message)}};const selected=()=>{recordViewChoices.set('event-occurrence:'+r.id,done.value);const t=new Date(done.value).getTime();if(!Number.isFinite(t)||t<r.when||t>Date.now()||occurrence(r,t)!==t)throw Error('Selecione uma ocorrência válida já iniciada.');return t};const execution=el('div',undefined,a);execution.className='event-execution';if(!timer){btn('Registrar',execution,()=>{try{const occurrenceKey=selected();actualDialog('Registrar compromisso',(start,end)=>{const fresh=state.records.find(x=>x.id===r.id);if(!fresh||fresh.eventTimer)throw Error('Conclua ou cancele a sessão anterior.');if(occurrence(fresh,occurrenceKey)!==occurrenceKey)throw Error('Ocorrência alterada.');return commit(T.eventComplete(fresh,occurrenceKey,[[start,end]],'manual',Date.now()))},{context:r.name+' · '+regionalStamp(occurrenceKey)})}catch(e){alert(e.message)}});btn('Concluir',execution,()=>apply(()=>{const fresh=state.records.find(x=>x.id===r.id);if(!fresh||fresh.eventTimer)throw Error('Conclua ou cancele a sessão anterior.');const key=selected();if(occurrence(fresh,key)!==key)throw Error('Ocorrência alterada.');return T.eventComplete(fresh,key,[],'confirmed',Date.now())})).title='Confirmar presença sem registrar duração';btn('Iniciar',execution,()=>apply(()=>({...r,eventTimer:{...T.transition(T.timer('Agendar',r.id),'start',Date.now()),occurrence:selected()}})));}else{const live=el('p','',execution);live.className='live-clock';live.dataset.elapsed=timer.intervals.reduce((n,[a,b])=>n+b-a,0);live.dataset.start=timer.started||0;btn(timer.status==='running'?'Pausar':'Retomar',execution,()=>apply(()=>({...r,eventTimer:T.transition(timer,timer.status==='running'?'pause':'start',Date.now())})));btn('Concluir',execution,()=>{if(confirm('Confirma o tempo efetivamente dedicado?'))apply(()=>T.eventComplete(r,timer.occurrence,T.transition(timer,'complete',Date.now()).intervals,'clock',Date.now()))});btn('Cancelar',execution,()=>{if(confirm('Descartar sessão sem XP?'))commit({...r,eventTimer:null})});}const info=el('div',undefined,a);info.className='event-info';el('h4','Ocorrência',info);const n=el('p','',info);n.dataset.event=r.id;if(Number.isFinite(r.eventEnd)&&r.eventEnd>r.when){const end=el('p','',info);end.dataset.eventEnd=r.id;}el('p','Recorrência: '+(r.periodOrigin?'Periodizadora':({none:'Único',daily:'Diária',weekly:'Semanal',monthly:'Mensal'}[r.repeat]))+' · '+(r.alert==null?'Sem alerta':r.alert+' min antes'),info)}if(page==='Agendar')btn('Histórico',a,()=>eventHistoryView(r));if(page==='Lançar')launchControls(a,r);if(page==='Lançar'){const info=el('div',undefined,a);info.className='launch-info';el('h4','Registro',info);for(const [label,value] of [['Ocorrência original',regionalStamp(r.when)],['Tempo total',duration(r.minutes*60000)],['Vínculo',state.records.find(x=>x.id===r.link)?.name||'Sem vínculo'],['Hábito',launchHabitDescription(r,state.records)],['Nota',r.note||'']]){if(!value)continue;const line=el('p',undefined,info);el('span',label,line);el('strong',value,line)}}if(page==='Capturar'){captureStatusControl(a,r);const info=el('div',undefined,a);info.className='review-info';el('h4','Detalhes',info);el('p',r.note||'Sem detalhes',info);if(r.capturedAt)el('p',regionalStamp(r.capturedAt),info).className='muted';}if(page==='Avaliar'){if(Number.isSafeInteger(r.reviewedAt)&&r.reviewedAt>0)el('p','Registro: '+regionalStamp(r.reviewedAt),a).className='muted';const metrics=el('div',undefined,a);metrics.className='review-metrics';for(const [label,value] of [['Dia',regionalDate(r.date)],['Energia',r.energy+'/5'],['Humor',r.mood+'/5']]){const cell=el('div',undefined,metrics);el('span',label,cell);el('strong',value,cell)}const info=el('div',undefined,a);info.className='review-info';for(const [label,value] of [['Aprendizados',r.lessons],['Vitórias',r.wins],['Melhorias',r.improve]])if(value){el('h4',label,info);el('p',value,info)}}const manage=['Capturar','Avaliar','Lançar'].includes(page)?el('div',undefined,a):a;if(manage!==a)manage.className='review-manage';if(page==='Capturar'){if(!r.archived)btn('Triar',manage,()=>triage(r));btn(r.archived?'Restaurar':'Arquivar',manage,()=>commit({...r,archived:!r.archived}))}if(page==='Lançar'){btn('Complementar',manage,()=>launchComplement(r)).disabled=!!r.launchTimer;btn('Histórico',manage,()=>launchHistoryView(r))}btn('Editar',manage,()=>extendedEditor(page,r));btn('Etiquetar',manage,()=>quickTags(r));btn(page==='Capturar'?'Descartar':'Excluir',manage,()=>removeRecord(r))}syncBatch();agendaTick()}
// Backup portátil: restauração integral, nunca mesclagem silenciosa.
function validateMapear(v){
 if(v==null)return null;
 const fail=()=>{throw Error('Mapas mentais inválidos.');};
 const id=x=>typeof x==='string'&&/^[\w-]{1,40}$/.test(x);
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 if(!Array.isArray(v.maps)||!v.maps.length)return fail();
 const mids=new Set();
 for(const m of v.maps){if(!m||!id(m.id)||mids.has(m.id)||typeof m.name!=='string'||m.name.length>80||!Array.isArray(m.nodes)||!Array.isArray(m.edges))return fail();mids.add(m.id);const ns=new Set(),es=new Set(),pairs=new Set();
 for(const n of m.nodes){if(!n||!id(n.id)||ns.has(n.id)||![n.x,n.y,n.w].every(finite)||n.w<80||n.w>520||typeof n.text!=='string'||n.text.length>5000||!Number.isInteger(n.c)||n.c<0||n.c>6)return fail();ns.add(n.id);}
 for(const e of m.edges){if(!e||!id(e.id)||es.has(e.id)||!ns.has(e.from)||!ns.has(e.to)||e.from===e.to)return fail();const k=[e.from,e.to].sort().join('|');if(pairs.has(k))return fail();pairs.add(k);es.add(e.id);}
 if(m.titleDraft!==undefined&&(typeof m.titleDraft!=='string'||m.titleDraft.length>80))return fail();
 if(m.nodeDraft!==undefined&&(!m.nodeDraft||!ns.has(m.nodeDraft.id)||typeof m.nodeDraft.text!=='string'||m.nodeDraft.text.length>5000||typeof m.nodeDraft.fresh!=='boolean'))return fail();
 if(m.view!=null&&(![m.view.x,m.view.y,m.view.k].every(finite)||m.view.k<.2||m.view.k>3))return fail();}
 if(v.multiMode!==undefined&&typeof v.multiMode!=='boolean')return fail();
 if(v.pdfPrefs!==undefined){const p=v.pdfPrefs;if(!p||!['A4','A3','A5','Carta','mapa'].includes(p.paper)||!['auto','landscape','portrait'].includes(p.orientation)||![p.title,p.date,p.theme].every(x=>typeof x==='boolean'))return fail();}
 if(!mids.has(v.cur))return fail();return JSON.parse(JSON.stringify(v));
}
function validateOrcadora(v){
 if(v==null)return {current:'initial',budgets:[{id:'initial',name:'Meu orçamento',items:[]}]};
 const fail=()=>{throw Error('Orçamentos inválidos.');};
 if(!Array.isArray(v.budgets)||!v.budgets.length||v.budgets.length>100)return fail();
 const ids=new Set();for(const b of v.budgets){if(!b||typeof b.id!=='string'||!b.id||b.id.length>80||ids.has(b.id)||typeof b.name!=='string'||!b.name.trim()||b.name.length>80||!Array.isArray(b.items)||b.items.length>1000)return fail();ids.add(b.id);if(b.commercial!==undefined){if(!b.commercial||typeof b.commercial!=='object'||Array.isArray(b.commercial))return fail();for(const [k,max] of Object.entries({supplier:120,payment:160,delivery:100,warranty:100,notes:300})){if(typeof b.commercial[k]!=='string'||b.commercial[k].length>max)return fail();}}if(b.finance!==undefined){const f=b.finance;if(!f||!['percent','fixed'].includes(f.discountType))return fail();for(const k of ['discount','freight','fees','extra','limit','realized']){const n=f[k];if((k==='limit'||k==='realized')&&n===null)continue;if(!Number.isSafeInteger(n)||n<0||n>(k==='discount'&&f.discountType==='percent'?10000:1000000000000))return fail();}}for(const x of b.items){if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>120||!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>10000000||!Number.isInteger(x.price)||x.price<0||x.price>100000000||(x.category!==undefined&&(typeof x.category!=='string'||x.category.length>60)))return fail();}}
 for(const b of v.budgets){if(b.drafts===undefined)continue;const d=b.drafts;if(!d||typeof d!=='object'||Array.isArray(d))return fail();for(const [group,limits] of Object.entries({item:{name:120,category:60,q:4096,p:4096},finance:{discount:4096,freight:4096,fees:4096,extra:4096,limit:4096,realized:4096,discountType:7},commercial:{supplier:120,payment:160,delivery:100,warranty:100,notes:300}})){if(d[group]===undefined)continue;const r=d[group];if(!r||typeof r!=='object'||Array.isArray(r))return fail();for(const [k,max] of Object.entries(limits))if(typeof r[k]!=='string'||r[k].length>max)return fail();if(group==='item'&&(!Number.isInteger(r.editing)||r.editing< -1||r.editing>=b.items.length))return fail();if(group==='finance'&&!['percent','fixed'].includes(r.discountType))return fail();}}
 if(!ids.has(v.current))return fail();return JSON.parse(JSON.stringify(v));
}
function validateCronografadora(v){
 if(v==null)return {current:'initial',projects:[{id:'initial',name:'Meu cronograma',items:[]}]};
 const fail=()=>{throw Error('Cronogramas inválidos.');};
 if(!Array.isArray(v.projects)||!v.projects.length||v.projects.length>100)return fail();
 const ids=new Set();for(const p of v.projects){if(!p||typeof p.id!=='string'||!p.id||p.id.length>80||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!Array.isArray(p.items)||p.items.length>1000)return fail();ids.add(p.id);for(const x of p.items){if(!x||typeof x.name!=='string'||typeof x.progress!=='number')return fail();OrbitarCronografadora.stage(x);}}
 if(!ids.has(v.current))return fail();return {...v,projects:v.projects.map(p=>({...p,items:OrbitarCronografadora.organize(p.items),draft:OrbitarCronografadora.draft(p.draft)}))};
}
function portableKeys(){return ["orbitar-calculator-v1", "orbitar-datacalc-draft", "orbitar-datacalc-history", "orbitar-datacalc-work", "orbitar-datacalc-geometry", "orbitar-mapear-geometry", "orbitar-orcadora-geometry", "orbitar-cronografadora-geometry", "orbitar-memo-geometry", "orbitar-memo-study", "orbitar-conversora-geometry", "orbitar.orbitWindow.v1"];}
function portablePrefs(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Preferências inválidas.');const out={};for(const k of portableKeys()){if(!Object.hasOwn(raw,k))continue;const v=raw[k];if(v!==null&&(typeof v!=='object'||Array.isArray(v)||JSON.stringify(v).length>2000000))throw Error('Preferência inválida: '+k);out[k]=v;}return out;}
function collectPrefs(){const out={};for(const k of portableKeys()){const raw=localStorage.getItem(k);out[k]=raw===null?null:JSON.parse(raw);}return portablePrefs(out);}
function validateDimensions(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>12||(value.length>0&&value.length<3))throw Error('Dimensões inválidas.');
 const seen=new Set();return value.map(d=>{if(!d||typeof d.name!=='string'||!d.name.trim()||d.name.trim().length>40||seen.has(d.name.trim().toLocaleLowerCase('pt-BR'))||!(d.score===null||Number.isInteger(d.score)&&d.score>=0&&d.score<=10))throw Error('Dimensão inválida.');const name=d.name.trim();seen.add(name.toLocaleLowerCase('pt-BR'));return {name,score:d.score};});
}
function wheelPoints(rows){return rows.map((d,i)=>{const a=2*Math.PI*i/rows.length-Math.PI/2;return [120+Math.cos(a)*90*(d.score??0)/10,120+Math.sin(a)*90*(d.score??0)/10];});}
function renderDimensions(panel,enabled,offset=0){
 panel.replaceChildren();
 el('h3','Roda da Vida',panel);el('p','Avalie voluntariamente sua satisfação em cada dimensão, de 0 a 10. Sem avaliação não significa zero. Não há nota ideal nem média obrigatória.',panel);
 if(!enabled){el('p','Ative a análise pessoal em Configurações > Análise para usar a roda.',panel);btn('Análise',panel,analyticsSettingsWindow);return;}
 const defaults=['Saúde','Relacionamentos','Família','Trabalho','Finanças','Aprendizado','Lazer','Propósito'].map(name=>({name,score:null}));
 let rows=state.analytics.dimensions?.length?state.analytics.dimensions.map(d=>({...d})):defaults;
 const stamp=JSON.stringify(state.analytics?.dimensions||[]);
 function commit(next){if(state.analytics?.enabled!==true||JSON.stringify(state.analytics?.dimensions||[])!==stamp){renderDimensions(panel,state.analytics?.enabled===true,offset);return false;}const old=state.analytics;try{state.analytics={...old,dimensions:validateDimensions(next)};if(save()){renderDimensions(panel,true,offset);refreshAnalyticsReports();return true;}}catch(e){alert(e.message);}state.analytics=old;return false;}
 const chart=document.createElementNS('http://www.w3.org/2000/svg','svg');chart.setAttribute('viewBox','0 0 240 240');chart.setAttribute('role','img');chart.setAttribute('aria-label','Roda da Vida: '+rows.map(d=>d.name+': '+(d.score??'sem avaliação')).join(', '));chart.style.cssText='width:100%;max-width:min(180px,20vh);display:block;margin:auto';panel.append(chart);
 function shape(tag,attrs){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);chart.append(n);return n;}
 for(const r of [18,36,54,72,90])shape('circle',{cx:120,cy:120,r,fill:'none',stroke:'var(--line)'});
 const outer=wheelPoints(rows.map(d=>({...d,score:10}))),points=wheelPoints(rows);
 outer.forEach(([x,y],i)=>{shape('line',{x1:120,y1:120,x2:x,y2:y,stroke:'var(--line)'});const t=shape('text',{x:120+(x-120)*1.17,y:124+(y-120)*1.17,'text-anchor':'middle',fill:'currentColor','font-size':10});t.textContent=i+1;});
 if(rows.length>=3&&rows.every(d=>d.score!==null))shape('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:'var(--accent)','fill-opacity':.22,stroke:'var(--accent)','stroke-width':2});
 points.forEach(([x,y],i)=>{if(rows[i].score!==null)shape('circle',{cx:x,cy:y,r:4,fill:'var(--accent)'});});
 offset=Math.max(0,Math.min(offset,Math.ceil(rows.length/3)-1));
 rows.slice(offset*3,offset*3+3).forEach((d,j)=>{const i=offset*3+j;const line=el('div',undefined,panel);line.className='data-period';const label=el('label',String(i+1)+'. '+d.name,line);const select=el('select',undefined,line);select.id='dimension-score-'+i;label.htmlFor=select.id;for(const n of [null,0,1,2,3,4,5,6,7,8,9,10]){const o=el('option',n===null?'Sem avaliação':String(n),select);o.value=n===null?'':String(n);}select.value=d.score===null?'':String(d.score);select.onchange=()=>{if(!commit(rows.map((v,j)=>j===i?{...v,score:select.value===''?null:Number(select.value)}:v)))select.value=d.score??'';};btn('Renomear',line,()=>{const name=prompt('Nome da dimensão',d.name);if(name!==null)commit(rows.map((v,j)=>j===i?{...v,name}:v));});if(rows.length>3)btn('Excluir',line,()=>{if(confirm('Excluir esta dimensão e sua avaliação?'))commit(rows.filter((_,j)=>j!==i));});});
 if(rows.length<12)btn('Adicionar',panel,()=>{const name=prompt('Nome da dimensão');if(name!==null)commit([...rows,{name,score:null}]);});
 btn('Limpar',panel,()=>{if(confirm('Limpar todas as avaliações, preservando os nomes?'))commit(rows.map(d=>({...d,score:null})));});
 toolPager(panel,offset,Math.ceil(rows.length/3),i=>renderDimensions(panel,enabled,i));
}
function validateGoals(v=[]){
 if(!Array.isArray(v)||v.length>100)throw Error('Metas inválidas.');
 return v.map(g=>{if(!g||typeof g.name!=='string'||!g.name.trim()||g.name.trim().length>160||!Number.isInteger(g.progress)||g.progress<0||g.progress>100)throw Error('Meta inválida.');return {name:g.name.trim(),progress:g.progress};});
}
function validateSnapshots(v=[]){
 if(!Array.isArray(v)||v.length>365)throw Error('Histórico de dimensões inválido.');
 return v.map(x=>{if(!x||!Number.isSafeInteger(x.at)||x.at<0||x.at>8640000000000000)throw Error('Data inválida.');return {at:x.at,dimensions:validateDimensions(x.dimensions)};});
}
function dimensionChanges(previous,current){return current.filter(d=>d.score!==null).flatMap(d=>{const p=previous.find(x=>x.name===d.name&&x.score!==null);return p?[{name:d.name,previous:p.score,current:d.score,delta:d.score-p.score}]:[];});}
// Manual legacy goals and dimension snapshots live in a tool, not in analytical pages.
function toolPager(panel,index,count,show){
 if(count<=1)return;
 const nav=el('div',undefined,panel);nav.className='reflection-pagination';
 btn('Anterior',nav,()=>show(index-1)).disabled=index===0;
 el('span',(index+1)+' / '+count,nav);
 btn('Próximo',nav,()=>show(index+1)).disabled=index>=count-1;
}
function openMetas(initial='goals'){
 const d=floatingWindow('metas-window','Metas');
 let body=d.querySelector('.metas-tool');if(!body){body=el('div',undefined,d);body.className='floating-body metas-tool';d.addEventListener('floating-restore',()=>d.refreshMetas?.());}
 let mode=initial;
 function draw(){body.replaceChildren();const tabs=el('div',undefined,body);tabs.className='actions';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Metas e dimensões');
  for(const [id,label] of [['goals','Metas'],['dimensions','Dimensões'],['history','Histórico']]){const b=btn(label,tabs,()=>{mode=id;draw();});b.classList.toggle('active',id===mode);b.setAttribute('aria-pressed',String(id===mode));}
  const content=el('div',undefined,body);content.className='metas-content';const enabled=state.analytics?.enabled===true;
  if(mode==='dimensions')renderDimensions(content,enabled);else renderEvolution(content,enabled,mode);
 }
 d.refreshMetas=draw;draw();
}
function renderEvolution(panel,enabled,mode='goals',offset=0){
 panel.replaceChildren();
 if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,analyticsSettingsWindow);return;}
 const goals=state.analytics.goals||[],snapshots=state.analytics.snapshots||[],current=state.analytics.dimensions||[];
 const stamp=JSON.stringify([goals,snapshots,current]);
 function commit(patch){
  const latest=state.analytics;
  if(latest?.enabled!==true||stamp!==JSON.stringify([latest.goals||[],latest.snapshots||[],latest.dimensions||[]])){renderEvolution(panel,latest?.enabled===true,mode,offset);return false;}
  const old=state.analytics;
  try{state.analytics=validateAnalytics({...old,...patch});if(save()){renderEvolution(panel,true,mode,offset);refreshAnalyticsReports();return true;}}catch(e){alert(e.message);}state.analytics=old;return false;
 }
 if(mode==='goals'){
  el('h3','Metas',panel);
  if(!goals.length)el('p','Nenhuma meta cadastrada.',panel);
  const count=Math.max(1,Math.ceil(goals.length/4));offset=Math.max(0,Math.min(offset,count-1));
  goals.slice(offset*4,offset*4+4).forEach((g,j)=>{const i=offset*4+j,line=el('div',undefined,panel);line.className='data-period';el('span',g.name+' · '+g.progress+'%',line);btn('Editar',line,()=>{const name=prompt('Nome da meta',g.name);if(name===null)return;const value=prompt('Progresso de 0 a 100',String(g.progress));if(value===null||!value.trim())return;commit({goals:goals.map((x,j)=>j===i?{name,progress:Number(value)}:x)});});btn('Excluir',line,()=>{if(confirm('Excluir esta meta?'))commit({goals:goals.filter((_,j)=>j!==i)});});});
  if(goals.length<100)btn('Adicionar',panel,()=>{const name=prompt('Nome da meta');if(name!==null)commit({goals:[...goals,{name,progress:0}]});});
  toolPager(panel,offset,count,i=>renderEvolution(panel,enabled,mode,i));return;
 }
 el('h3','Avaliações registradas',panel);
 btn('Registrar',panel,()=>{if(!current.some(d=>d.score!==null)){alert('Avalie ao menos uma dimensão primeiro.');return;}if(snapshots.length>=365){alert('Limite de 365 avaliações. Exclua um registro para continuar.');return;}if(commit({snapshots:[...snapshots,{at:Date.now(),dimensions:current}]}))actionFeedback('Avaliação de dimensões registrada');});
 if(!snapshots.length){el('p','Nenhuma avaliação registrada.',panel);return;}
 offset=Math.max(0,Math.min(offset,snapshots.length-1));const i=snapshots.length-1-offset,x=snapshots[i];el('h4',regionalStamp(x.at),panel);el('p',x.dimensions.map(d=>d.name+': '+(d.score??'sem avaliação')).join(' · '),panel);btn('Excluir',panel,()=>{if(confirm('Excluir este registro?'))commit({snapshots:snapshots.filter((_,k)=>k!==i)});});
 toolPager(panel,offset,snapshots.length,j=>renderEvolution(panel,enabled,mode,j));
}
function validateReflectionDraft(v=null){
 if(v===null)return null;
 if(!v||typeof v.question!=='string'||v.question.length>500||typeof v.text!=='string'||v.text.length>4000)throw Error('Rascunho de reflexão inválido.');
 return {question:v.question,text:v.text};
}
function validateReflections(v=[]){
 if(!Array.isArray(v)||v.length>365)throw Error('Histórico de reflexões inválido.');
 return v.map(x=>{if(!x||!Number.isSafeInteger(x.at)||x.at<0||x.at>8640000000000000)throw Error('Data de reflexão inválida.');const d=validateReflectionDraft(x);if(!d.text.trim())throw Error('Reflexão vazia.');return {...d,at:x.at};});
}
// Tool only: keep common reflection notes and drafts in the existing backup fields.
function closeReflectionsWindow(){
 const d=$('reflections-window');if(!d)return;d.remove();$('reflections-window-restore')?.remove();
}
function openReflections(){
 const d=floatingWindow('reflections-window','Reflexões');
 if(d.querySelector('.reflection-tool'))return;
 const body=el('div',undefined,d);body.className='floating-body reflection-tool';
 const refresh=renderReflections(body);
 d.addEventListener('floating-restore',refresh);
}
function renderReflections(panel,initialMode='new'){
 let mode=initialMode,index=0,editing=false;
 let baseline;
 const viewState=()=>JSON.stringify([state.analytics?.enabled===true,state.analytics?.reflections||[],state.analytics?.reflectionDraft||null]);
 function commit(patch){
  if(state.analytics?.enabled!==true||viewState()!==baseline){actionFeedback('As reflexões foram alteradas. Abra a versão atual antes de editar.','info');draw();return false;}
  if((typeof openBusy!=='undefined'&&openBusy)||(typeof backupBusy!=='undefined'&&backupBusy)||(typeof updateApplying!=='undefined'&&updateApplying)){actionFeedback('Aguarde a operação de arquivo.','info');return false;}
  const old=state.analytics;
  try{state.analytics=validateAnalytics({...old,...patch});if(save()){baseline=viewState();return true;}}catch(e){alert(e.message);}
  state.analytics=old;return false;
 }
 function draw(){
  panel.replaceChildren();baseline=viewState();
  const rows=state.analytics?.reflections||[],draft=state.analytics?.reflectionDraft||{question:'',text:''};
  if(state.analytics?.enabled!==true){el('p','A análise pessoal está desativada.',panel);btn('Privacidade',panel,()=>{closeReflectionsWindow();analyticsSettingsWindow();});return;}
  const tabs=el('div',undefined,panel);tabs.className='actions reflection-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Reflexões');
  for(const [key,label] of [['new','Nova'],['history','Histórico']]){
   const button=btn(label,tabs,()=>{mode=key;index=0;editing=false;draw();});button.classList.toggle('active',mode===key);button.setAttribute('aria-pressed',String(mode===key));
  }
  if(mode==='new'){
   el('p','Anotações voluntárias, fora do cofre de Ressignificar. Os textos integram o JSON geral.',panel).className='muted reflection-note';
   const questions=['O que aprendi sobre mim hoje?','O que merece minha atenção neste momento?',...analyticsDiscoveries(state.records,state.analytics,state.analytics.period||30,Date.now()).map(x=>x.question)];
   const label=el('label','Pergunta',panel),select=el('select',undefined,panel);select.id='reflection-question';label.htmlFor=select.id;
   for(const q of [...new Set(['',...questions,draft.question])]){const o=el('option',q||'Livre',select);o.value=q;}select.value=draft.question;
   const tl=el('label','Reflexão',panel),input=el('textarea',undefined,panel);input.id='reflection-text';tl.htmlFor=input.id;input.rows=5;input.maxLength=4000;input.value=draft.text;
   const persist=()=>commit({reflectionDraft:{question:select.value,text:input.value}});input.oninput=persist;select.onchange=persist;
   const buttons=el('div',undefined,panel);buttons.className='actions';
   btn('Registrar',buttons,()=>{if(!input.value.trim()){alert('Escreva uma reflexão primeiro.');return;}if(rows.length>=365){alert('Limite de 365 reflexões. Exclua um registro para continuar.');return;}if(commit({reflections:[...rows,{at:Date.now(),question:select.value,text:input.value}],reflectionDraft:null})){mode='history';index=0;draw();actionFeedback('Reflexão registrada')}});
   btn('Limpar',buttons,()=>{if(confirm('Limpar o rascunho?')&&commit({reflectionDraft:null}))draw();});return;
  }
  if(!rows.length){el('p','Nenhuma reflexão registrada.',panel);return;}
  index=Math.max(0,Math.min(index,rows.length-1));const i=rows.length-1-index,r=rows[i];
  el('strong',regionalStamp(r.at),panel);el('p',r.question||'Livre',panel).className='muted reflection-question';
  const input=el('textarea',undefined,panel);input.rows=6;input.maxLength=4000;input.readOnly=!editing;input.value=r.text;input.setAttribute('aria-label','Texto da reflexão');
  const buttons=el('div',undefined,panel);buttons.className='actions';
  if(editing){
   btn('Salvar',buttons,()=>{if(!input.value.trim()){alert('Escreva uma reflexão primeiro.');return;}if(commit({reflections:rows.map((x,k)=>k===i?{...x,text:input.value}:x)})){editing=false;draw();actionFeedback('Reflexão atualizada');}});
   btn('Cancelar',buttons,()=>{editing=false;draw();});
  }else{
   btn('Editar',buttons,()=>{editing=true;draw();panel.querySelector('textarea')?.focus();});
   btn('Excluir',buttons,()=>{if(confirm('Excluir esta reflexão?')&&commit({reflections:rows.filter((_,k)=>k!==i)})){draw();actionFeedback('Reflexão excluída');}});
  }
  const nav=el('div',undefined,panel);nav.className='reflection-pagination';
  btn('Anterior',nav,()=>{index--;draw();}).disabled=index===0||editing;
  el('span',(index+1)+' / '+rows.length,nav);
  btn('Próximo',nav,()=>{index++;draw();}).disabled=index===rows.length-1||editing;
 }
 draw();return ()=>{if(viewState()!==baseline){editing=false;draw();}};
}
function managementInventory(a){
 const v=validateAnalytics(a), groups=[['events','Eventos de ações',2000],['toolEvents','Aberturas de ferramentas',2000],['dimensions','Dimensões',12],['goals','Metas',100],['snapshots','Avaliações históricas',365],['reflections','Reflexões',365],['reflectionDraft','Rascunho',1]];
 return groups.map(([key,label,limit])=>({key,label,limit,count:key==='reflectionDraft'?Number(!!v[key]):(v[key]||[]).length}));
}
function clearAnalyticsGroup(a,key){
 if(!managementInventory(a).some(x=>x.key===key))throw Error('Grupo inválido.');
 return validateAnalytics({...a,[key]:key==='reflectionDraft'?null:[]});
}
function renderManagement(panel,offset=0){
 panel.replaceChildren();
 el('h3','Inventário local',panel);
 el('p','Gerencie os dados analíticos gerais mesmo com a coleta desativada. As ações originais, o cofre de Ressignificar e preferências gerais não são excluídos.',panel);
 let rows;try{rows=managementInventory(state.analytics);}catch(e){el('p',e.message,panel);return;}
 const count=Math.ceil(rows.length/3);offset=Math.max(0,Math.min(offset,count-1));
 for(const row of rows.slice(offset*3,offset*3+3)){const group=el('div',undefined,panel);el('h4',row.label,group);el('p',`${row.count} de ${row.limit} armazenados.`,group);const b=btn('Excluir',group,()=>{if(!confirm('Excluir '+row.label+'? Esta operação não pode ser desfeita sem um backup.'))return;const old=state.analytics;try{state.analytics=clearAnalyticsGroup(old,row.key);if(!save(true)){state.analytics=old;return;}renderManagement(panel,offset);refreshAnalyticsReports();}catch(e){state.analytics=old;alert(e.message);}});b.disabled=!row.count;}
 toolPager(panel,offset,count,i=>renderManagement(panel,i));
 el('p','Excluir dimensões restaura a lista padrão sem notas; avaliações históricas são um grupo separado. A coleta ativa pode gerar novos eventos.',panel);
 btn('Verificar',panel,()=>{try{backupPayload();alert('Estrutura do JSON geral validada. Isso não verifica a exatidão dos registros nem grava um arquivo.');}catch(e){alert('Falha na verificação: '+e.message);}});
 btn('Salvar',panel,()=>exportBackup());
 btn('Análise',panel,analyticsSettingsWindow);btn('Ressignificar',panel,()=>render('Ressignificar'));
}
function analyticsCollection(a,key){return a?.enabled===true&&['actions','tools'].includes(key)&&a.collection?.[key]!==false;}
function validateAnalytics(v){
 if(v===undefined)v={enabled:false};
 if(!v||typeof v!=='object'||Array.isArray(v)||typeof v.enabled!=='boolean')throw Error('Preferências de análise inválidas.');
 const collection=v.collection===undefined?{}:v.collection;
 if(!collection||typeof collection!=='object'||Array.isArray(collection)||['actions','tools'].some(k=>collection[k]!==undefined&&typeof collection[k]!=='boolean'))throw Error('Preferências de coleta inválidas.');
 const events=v.events===undefined?[]:v.events;
 if(!Array.isArray(events))throw Error('Histórico analítico inválido.');
 if(v.period!==undefined&&![7,30,90].includes(v.period))throw Error('Período analítico inválido.');
 const toolEvents=v.toolEvents===undefined?[]:v.toolEvents;
 if(!Array.isArray(toolEvents)||toolEvents.length>2000||toolEvents.some(e=>!e||!['Calculadora','Datadora','Mapeadora','Orçadeira','Cronografadora','Memorizadora','Conversora','Periodizadora'].includes(e.tool)||!Number.isSafeInteger(e.at)||e.at<0||e.at>8640000000000000))throw Error('Histórico de ferramentas inválido.');
 return {reflections:validateReflections(v.reflections),reflectionDraft:validateReflectionDraft(v.reflectionDraft),goals:validateGoals(v.goals),snapshots:validateSnapshots(v.snapshots),dimensions:validateDimensions(v.dimensions),enabled:v.enabled,collection:{actions:collection.actions!==false,tools:collection.tools!==false},period:v.period||30,toolEvents:toolEvents.map(e=>({tool:e.tool,at:e.at})),events:events.map(e=>{if(!e||!['Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar'].includes(e.page)||!['created','deleted','completed','reopened','habit-progress','focus-finished'].includes(e.kind)||!Number.isSafeInteger(e.at)||e.at<0||e.at>8640000000000000)throw Error('Evento analítico inválido.');return {page:e.page,kind:e.kind,at:e.at,...(typeof e.recordId==='string'?{recordId:e.recordId}:{}),...(typeof e.name==='string'?{name:e.name}:{}),...(Array.isArray(e.tagIds)?{tagIds:e.tagIds.filter(t=>typeof t==='string')}: {})};})};
}
function deriveAnalyticsEvents(before,after,at){
 const old=new Map(before.map(r=>[r.id,r])),next=new Map(after.map(r=>[r.id,r])),events=[];
 const add=(r,kind)=>events.push({page:r.page,kind,at,recordId:r.id,tagIds:r.tagIds||[]});
 for(const r of after){const p=old.get(r.id);if(!p){add(r,r.page==='Focar'?'focus-finished':'created');continue;}
 if(r.page==='Fazer'&&!!p.completedAt!==!!r.completedAt)add(r,r.completedAt?'completed':'reopened');
 if(r.page==='Habituar'&&JSON.stringify(p.logs||{})!==JSON.stringify(r.logs||{}))add(r,'habit-progress');
 }
 for(const r of before)if(!next.has(r.id))add(r,'deleted');
 return events;
}
function recordToolOpening(tool){
 if(typeof restoringInterface!=='undefined'&&restoringInterface)return;
 const old=state.analytics;if(!analyticsCollection(old,'tools')||!['Calculadora','Datadora','Mapeadora','Orçadeira','Cronografadora','Memorizadora','Conversora','Periodizadora'].includes(tool))return;
 state.analytics={...old,toolEvents:[...(old.toolEvents||[]),{tool,at:Date.now()}].slice(-2000)};
 if(!save())state.analytics=old;else if(typeof current!=='undefined'&&['Meu Dia','Ferramentas','Descobertas','Panorama','Relatórios','Privacidade','Gerenciamento'].includes(current))refreshCommittedViews({background:true});
}
function analyticsTools(events,period,now){
 const start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-period+1);const prior=new Date(start);prior.setDate(prior.getDate()-period);
 const rows=['Calculadora','Datadora','Mapeadora','Orçadeira','Cronografadora','Memorizadora','Conversora','Periodizadora'].map(tool=>({tool,current:0,previous:0,days:new Set()}));
 for(const e of events){if(!Number.isFinite(e.at)||e.at>now||e.at<prior.getTime())continue;const row=rows.find(r=>r.tool===e.tool);if(!row)continue;if(e.at<start.getTime()){row.previous++;continue;}row.current++;const d=new Date(e.at);row.days.add(d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate());}
 return rows.map(r=>({tool:r.tool,current:r.current,previous:r.previous,activeDays:r.days.size}));
}
function analyticsPanorama(events,period,now){
 const end=new Date(now);end.setHours(0,0,0,0);const start=new Date(end);start.setDate(start.getDate()-period+1);const previous=new Date(start);previous.setDate(previous.getDate()-period);
 const counts={Fazer:0,Habituar:0,Focar:0,Agendar:0,Lançar:0,Capturar:0,Avaliar:0},days=new Set();let total=0,prior=0,completed=0,focus=0;
 for(const e of events){if(e.at>=previous.getTime()&&e.at<start.getTime())prior++;if(e.at<start.getTime()||e.at>now||!Object.hasOwn(counts,e.page))continue;total++;counts[e.page]++;const d=new Date(e.at);days.add(d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate());if(e.page==='Fazer'&&e.kind==='completed')completed++;if(e.page==='Focar'&&e.kind==='focus-finished')focus++;}
 return {total,previous:prior,activeDays:days.size,counts,completed,focus};
}
function analyticsTemporal(events,period,now){
 const start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-period+1);const prior=new Date(start);prior.setDate(prior.getDate()-period);
 const hours=Array(24).fill(0),weekdays=Array(7).fill(0),bands=Array(4).fill(0),days=new Set();let total=0,previous=0;
 for(const e of events){if(!Number.isFinite(e.at)||e.at>now||e.at<prior.getTime())continue;if(e.at<start.getTime()){previous++;continue;}const d=new Date(e.at);if(!Number.isFinite(d.getTime()))continue;const h=d.getHours();hours[h]++;bands[Math.floor(h/6)]++;weekdays[d.getDay()]++;days.add(d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate());total++;}
 return {total,previous,activeDays:days.size,hours,weekdays,bands};
}
function analyticsTasks(records,events,period,now){
 const start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-period+1);const previous=new Date(start);previous.setDate(previous.getDate()-period);
 const localDate=t=>{const d=new Date(t);return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const today=localDate(now),r={total:0,done:0,pending:0,overdue:0,periodDone:0,previousDone:0,onTime:0,late:0,undated:0,priorities:{normal:{total:0,done:0},urgent:{total:0,done:0},highlight:{total:0,done:0},other:{total:0,done:0}},events:{created:0,completed:0,reopened:0,deleted:0}};
 for(const t of records){if(t.page!=='Fazer')continue;const done=t.completedAt!=null,p=r.priorities[Object.hasOwn(r.priorities,t.priority)?t.priority:'other'];r.total++;p.total++;if(!done){r.pending++;if(t.date&&t.date<today)r.overdue++;continue;}r.done++;p.done++;if(t.completedAt>=previous.getTime()&&t.completedAt<start.getTime())r.previousDone++;if(t.completedAt<start.getTime()||t.completedAt>now)continue;r.periodDone++;if(!t.date)r.undated++;else if(localDate(t.completedAt)<=t.date)r.onTime++;else r.late++;}
 for(const e of events)if(e.page==='Fazer'&&e.at>=start.getTime()&&e.at<=now&&Object.hasOwn(r.events,e.kind))r.events[e.kind]++;
 return r;
}
function indexHabitLaunches(records){const map=new Map();for(const r of records){if(r.page!=='Lançar'||!r.link)continue;if(!map.has(r.link))map.set(r.link,[]);map.get(r.link).push(r);}return map;}
function analyticsHabits(records,period,now){
 const dateKey=t=>{const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const habits=records.filter(r=>r.page==='Habituar'),launches=indexHabitLaunches(records);
 const bucket=()=>({planned:0,recorded:0,reached:0,frozen:0,freeRecorded:0,freeActive:0,freeFrozen:0});const current=bucket(),previous=bucket(),week=Array.from({length:7},bucket),items=[];
 for(const h of habits){const flexible=OrbitarTemporal.isDayHabit(h),item={name:h.name,kind:h.kind,flexible,freeTotal:0,...bucket()};items.push(item);for(let i=0;i<period*2;i++){const d=new Date(now);d.setDate(d.getDate()-i);const k=dateKey(d),weekday=d.getDay();if(!(h.days||[]).includes(weekday))continue;const targets=i<period?[current,item,week[weekday]]:[previous];const frozen=(h.frozen||[]).includes(k),{recorded,total:value}=OrbitarTemporal.habitProgress(launches.get(h.id)||[],h,k,now);if(flexible){if(i<period&&!frozen)item.freeTotal+=value;for(const b of targets){if(frozen){b.freeFrozen++;continue;}if(recorded)b.freeRecorded++;if(value>0)b.freeActive++;}continue;}for(const b of targets){if(frozen){b.frozen++;continue;}b.planned++;if(recorded){b.recorded++;if(value>=OrbitarTemporal.habitGoal(h))b.reached++;}}}}
 return {current,previous,week,items};
}
function analyticsCorrelations(records,analytics,period,now){
 if(analytics?.enabled!==true||![7,30,90].includes(period)||!Number.isFinite(now))return [];
 const key=t=>{const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const days=new Map();for(let i=1;i<=period;i++){const d=new Date(now);d.setDate(d.getDate()-i);days.set(key(d),{tasks:null,focus:null,energy:[],mood:[],habits:null});}
 for(const r of records){if(r.page==='Avaliar'){const d=days.get(r.date);if(d){if(Number.isInteger(r.energy)&&r.energy>=1&&r.energy<=5)d.energy.push(r.energy);if(Number.isInteger(r.mood)&&r.mood>=1&&r.mood<=5)d.mood.push(r.mood);}}if(r.page==='Fazer'&&Number.isFinite(r.completedAt)){const d=days.get(key(r.completedAt));if(d)d.tasks=(d.tasks||0)+1;}if(r.page==='Focar'&&Number.isFinite(r.finished)&&Number.isFinite(r.elapsed)&&r.elapsed>=0){const d=days.get(key(r.finished));if(d)d.focus=(d.focus||0)+r.elapsed;}}
 const habits=records.filter(r=>r.page==='Habituar'),launches=indexHabitLaunches(records);for(const [k,d] of days){let count=0,reached=0;for(const h of habits){if(OrbitarTemporal.isDayHabit(h)||!(h.days||[]).includes(new Date(k+'T12:00:00').getDay())||(h.frozen||[]).includes(k))continue;const progress=OrbitarTemporal.habitProgress(launches.get(h.id)||[],h,k,now);if(!progress.recorded)continue;count++;if(progress.total>=OrbitarTemporal.habitGoal(h))reached++;}if(count)d.habits=reached/count;for(const field of ['energy','mood'])d[field]=d[field].length?d[field].reduce((a,b)=>a+b,0)/d[field].length:null;}
 const pairs=[['Energia e tarefas','energy','tasks'],['Humor e hábitos','mood','habits'],['Energia e foco','energy','focus'],['Hábitos e tarefas','habits','tasks'],['Humor e energia','mood','energy'],['Foco e tarefas','focus','tasks']];
 return pairs.map(([title,x,y])=>{const p=[...days.values()].filter(d=>Number.isFinite(d[x])&&Number.isFinite(d[y])),n=p.length;let r=null;if(n>=5){const a=p.reduce((s,d)=>s+d[x],0)/n,b=p.reduce((s,d)=>s+d[y],0)/n;let xx=0,yy=0,xy=0;for(const d of p){const u=d[x]-a,v=d[y]-b;xx+=u*u;yy+=v*v;xy+=u*v;}if(xx>0&&yy>0)r=Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy)));}return {title,n,r};});
}
function analyticsDiscoveries(records,analytics,period,now){
 if(analytics?.enabled!==true||![7,30,90].includes(period))return [];
 const out=[],events=analytics.events||[],t=analyticsTemporal(events,period,now),tasks=analyticsTasks(records,events,period,now),h=analyticsHabits(records,period,now).current,tools=analyticsTools(analytics.toolEvents||[],period,now);
 const add=(title,evidence,limit,question)=>out.push({title,evidence,limit,question});
 const pct=(a,b)=>Math.round(100*a/b)+'%';
 const max=Math.max(...t.bands),band=t.bands.indexOf(max);
 if(t.total>=10&&t.activeDays>=3&&max/t.total>=0.5&&t.bands.filter(x=>x===max).length===1)add('Concentração de registros',`${['Madrugada (0–5h)','Manhã (6–11h)','Tarde (12–17h)','Noite (18–23h)'][band]}: ${max} de ${t.total} eventos (${pct(max,t.total)}), em uma amostra de ${t.activeDays} dias com registros.`, 'Horários de registro no fuso local, não horários reais de execução.','Esse horário corresponde ao ritmo que você prefere?');
 const dated=tasks.onTime+tasks.late;
 if(dated>=5)add('Prazos e planejamento',`${tasks.onTime} de ${dated} tarefas concluídas com data (${pct(tasks.onTime,dated)}) até o prazo atual.`, 'Considera apenas tarefas existentes e datas atuais; exclui conclusões sem data.','As datas planejadas refletem suas necessidades?');
 if(h.recorded>=10)add('Metas de hábitos',`${h.reached} de ${h.recorded} dias-hábito registrados (${pct(h.reached,h.recorded)}) atingiram a meta.`, 'Usa metas e calendários atuais; exclui pausas e dias sem registro.','O que facilita ou dificulta seus hábitos?');
 const total=tools.reduce((a,r)=>a+r.current,0),top=Math.max(...tools.map(r=>r.current)),leaders=tools.filter(r=>r.current===top);
 if(total>=10&&leaders.length===1&&top/total>=0.5&&leaders[0].activeDays>=3)add('Ferramenta recorrente',`${leaders[0].tool}: ${top} de ${total} aberturas (${pct(top,total)}), em ${leaders[0].activeDays} dias.`, 'Aberturas não medem duração, utilidade ou resultados.','Como essa ferramenta contribui para sua rotina?');
 return out;
}
function analyticsSummary(records){
 const counts={Fazer:0,Habituar:0,Focar:0,Agendar:0,Lançar:0,Capturar:0,Avaliar:0};
 let completed=0;
 for(const r of records){if(Object.hasOwn(counts,r.page))counts[r.page]++;if(r.page==='Fazer'&&r.completedAt!=null)completed++;}
 return {counts,completed,total:Object.values(counts).reduce((a,b)=>a+b,0)};
}
function analyticsReport(records,a,period,now,tags=[]){
 if(a?.enabled!==true||![7,30,90].includes(period)||!Number.isFinite(now))return null;
 const start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-period+1);
 const date=t=>regionalDate(t);
 const p=analyticsPanorama(a.events||[],period,now),t=analyticsTasks(records,a.events||[],period,now),habitAnalysis=analyticsHabits(records,period,now),h=habitAnalysis.current;
 const sections=[{title:'Panorama',lines:[`${p.total} eventos em ${p.activeDays} dias; período anterior: ${p.previous}.`,`Eventos de conclusão: ${p.completed}; encerramentos de foco: ${p.focus}.`]},{title:'Tarefas',lines:[`${t.periodDone} conclusões de tarefas existentes no período; anterior: ${t.previousDone}.`,`${t.onTime} no prazo, ${t.late} após o prazo, ${t.undated} sem data.`,`Situação atual: ${t.pending} pendentes, ${t.overdue} atrasadas.`]},{title:'Hábitos',lines:[`${h.reached} de ${h.recorded} dias-hábito registrados com meta atingiram o objetivo; ${h.planned} previstos, ${h.frozen} congelados.`,...(habitAnalysis.items.some(x=>x.flexible)?[`Dia livre: ${h.freeActive} dias-hábito com realização; ${h.freeRecorded} com registro, ${h.freeFrozen} congelados. Sem meta de ocorrências.`,...habitAnalysis.items.filter(x=>x.flexible).map(x=>`${x.name}: total registrado ${x.freeTotal}; ${x.freeActive} dias com realização.`)]:[])]},{title:'Ferramentas',lines:analyticsTools(a.toolEvents||[],period,now).map(x=>`${x.tool}: ${x.current} aberturas; anterior: ${x.previous}.`)},{title:'Descobertas',lines:analyticsDiscoveries(records,a,period,now).flatMap(x=>[x.title,x.evidence,x.limit,x.question])},{title:'Correlações',lines:analyticsCorrelations(records,a,period,now).map(x=>`${x.title}: ${x.n} dias pareados; ${x.r===null?'dados insuficientes ou sem variação':'Pearson '+x.r.toFixed(2).replace('.',',')}.`)},{title:'Evolução — situação atual',lines:[`${(a.goals||[]).length} metas cadastradas.`,...(a.goals||[]).map(x=>`${x.name}: ${x.progress}% (manual).`),...(a.dimensions||[]).map(x=>`${x.name}: ${x.score??'sem avaliação'}.`),...(a.snapshots?.length?dimensionChanges(a.snapshots[a.snapshots.length-1].dimensions,a.dimensions||[]).map(x=>`${x.name}: ${x.previous} → ${x.current} desde o último registro.`):[])]},{title:'Reflexões',lines:[`${(a.reflections||[]).filter(x=>x.at>=start.getTime()&&x.at<=now).length} reflexões registradas no período. Textos e rascunhos não incluídos.`]}];
 if(!sections[4].lines.length)sections[4].lines.push('Sem descobertas com amostra suficiente.');
 const v=globalThis.OrbitarTemporal?.reportMetrics(records,period,now);
 if(v){const fmt=ms=>ms==null?'sem dados':duration(ms),pct=n=>n==null?'sem base comparável':(n*100).toFixed(1)+'%';
 sections.unshift({title:'Resumo temporal',lines:[`Tempo consolidado: ${fmt(v.totalMs)}; anterior: ${fmt(v.previousMs)}.`,`Dias registrados: ${v.active}; média por dia registrado: ${fmt(v.meanActive)}.`,`Mediana: ${fmt(v.medianActive)}; variação: ${pct(v.change)}.`,`Participação do foco: ${pct(v.focusShare)}.`,`Tarefas concluídas com tempo registrado: ${v.timedTasks}.`,`Compromissos cumpridos com sessões registradas: ${v.completedEvents}.`]}, {title:'Distribuição por ação',lines:Object.entries(v.perspective).map(([k,ms])=>`${k}: ${fmt(ms)} (perspectiva individual); ${fmt(v.byAction[k]||0)} (consolidado).`)},{title:'Etiquetas',lines:[...v.tagTimes.map(x=>`${tags.find(t=>t.id===x.id)?.name||x.id}: ${fmt(x.ms)}`),`Sessões sem etiqueta: ${fmt(v.untaggedMs)}.`,`Etiquetas podem coexistir; seus tempos não são aditivos.`]},{title:'Tendências temporais',lines:[...v.findings.findings.map(x=>`Média registrada: ${fmt(x.early)} → ${fmt(x.late)} (${pct(x.change)}; ${x.nEarly} e ${x.nLate} dias).`),`Foco e hábitos: ${v.findings.paired} dias pareados; ${v.findings.correlation==null?'amostra insuficiente ou sem variação':'Pearson '+v.findings.correlation.toFixed(2)}.`, 'Dias completos anteriores; associação não implica causalidade.']});}
 return {heading:`Orbitar — Relatório pessoal: ${date(start)} a ${date(now)} (hoje parcial)`,sections,limits:'Correlações usam os dias completos anteriores, mínimo de cinco pares e não implicam causalidade. Metas, dimensões e pendências representam a situação atual, não o período. Hábitos e prazos usam configurações atuais. Aberturas não medem resultados. Históricos limitados a 2.000 eventos por grupo; ausência de registro não significa ausência de atividade.'};
}
function reportText(report){return [report.heading,...report.sections.flatMap(x=>['',x.title,...x.lines]),'',report.limits].join('\n');}
function renderReports(panel,enabled){
 el('p','Síntese local dos registros. O relatório pode conter informações pessoais.',panel);
 if(!enabled){el('p','A análise pessoal está desativada. Ative-a em Configurações > Análise.',panel);btn('Análise',panel,()=>analyticsSettingsWindow());return;}
 const controls=el('div',undefined,panel);controls.className='data-period';el('span','Período',controls);const select=el('select',undefined,controls);select.setAttribute('aria-label','Período do relatório');for(const n of [7,30,90]){const o=el('option',n+' dias',select);o.value=String(n);}select.value=String(state.analytics.period||30);
 const output=el('div',undefined,panel);let report,index=0;
 const nav=el('div',undefined,panel);nav.className='data-period';const section=el('select',undefined,nav);section.setAttribute('aria-label','Seção do relatório');const prev=btn('Anterior',nav,()=>{index--;show();}),next=btn('Próximo',nav,()=>{index++;show();});
 function show(){const pages=report.sections.flatMap(x=>Array.from({length:Math.max(1,Math.ceil(x.lines.length/4))},(_,i)=>({title:x.title,lines:x.lines.slice(i*4,i*4+4)})));pages.push({title:'Limitações',lines:[report.limits]});index=Math.max(0,Math.min(index,pages.length-1));section.replaceChildren();pages.forEach((x,i)=>{el('option',`${i+1}. ${x.title}`,section).value=String(i);});section.value=String(index);prev.disabled=index===0;next.disabled=index===pages.length-1;output.replaceChildren();el('h3',report.heading,output);el('h4',pages[index].title,output);for(const line of pages[index].lines)el('p',line,output);}
 section.onchange=()=>{index=Number(section.value);show();};
 function update(reset=true){report=analyticsReport(state.records,state.analytics,Number(select.value),Date.now(),state.tags);if(reset)index=0;show();}panel.refreshRecords=()=>update(false);
 btn('Exportar',controls,()=>{if(state.analytics?.enabled!==true||!report)return;if(!confirm('Exportar relatório pessoal em texto? O arquivo contém informações pessoais sem criptografia.'))return;const url=URL.createObjectURL(new Blob([reportText(report)],{type:'text/plain;charset=utf-8'})),link=el('a',undefined,document.body);link.href=url;link.download='Orbitar-relatorio-'+day()+'.txt';link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 select.onchange=()=>update();update();
}
function validateNotificationPrefs(v){const d={enabled:true,internal:true,desktop:true,details:true,daily:true};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Preferências de notificações inválidas.');const a={...d,...v};for(const k of Object.keys(d))if(typeof a[k]!=='boolean')throw Error('Preferências de notificações inválidas.');return Object.fromEntries(Object.keys(d).map(k=>[k,a[k]]));}
function updateNotificationPrefs(patch){const old=state.notificationPrefs;state.notificationPrefs=validateNotificationPrefs({...validateNotificationPrefs(old),...patch});if(!save()){state.notificationPrefs=old;return false}return true;}
async function sendAgendaNotification(body){try{if(!('Notification'in window)||Notification.permission!=='granted')return false;const reg=await navigator.serviceWorker?.getRegistration();if(!reg?.active)return false;await reg.showNotification('Orbitar — lembrete',{body});return true}catch{return false}}
function resetSettingsDefaults(){return {theme:'Original',dark:false,appearance:validateAppearance(null),interface:validateInterface(null),preferences:validatePreferences(null),actionPrefs:validateActionPrefs(null),toolSettings:validateToolSettings(null),notificationPrefs:validateNotificationPrefs(null),storagePrefs:validateStoragePrefs(null),privacyPrefs:validatePrivacyPrefs(null),accessibilityPrefs:validateAccessibilityPrefs(null),shortcutPrefs:validateShortcutPrefs(null)};}
function resetSettings(selected){const defaults=resetSettingsDefaults(),keys=Object.keys(defaults).filter(k=>selected.includes(k));if(!keys.length)return false;const old=Object.fromEntries(keys.map(k=>[k,state[k]]));for(const k of keys)state[k]=defaults[k];if(!save()){Object.assign(state,old);return false}if(keys.includes('preferences')&&typeof refreshRegionalViews==='function')refreshRegionalViews();return true;}
function resetSettingsWindow(){const d=floatingWindow('reset-settings-window','Redefinição');d.querySelector('.reset-grid')?.remove();const body=el('div',undefined,d);body.className='floating-body appearance-grid reset-grid';el('p','Selecione as categorias para restaurar os padrões. Registros, etiquetas, arquivos, históricos, rascunhos e identidade orbital não serão apagados.',body);const groups=[['Aparência',['theme','dark','appearance']],['Interface',['interface']],['Preferências',['preferences']],['Ações',['actionPrefs']],['Ferramentas',['toolSettings']],['Notificações',['notificationPrefs']],['Armazenamento',['storagePrefs']],['Privacidade',['privacyPrefs']],['Acessibilidade',['accessibilityPrefs']],['Atalhos',['shortcutPrefs']]];const checks=groups.map(([label,keys])=>{const l=el('label',undefined,body),c=el('input',undefined,l);c.type='checkbox';el('span',label,l);return {c,keys,label}});btn('Selecionar',body,()=>{const all=checks.every(x=>x.c.checked);checks.forEach(x=>x.c.checked=!all)});const message=el('p','',body);message.setAttribute('role','status');btn('Redefinir',body,()=>{const chosen=checks.filter(x=>x.c.checked);if(!chosen.length){message.textContent='Selecione uma categoria.';return}if(!confirm('Restaurar os padrões de '+chosen.map(x=>x.label).join(', ')+'?'))return;if(!resetSettings(chosen.flatMap(x=>x.keys))){message.textContent='Não foi possível redefinir as configurações.';return}theme();applyInterface();for(const id of ['interface-window','preferences-window','action-settings-window','tool-settings-window','notification-settings-window','storage-settings-window','privacy-settings-window','accessibility-settings-window','shortcut-settings-window','gamification-settings-window']){const w=$(id);if(w){w.remove();$(id+'-restore')?.remove()}}message.textContent='Configurações redefinidas. Algumas ferramentas aplicam os padrões na próxima abertura.';checks.forEach(x=>x.c.checked=false);});}
function validateShortcutPrefs(v){const d={save:true,open:true,enabled:true};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Preferências de atalhos inválidas.');for(const k of Object.keys(d)){if(v[k]!==undefined&&typeof v[k]!=='boolean')throw Error('Preferências de atalhos inválidas.');d[k]=v[k]??d[k]}return d;}
function updateShortcutPrefs(patch){const old=state.shortcutPrefs;state.shortcutPrefs=validateShortcutPrefs({...validateShortcutPrefs(old),...patch});if(!save()){state.shortcutPrefs=old;return false}return true;}
function shortcutSettingsWindow(){const d=floatingWindow('shortcut-settings-window','Atalhos');d.querySelector('.shortcut-grid')?.remove();const body=el('div',undefined,d);body.className='floating-body shortcut-grid';const list=el('ul',undefined,body);for(const label of ['Salvar — Ctrl+S / Cmd+S','Abrir — Ctrl+O / Cmd+O','Mapeadora: desfazer — Ctrl/Cmd+Z','Mapeadora: refazer — Ctrl/Cmd+Y ou Ctrl/Cmd+Shift+Z','Mapeadora: ajustar — Ctrl/Cmd+0','Mapeadora: duplicar — Ctrl/Cmd+D','Mapeadora: selecionar — Ctrl/Cmd+A','Mapeadora: criar — Tab','Mapeadora: editar — Enter','Mapeadora: criar irmão — Shift+Enter','Mapeadora: excluir — Delete / Backspace','Mapeadora: desmarcar — Esc','Mapeadora: mover — setas (Shift: passo maior)','Calculadora: calcular — Enter ou =','Calculadora: apagar — Backspace','Calculadora: limpar entrada — Delete','Calculadora: inverter sinal — F9','Calculadora: números e operadores — 0–9, +, -, *, /, %, vírgula ou ponto'])el('li',label,list);const l=el('label',undefined,body),c=el('input',undefined,l);c.type='checkbox';const p=validateShortcutPrefs(state.shortcutPrefs);c.checked=p.enabled&&p.save&&p.open;c.indeterminate=p.enabled&&p.save!==p.open;el('span','Ativar atalhos',l);c.onchange=()=>{updateShortcutPrefs({enabled:c.checked,save:c.checked,open:c.checked});const p=validateShortcutPrefs(state.shortcutPrefs);c.checked=p.enabled&&p.save&&p.open;c.indeterminate=p.enabled&&p.save!==p.open};}
function validateAccessibilityPrefs(v){const d={strongFocus:false,underlineLinks:false,reduceMotion:false};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Preferências de acessibilidade inválidas.');for(const k of Object.keys(d)){if(v[k]!==undefined&&typeof v[k]!=='boolean')throw Error('Preferências de acessibilidade inválidas.');d[k]=v[k]??d[k];}return d;}
function applyAccessibility(){const a=validateAccessibilityPrefs(state.accessibilityPrefs);for(const [k,cls] of [['strongFocus','a11y-focus'],['underlineLinks','a11y-links'],['reduceMotion','a11y-motion']])document.documentElement.classList.toggle(cls,a[k]);}
function updateAccessibilityPrefs(patch){const old=state.accessibilityPrefs;state.accessibilityPrefs=validateAccessibilityPrefs({...validateAccessibilityPrefs(old),...patch});if(!save()){state.accessibilityPrefs=old;return false}applyAccessibility();return true;}
function accessibilitySettingsWindow(){const d=floatingWindow('accessibility-settings-window','Acessibilidade');d.querySelector('.accessibility-grid')?.remove();const body=el('div',undefined,d);body.className='floating-body appearance-grid accessibility-grid';for(const [k,label] of [['strongFocus','Realçar foco do teclado'],['underlineLinks','Sublinhar links'],['reduceMotion','Reduzir animações e transições']]){const l=el('label',undefined,body),c=el('input',undefined,l);c.type='checkbox';c.checked=validateAccessibilityPrefs(state.accessibilityPrefs)[k];el('span',label,l);c.onchange=()=>{updateAccessibilityPrefs({[k]:c.checked});c.checked=validateAccessibilityPrefs(state.accessibilityPrefs)[k];};}el('p','As opções complementam Aparência e respeitam a preferência de movimento reduzido do sistema. Aplicam-se à interface principal.',body);}
function validatePrivacyPrefs(v){const d={confirmBackup:false,hideReminderDetails:false,includeVaultInBackup:true};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Preferências de privacidade inválidas.');for(const k of Object.keys(d))if(v[k]!==undefined&&typeof v[k]!=='boolean')throw Error('Preferências de privacidade inválidas.');return {confirmBackup:v.confirmBackup??false,hideReminderDetails:v.hideReminderDetails??false,includeVaultInBackup:v.includeVaultInBackup??true};}
function updatePrivacyPrefs(patch){const old=state.privacyPrefs;state.privacyPrefs=validatePrivacyPrefs({...validatePrivacyPrefs(old),...patch});if(!save()){state.privacyPrefs=old;return false}return true;}
function agendaReminderText(name,prefs,privacy){return prefs.details&&!validatePrivacyPrefs(privacy).hideReminderDetails?name:'Acontecimento agendado';}
function privacySettingsWindow(){const d=floatingWindow('privacy-settings-window','Privacidade');d.querySelector('.privacy-settings-grid')?.remove();const body=el('div',undefined,d);body.className='floating-body appearance-grid privacy-settings-grid';for(const [k,label] of [['confirmBackup','Confirmar exportação do backup geral'],['includeVaultInBackup','Incluir cofre criptografado no backup'],['hideReminderDetails','Ocultar nomes nos lembretes internos e do sistema']]){const l=el('label',undefined,body),c=el('input',undefined,l);c.type='checkbox';c.checked=validatePrivacyPrefs(state.privacyPrefs)[k];el('span',label,l);c.onchange=()=>{updatePrivacyPrefs({[k]:c.checked});c.checked=validatePrivacyPrefs(state.privacyPrefs)[k]};}el('p','A ocultação prevalece sobre a opção de detalhes em Notificações. O JSON geral não é criptografado. Desative a inclusão do cofre se desejar exportar sem credenciais; quando incluído, apenas o cofre permanece criptografado. A análise pessoal e a coleta de eventos são controladas em Configurações > Análise.',body);btn('Análise',body,()=>{d.hidden=true;analyticsSettingsWindow()});btn('Ressignificar',body,()=>{d.hidden=true;render('Ressignificar')});}
function validateStoragePrefs(raw){if(raw==null)return {destination:'folder'};if(typeof raw!=='object'||Array.isArray(raw))throw Error('Preferências de armazenamento inválidas.');const destination=raw.destination??'folder';if(!['folder','download'].includes(destination))throw Error('Destino inválido.');return {destination};}
function updateStoragePrefs(patch){const old=state.storagePrefs;state.storagePrefs=validateStoragePrefs({...validateStoragePrefs(old),...patch});if(!save()){state.storagePrefs=old;return false}return true;}
function storageSettingsWindow(){const d=floatingWindow('storage-settings-window','Armazenamento');d.querySelector('.storage-settings-grid')?.remove();const body=el('div',undefined,d);body.className='floating-body appearance-grid storage-settings-grid';const label=el('label','Destino do backup',body),select=el('select',undefined,label);for(const [value,text] of [['folder','Pasta (quando disponível)'],['download','Downloads']]){const o=el('option',text,select);o.value=value}select.value=validateStoragePrefs(state.storagePrefs).destination;select.onchange=()=>{updateStoragePrefs({destination:select.value});select.value=validateStoragePrefs(state.storagePrefs).destination};const info=el('p','',body);info.setAttribute('aria-live','polite');const refresh=async()=>{try{const bytes=new TextEncoder().encode(localStorage.getItem('orbitar.v1')||'').length;info.textContent='Dados principais gravados: '+Math.round(bytes/1024)+' KiB.';const estimate=await navigator.storage?.estimate?.();if(estimate&&Number.isFinite(estimate.usage)&&Number.isFinite(estimate.quota))info.textContent+=' Origem: '+Math.round(estimate.usage/1024)+' KiB usados de aproximadamente '+Math.round(estimate.quota/1024)+' KiB.';}catch{info.textContent='Estimativa indisponível.'}};refresh();btn('Atualizar',body,refresh);btn('Salvar',body,exportBackup);el('p','A estimativa da origem inclui outros dados do navegador. A pasta e suas permissões não são transferidas pelo JSON. Nenhum conteúdo é excluído.',body);}
function notificationSettingsWindow(){const d=floatingWindow('notification-settings-window','Notificações');d.querySelector('.notification-settings-grid')?.remove();const body=el('div',undefined,d);body.className='floating-body appearance-grid notification-settings-grid';el('p','Lembretes de ações do dia e compromissos enquanto o Orbitar estiver em execução.',body);for(const [k,label] of [['enabled','Ativar lembretes'],['internal','Exibir avisos internos'],['daily','Avisos de ações do dia'],['desktop','Exibir notificações do sistema'],['details','Exibir nomes nos lembretes']]){const l=el('label',undefined,body),c=el('input',undefined,l);c.type='checkbox';c.checked=validateNotificationPrefs(state.notificationPrefs)[k];el('span',label,l);c.onchange=()=>{updateNotificationPrefs({[k]:c.checked});c.checked=validateNotificationPrefs(state.notificationPrefs)[k]};}const status=el('p','',body);status.setAttribute('aria-live','polite');const sync=()=>status.textContent='Permissão do navegador: '+(!('Notification'in window)?'indisponível':({granted:'concedida',denied:'bloqueada',default:'não solicitada'}[Notification.permission]||'desconhecida'));sync();btn('Permitir',body,async()=>{try{if('Notification'in window)await Notification.requestPermission();sync()}catch{status.textContent='Não foi possível solicitar permissão.'}});btn('Testar',body,async()=>{const p=validateNotificationPrefs(state.notificationPrefs);if(!p.enabled||(!p.internal&&!p.desktop)){status.textContent='Lembretes desativados.';return}if(p.internal)$('status').textContent='Orbitar — teste de lembrete';const sent=p.desktop?await sendAgendaNotification('Teste de lembrete'):false;status.textContent=(p.internal?'Aviso interno exibido. ':'')+(p.desktop?(sent?'Notificação enviada.':'Notificação indisponível; verifique a permissão e o PWA.'):'');});el('p','A permissão pertence ao navegador e não é transferida pelo backup. Não há entrega garantida com o aplicativo fechado.',body);}
function validateToolSettings(v){const d={calculatorHistory:false,dateMode:'remember',converterPrecision:12,converterNotation:'auto'};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Configurações de ferramentas inválidas.');const a={...d,...v};if(typeof a.calculatorHistory!=='boolean'||!['remember','interval','shift','age','info','work','countdown'].includes(a.dateMode)||!Number.isInteger(a.converterPrecision)||a.converterPrecision<1||a.converterPrecision>15||!['auto','decimal','scientific'].includes(a.converterNotation))throw Error('Configurações de ferramentas inválidas.');return Object.fromEntries(Object.keys(d).map(k=>[k,a[k]]));}
function updateToolSettings(patch){const old=state.toolSettings;state.toolSettings=validateToolSettings({...validateToolSettings(old),...patch});if(!save()){state.toolSettings=old;return false}return true;}
function toolSettingsWindow(){const d=floatingWindow('tool-settings-window','Ferramentas');if(d.querySelector('.tool-settings-grid'))return;const body=el('div',undefined,d);body.className='floating-body appearance-grid tool-settings-grid';el('p','Preferências iniciais. Não apagam históricos, rascunhos ou registros existentes.',body);const controls=[];function select(k,t,opts){const l=el('label',t,body),n=el('select',undefined,l);for(const [v,label] of opts)el('option',label,n).value=v;const sync=()=>n.value=String(validateToolSettings(state.toolSettings)[k]);controls.push(sync);n.onchange=()=>{updateToolSettings({[k]:k==='converterPrecision'?Number(n.value):n.value});sync()};sync();}const l=el('label',undefined,body),c=el('input',undefined,l);c.type='checkbox';el('span','Calculadora: abrir com histórico visível',l);const sync=()=>c.checked=validateToolSettings(state.toolSettings).calculatorHistory;controls.push(sync);sync();c.onchange=()=>{updateToolSettings({calculatorHistory:c.checked});sync()};select('dateMode','Datadora: modalidade inicial',[['remember','Última utilizada'],['interval','Intervalo'],['shift','Deslocamento'],['age','Idade'],['info','Consultar data'],['work','Dias úteis'],['countdown','Contagem regressiva']]);select('converterPrecision','Conversora: precisão inicial',Array.from({length:15},(_,i)=>[String(i+1),String(i+1)]));select('converterNotation','Conversora: notação inicial',[['auto','Automática'],['decimal','Decimal'],['scientific','Científica']]);el('p','Aplicadas na próxima inicialização da ferramenta; a Conversora mantém a precisão e a notação de rascunhos já salvos.',body);btn('Redefinir',body,()=>{updateToolSettings(validateToolSettings(null));controls.forEach(fn=>fn())});}
function validateActionPrefs(v){const d={priority:'normal',sort:'priority',showDone:true,days:[0,1,2,3,4,5,6],work:25,rest:5,restVisual:'immersivo',restSound:true,restNotify:false};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Ações inválidas.');const a={...d,...v};if(typeof a.restNotify!=='boolean'||typeof a.restSound!=='boolean'||!['immersivo','discreto','nenhum'].includes(a.restVisual)||!['normal','urgent','highlight'].includes(a.priority)||!['priority','date','name'].includes(a.sort)||typeof a.showDone!=='boolean'||!Array.isArray(a.days)||!a.days.length||a.days.some(x=>!Number.isInteger(x)||x<0||x>6)||['work','rest'].some(k=>!Number.isInteger(a[k])||a[k]<1||a[k]>240))throw Error('Ações inválidas.');return {...Object.fromEntries(Object.keys(d).map(k=>[k,a[k]])),days:[...new Set(a.days)].sort()};}
function orderTasks(rows,p){const rank=r=>({urgent:0,highlight:1,normal:2}[r.priority]??2),date=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999');return rows.filter(r=>p.showDone||!r.completedAt).sort((a,b)=>Number(!!a.completedAt)-Number(!!b.completedAt)||(p.sort==='name'?a.name.localeCompare(b.name,'pt-BR'):p.sort==='date'?date(a,b)||rank(a)-rank(b):rank(a)-rank(b)||date(a,b)));}
function updateActionPrefs(patch){const old=state.actionPrefs;state.actionPrefs=validateActionPrefs({...validateActionPrefs(old),...patch});if(!save()){state.actionPrefs=old;return false}return true;}
function actionSettings(){const d=floatingWindow('action-settings-window','Ações');if(d.querySelector('.action-settings-grid'))return;const body=el('div',undefined,d);body.className='floating-body appearance-grid action-settings-grid';function apply(p){if(updateActionPrefs(p)&&current==='Fazer')render(current);}function select(k,title,opts){const l=el('label',title,body),n=el('select',undefined,l);for(const [v,t] of opts)el('option',t,n).value=v;n.value=validateActionPrefs(state.actionPrefs)[k];n.onchange=()=>{apply({[k]:n.value});n.value=validateActionPrefs(state.actionPrefs)[k]};}select('priority','Prioridade padrão',[['normal','Normal'],['urgent','Urgente'],['highlight','Destaque']]);select('sort','Ordenação',[['priority','Prioridade'],['date','Data'],['name','Nome']]);const l=el('label',undefined,body),c=el('input',undefined,l);c.type='checkbox';c.checked=validateActionPrefs(state.actionPrefs).showDone;el('span','Exibir tarefas concluídas',l);c.onchange=()=>{apply({showDone:c.checked});c.checked=validateActionPrefs(state.actionPrefs).showDone};const f=el('fieldset',undefined,body);el('legend','Frequência padrão dos hábitos',f);const inputs=[];['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].forEach((t,i)=>{const l=el('label',t,f),n=el('input',undefined,l);n.type='checkbox';n.checked=validateActionPrefs(state.actionPrefs).days.includes(i);inputs.push(n);n.onchange=()=>{const days=inputs.flatMap((x,j)=>x.checked?[j]:[]);if(days.length)apply({days});inputs.forEach((x,j)=>x.checked=validateActionPrefs(state.actionPrefs).days.includes(j));};});for(const [k,t] of [['work','Foco (minutos)'],['rest','Pausa (minutos)']]){const n=field(body,t,'number',validateActionPrefs(state.actionPrefs)[k]);n.min=1;n.max=240;n.step=1;n.required=true;n.onchange=()=>{if(n.checkValidity())apply({[k]:Number(n.value)});n.value=validateActionPrefs(state.actionPrefs)[k]};}btn('Redefinir',body,()=>{apply(validateActionPrefs(null));d.remove();$(d.id+'-restore')?.remove();actionSettings()});}
function validatePreferences(v){const d={date:'br',hour:'24',number:'pt-BR',currency:'BRL',week:0,confirmDelete:true,gravitySpeed:5};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Preferências inválidas.');const a={...d,...v};if(!['br','iso','us'].includes(a.date)||!['24','12'].includes(a.hour)||!['pt-BR','en-US'].includes(a.number)||!['BRL','USD','EUR'].includes(a.currency)||![0,1].includes(a.week)||typeof a.confirmDelete!=='boolean'||!Number.isInteger(a.gravitySpeed)||a.gravitySpeed<0||a.gravitySpeed>100)throw Error('Preferências inválidas.');return Object.fromEntries(Object.keys(d).map(k=>[k,a[k]]));}
function regionalDate(t,p=validatePreferences(typeof state==='undefined'?null:state.preferences),options={}){
 if(t==null||t==='')return '—';
 let y,m,d;const civil=typeof t==='string'&&t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(civil){const check=new Date(t+'T00:00:00Z');if(!Number.isFinite(+check)||check.toISOString().slice(0,10)!==t)return '—';[,y,m,d]=civil;}
 else{const date=new Date(t);if(!Number.isFinite(+date))return '—';y=String(options.utc?date.getUTCFullYear():date.getFullYear()).padStart(4,'0');m=String((options.utc?date.getUTCMonth():date.getMonth())+1).padStart(2,'0');d=String(options.utc?date.getUTCDate():date.getDate()).padStart(2,'0');}
 if(options.precision==='month')return p.date==='iso'?y+'-'+m:m+'/'+y;
 if(options.precision==='short')return p.date==='iso'?m+'-'+d:p.date==='us'?m+'/'+d:d+'/'+m;
 return p.date==='iso'?y+'-'+m+'-'+d:p.date==='us'?m+'/'+d+'/'+y:d+'/'+m+'/'+y;
}
function regionalCronPeriod(layout,count,conflicts,p=validatePreferences(typeof state==='undefined'?null:state.preferences)){return (count?'Período: '+regionalDate(layout.start*86400000,p,{utc:true})+' — '+regionalDate(layout.end*86400000,p,{utc:true}):'Nenhuma etapa cadastrada.')+' · '+conflicts+' conflito(s)';}
function regionalClock(t,p=validatePreferences(typeof state==='undefined'?null:state.preferences)){
 if(typeof t!=='string'||!/^\d{2}:\d{2}(?::\d{2})?$/.test(t))return '—';
 const [h,m,ss]=t.split(':');if(+h>23||+m>59||ss!==undefined&&+ss>59)return '—';
 return p.hour==='12'?String(+h%12||12).padStart(2,'0')+':'+m+(ss?':'+ss:'')+' '+(+h>=12?'PM':'AM'):t;
}
function regionalTime(t,p=validatePreferences(typeof state==='undefined'?null:state.preferences)){if(t==null||t==='')return '—';const d=new Date(t);if(!Number.isFinite(+d))return '—';return regionalClock(String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),p);}
function regionalStamp(t,p=validatePreferences(typeof state==='undefined'?null:state.preferences)){const date=regionalDate(t,p);return date==='—'?date:date+' '+regionalTime(t,p);}
function regionalDatacalcText(text,p=validatePreferences(state.preferences)){return String(text).replace(/\b(\d{2})\/(\d{2})\/(\d{4})\b/g,(_,d,m,y)=>regionalDate(y+'-'+m+'-'+d,p));}
function regionalNumber(n,p=validatePreferences(state.preferences)){return n.toLocaleString(p.number);}
function regionalWeek(p=validatePreferences(state.preferences)){return Array.from({length:7},(_,i)=>(i+p.week)%7);}
function confirmRecordDelete(message){return !validatePreferences(state.preferences).confirmDelete||confirm(message);}
function regionalNativeInput(input){if(!['date','datetime-local','time'].includes(input.type))return;const p=validatePreferences(typeof state==='undefined'?null:state.preferences);input.lang=p.date==='us'?'en-US':p.date==='iso'?'en-CA':'pt-BR';}
function refreshRegionalViews(){
 if(typeof document==='undefined')return;
 if(typeof refreshCommittedViews==='function')refreshCommittedViews({background:true});
 for(const id of ['datacalc-window','cronografadora-window','memorizadora-window','periodizadora-window']){const tool=document.getElementById(id);try{tool?.refreshRegional?.();}catch(e){/* Reopening a tool will read the saved preference. */}}
 for(const i of document.querySelectorAll('input[type=date],input[type=datetime-local],input[type=time]'))regionalNativeInput(i);
 if(typeof ressignificarMounted!=='undefined')ressignificarMounted?.refreshRegional?.();
 try{document.getElementById('mapear-window')?.querySelector('iframe')?.contentWindow?.orbitarRefreshRegional?.();}catch{}
}
function updatePreferences(patch){const old=state.preferences;state.preferences=validatePreferences({...validatePreferences(old),...patch});if(!save()){state.preferences=old;return false;}if(Object.hasOwn(patch,'date')||Object.hasOwn(patch,'hour')||Object.hasOwn(patch,'week'))refreshRegionalViews();return true;}
function preferencesSettings(){const d=floatingWindow('preferences-window','Preferências');if(d.querySelector('.preferences-grid'))return;const body=el('div',undefined,d);body.className='floating-body appearance-grid preferences-grid';const preview=el('p','',body);function refresh(){const p=validatePreferences(state.preferences);preview.textContent=regionalDate(Date.now(),p)+' · '+regionalTime(Date.now(),p)+' · '+regionalNumber(1234.56,p)+' · '+p.currency;}function select(k,title,opts){const l=el('label',title,body),n=el('select',undefined,l);for(const [v,t] of opts)el('option',t,n).value=v;n.value=validatePreferences(state.preferences)[k];n.onchange=()=>{updatePreferences({[k]:k==='week'?Number(n.value):n.value});n.value=validatePreferences(state.preferences)[k];refresh();};}select('date','Data',[['br','DD/MM/AAAA'],['iso','AAAA-MM-DD'],['us','MM/DD/AAAA']]);select('hour','Hora',[['24','24 horas'],['12','12 horas']]);select('number','Números',[['pt-BR','1.234,56'],['en-US','1,234.56']]);select('currency','Moeda de referência',[['BRL','Real'],['USD','Dólar'],['EUR','Euro']]);select('week','Primeiro dia da semana',[['0','Domingo'],['1','Segunda']]);const l=el('label',undefined,body),n=el('input',undefined,l);n.type='checkbox';n.checked=validatePreferences(state.preferences).confirmDelete;el('span','Confirmar exclusão de registros',l);n.onchange=()=>{updatePreferences({confirmDelete:n.checked});n.checked=validatePreferences(state.preferences).confirmDelete;};btn('Redefinir',body,()=>{updatePreferences(validatePreferences(null));d.remove();$(d.id+'-restore')?.remove();preferencesSettings();});refresh();}
function validateInterface(v){const d={density:'normal',home:'Orbitar',restore:false,remember:true,tips:true,windows:{}};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Interface inválida.');const a={...d,...v};if(!['compact','normal','spacious'].includes(a.density)||!['Orbitar','Fazer','Habituar','Focar','Agendar','Lançar','Capturar','Avaliar','Ressignificar'].includes(a.home)||['restore','remember','tips'].some(k=>typeof a[k]!=='boolean')||!a.windows||typeof a.windows!=='object'||Array.isArray(a.windows))throw Error('Interface inválida.');const windows={};for(const [id,g] of Object.entries(a.windows)){if(!/^(calculator|datacalc|mapear|orcadora|cronografadora|memorizadora|conversora|periodizadora|netreviews)-window$/.test(id)||!g||!['open','collapsed','closed'].includes(g.status)||['left','top','width','height'].some(k=>!Number.isFinite(g[k])||Math.abs(g[k])>100000)||g.width<=0||g.height<=0)throw Error('Janela inválida.');windows[id]={left:g.left,top:g.top,width:g.width,height:g.height,status:g.status};}return {density:a.density,home:a.home,restore:a.restore,remember:a.remember,tips:a.tips,windows};}
function applyInterface(){applyAccessibility();const a=validateInterface(state.interface);document.documentElement.dataset.density=a.density;document.documentElement.classList.toggle('interface-no-tips',!a.tips);}
function updateInterface(patch){const old=state.interface;state.interface=validateInterface({...validateInterface(old),...patch});if(!save())state.interface=old;applyInterface();return state.interface!==old;}
function interfaceSettings(){const d=floatingWindow('interface-window','Interface');if(d.querySelector('.interface-grid'))return;const body=el('div',undefined,d);body.className='floating-body appearance-grid interface-grid';const a=validateInterface(state.interface);function select(k,title,opts){const l=el('label',title,body),n=el('select',undefined,l);for(const [v,t] of opts)el('option',t,n).value=v;n.value=a[k];n.onchange=()=>{updateInterface({[k]:n.value});n.value=validateInterface(state.interface)[k]};}function check(k,title){const l=el('label',undefined,body),n=el('input',undefined,l);n.type='checkbox';n.checked=a[k];el('span',title,l);n.onchange=()=>{updateInterface({[k]:n.checked});n.checked=validateInterface(state.interface)[k];if(k==='restore'||k==='remember')captureInterfaceWindows()};}select('density','Densidade',[['compact','Compacta'],['normal','Normal'],['spacious','Espaçosa']]);select('home','Página inicial',actionPages.map(p=>[p,p]));check('remember','Restaurar posição e dimensões da sessão');check('restore','Restaurar janelas na próxima sessão');check('tips','Exibir dicas contextuais');btn('Redefinir',body,()=>{updateInterface(validateInterface(null));d.remove();$(d.id+'-restore')?.remove();interfaceSettings()});}
function interfaceOpeners(){return {'calculator-window':openCalculator,'datacalc-window':openDatacalc,'mapear-window':openMapear,'orcadora-window':openOrcadora,'cronografadora-window':openCronografadora,'memorizadora-window':openMemorizadora,'conversora-window':openConversora,'periodizadora-window':openPeriodizadora,'netreviews-window':openNetReviews};}
function captureInterfaceWindows(){if(restoringInterface)return;const a=validateInterface(state.interface);if(!a.restore&&!a.remember)return;const windows={...a.windows};for(const id of Object.keys(interfaceOpeners())){const d=$(id);if(!d)continue;const status=d.dataset.windowState||'open',r=d.getBoundingClientRect();if(!d.hidden&&r.width>0&&r.height>0&&!d.querySelector('[aria-pressed="true"][aria-label*="aximiz"]'))windows[id]={left:r.left,top:r.top,width:r.width,height:r.height,status};else if(windows[id])windows[id]={...windows[id],status};}if(JSON.stringify(windows)!==JSON.stringify(a.windows))updateInterface({windows});}
function restoreInterfaceWindows(){const a=validateInterface(state.interface);if(!a.restore)return;restoringInterface=true;try{for(const [id,open] of Object.entries(interfaceOpeners())){const g=a.windows[id];if(!g||g.status==='closed')continue;open();const d=$(id);if(d&&a.remember&&d.interfacePlace)d.interfacePlace(g);else if(d&&a.remember){d.style.transform='none';d.style.left=Math.max(0,Math.min(innerWidth-d.offsetWidth,g.left))+'px';d.style.top=Math.max(appHeaderBottom(),Math.min(innerHeight-d.offsetHeight,g.top))+'px';}if(d&&g.status==='collapsed')setFloatingState(d,'collapsed');}}finally{restoringInterface=false}}
function validateAppearance(v){const d={mode:'light',font:'system',size:15,radius:6,strength:100,opacity:100,motion:true};if(v==null)return d;if(typeof v!=='object'||Array.isArray(v))throw Error('Aparência inválida.');const a={...d,...v};if(!['light','dark','auto'].includes(a.mode)||!['system','serif','mono'].includes(a.font)||typeof a.motion!=='boolean')throw Error('Aparência inválida.');for(const [k,min,max] of [['size',12,22],['radius',0,20],['strength',60,100],['opacity',85,100]])if(!Number.isInteger(a[k])||a[k]<min||a[k]>max)throw Error('Aparência inválida.');return Object.fromEntries(Object.keys(d).map(k=>[k,a[k]]))}
function gameCatalog(){return [{"id":"armas-01","category":"Armas","name":"Espada da Ação","description":"Artefato simbólico que representa ação.","price":300,"image":"./assets/loja/armas/01-espada-acao.png"},{"id":"armas-02","category":"Armas","name":"Arco do Foco","description":"Artefato simbólico que representa foco.","price":300,"image":"./assets/loja/armas/02-arco-foco.png"},{"id":"armas-03","category":"Armas","name":"Martelo da Disciplina","description":"Artefato simbólico que representa disciplina.","price":300,"image":"./assets/loja/armas/03-martelo-disciplina.png"},{"id":"armas-04","category":"Armas","name":"Lança da Constância","description":"Artefato simbólico que representa constância.","price":300,"image":"./assets/loja/armas/04-lanca-constancia.png"},{"id":"armas-05","category":"Armas","name":"Escudo do Equilíbrio","description":"Artefato simbólico que representa equilíbrio.","price":300,"image":"./assets/loja/armas/05-escudo-equilibrio.png"},{"id":"armas-06","category":"Armas","name":"Cajado da Descoberta","description":"Artefato simbólico que representa descoberta.","price":300,"image":"./assets/loja/armas/06-cajado-descoberta.png"},{"id":"armas-07","category":"Armas","name":"Grimório do Conhecimento","description":"Artefato simbólico que representa conhecimento.","price":300,"image":"./assets/loja/armas/07-grimorio-conhecimento.png"},{"id":"armas-08","category":"Armas","name":"Pincel da Criação","description":"Artefato simbólico que representa criação.","price":300,"image":"./assets/loja/armas/08-pincel-criacao.png"},{"id":"armas-09","category":"Armas","name":"Machado da Superação","description":"Artefato simbólico que representa superação.","price":300,"image":"./assets/loja/armas/09-machado-superacao.png"},{"id":"armas-10","category":"Armas","name":"Lanterna da Sabedoria","description":"Artefato simbólico que representa sabedoria.","price":300,"image":"./assets/loja/armas/10-lanterna-sabedoria.png"},{"id":"armas-11","category":"Armas","name":"Lira da Plenitude","description":"Artefato simbólico que representa plenitude.","price":300,"image":"./assets/loja/armas/11-lira-plenitude.png"},{"id":"armas-12","category":"Armas","name":"Ampulheta da Transcendência","description":"Artefato simbólico que representa transcendência.","price":300,"image":"./assets/loja/armas/12-ampulheta-transcendencia.png"},{"id":"elixires-01","category":"Elixires","name":"Elixir Foco","description":"Frasco colecionável que celebra foco.","price":100,"image":"./assets/loja/elixires/01-foco.png"},{"id":"elixires-02","category":"Elixires","name":"Elixir Disciplina","description":"Frasco colecionável que celebra disciplina.","price":100,"image":"./assets/loja/elixires/02-disciplina.png"},{"id":"elixires-03","category":"Elixires","name":"Elixir Motivação","description":"Frasco colecionável que celebra motivação.","price":100,"image":"./assets/loja/elixires/03-motivacao.png"},{"id":"elixires-04","category":"Elixires","name":"Elixir Persistência","description":"Frasco colecionável que celebra persistência.","price":100,"image":"./assets/loja/elixires/04-persistencia.png"},{"id":"elixires-05","category":"Elixires","name":"Elixir Coragem","description":"Frasco colecionável que celebra coragem.","price":100,"image":"./assets/loja/elixires/05-coragem.png"},{"id":"elixires-06","category":"Elixires","name":"Elixir Determinação","description":"Frasco colecionável que celebra determinação.","price":100,"image":"./assets/loja/elixires/06-determinacao.png"},{"id":"elixires-07","category":"Elixires","name":"Elixir Resiliência","description":"Frasco colecionável que celebra resiliência.","price":100,"image":"./assets/loja/elixires/07-resiliencia.png"},{"id":"elixires-08","category":"Elixires","name":"Elixir Superação","description":"Frasco colecionável que celebra superação.","price":100,"image":"./assets/loja/elixires/08-superacao.png"},{"id":"elixires-09","category":"Elixires","name":"Elixir Autoconfiança","description":"Frasco colecionável que celebra autoconfiança.","price":100,"image":"./assets/loja/elixires/09-autoconfianca.png"},{"id":"elixires-10","category":"Elixires","name":"Elixir Paciência","description":"Frasco colecionável que celebra paciência.","price":100,"image":"./assets/loja/elixires/10-paciencia.png"},{"id":"elixires-11","category":"Elixires","name":"Elixir Equilíbrio","description":"Frasco colecionável que celebra equilíbrio.","price":100,"image":"./assets/loja/elixires/11-equilibrio.png"},{"id":"elixires-12","category":"Elixires","name":"Elixir Serenidade","description":"Frasco colecionável que celebra serenidade.","price":100,"image":"./assets/loja/elixires/12-serenidade.png"},{"id":"elixires-13","category":"Elixires","name":"Elixir Clareza","description":"Frasco colecionável que celebra clareza.","price":100,"image":"./assets/loja/elixires/13-clareza.png"},{"id":"elixires-14","category":"Elixires","name":"Elixir Criatividade","description":"Frasco colecionável que celebra criatividade.","price":100,"image":"./assets/loja/elixires/14-criatividade.png"},{"id":"elixires-15","category":"Elixires","name":"Elixir Produtividade","description":"Frasco colecionável que celebra produtividade.","price":100,"image":"./assets/loja/elixires/15-produtividade.png"},{"id":"elixires-16","category":"Elixires","name":"Elixir Organização","description":"Frasco colecionável que celebra organização.","price":100,"image":"./assets/loja/elixires/16-organizacao.png"},{"id":"elixires-17","category":"Elixires","name":"Elixir Planejamento","description":"Frasco colecionável que celebra planejamento.","price":100,"image":"./assets/loja/elixires/17-planejamento.png"},{"id":"elixires-18","category":"Elixires","name":"Elixir Gestão","description":"Frasco colecionável que celebra gestão.","price":100,"image":"./assets/loja/elixires/18-gestao.png"},{"id":"elixires-19","category":"Elixires","name":"Elixir Aprendizado","description":"Frasco colecionável que celebra aprendizado.","price":100,"image":"./assets/loja/elixires/19-aprendizado.png"},{"id":"elixires-20","category":"Elixires","name":"Elixir Memória","description":"Frasco colecionável que celebra memória.","price":100,"image":"./assets/loja/elixires/20-memoria.png"},{"id":"elixires-21","category":"Elixires","name":"Elixir Concentração","description":"Frasco colecionável que celebra concentração.","price":100,"image":"./assets/loja/elixires/21-concentracao.png"},{"id":"elixires-22","category":"Elixires","name":"Elixir Inteligência","description":"Frasco colecionável que celebra inteligência.","price":100,"image":"./assets/loja/elixires/22-inteligencia.png"},{"id":"elixires-23","category":"Elixires","name":"Elixir Sabedoria","description":"Frasco colecionável que celebra sabedoria.","price":100,"image":"./assets/loja/elixires/23-sabedoria.png"},{"id":"elixires-24","category":"Elixires","name":"Elixir Reflexão","description":"Frasco colecionável que celebra reflexão.","price":100,"image":"./assets/loja/elixires/24-reflexao.png"},{"id":"elixires-25","category":"Elixires","name":"Elixir Autoconhecimento","description":"Frasco colecionável que celebra autoconhecimento.","price":100,"image":"./assets/loja/elixires/25-autoconhecimento.png"},{"id":"elixires-26","category":"Elixires","name":"Elixir Propósito","description":"Frasco colecionável que celebra propósito.","price":100,"image":"./assets/loja/elixires/26-proposito.png"},{"id":"elixires-27","category":"Elixires","name":"Elixir Evolução","description":"Frasco colecionável que celebra evolução.","price":100,"image":"./assets/loja/elixires/27-evolucao.png"},{"id":"elixires-28","category":"Elixires","name":"Elixir Saúde","description":"Frasco colecionável que celebra saúde.","price":100,"image":"./assets/loja/elixires/28-saude.png"},{"id":"elixires-29","category":"Elixires","name":"Elixir Energia","description":"Frasco colecionável que celebra energia.","price":100,"image":"./assets/loja/elixires/29-energia.png"},{"id":"elixires-30","category":"Elixires","name":"Elixir Vitalidade","description":"Frasco colecionável que celebra vitalidade.","price":100,"image":"./assets/loja/elixires/30-vitalidade.png"},{"id":"elixires-31","category":"Elixires","name":"Elixir Sono","description":"Frasco colecionável que celebra sono.","price":100,"image":"./assets/loja/elixires/31-sono.png"},{"id":"elixires-32","category":"Elixires","name":"Elixir Recuperação","description":"Frasco colecionável que celebra recuperação.","price":100,"image":"./assets/loja/elixires/32-recuperacao.png"},{"id":"elixires-33","category":"Elixires","name":"Elixir Bem-estar","description":"Frasco colecionável que celebra bem-estar.","price":100,"image":"./assets/loja/elixires/33-bem-estar.png"},{"id":"elixires-34","category":"Elixires","name":"Elixir Alegria","description":"Frasco colecionável que celebra alegria.","price":100,"image":"./assets/loja/elixires/34-alegria.png"},{"id":"elixires-35","category":"Elixires","name":"Elixir Gratidao","description":"Frasco colecionável que celebra gratidao.","price":100,"image":"./assets/loja/elixires/35-gratidao.png"},{"id":"elixires-36","category":"Elixires","name":"Elixir Relacionamento","description":"Frasco colecionável que celebra relacionamento.","price":100,"image":"./assets/loja/elixires/36-relacionamento.png"},{"id":"jaquetas-01","category":"Jaquetas","name":"Jaqueta Despertar","description":"Vestimenta colecionável que simboliza despertar.","price":500,"image":"./assets/loja/jaquetas/01-despertar.png"},{"id":"jaquetas-02","category":"Jaquetas","name":"Jaqueta Intenção","description":"Vestimenta colecionável que simboliza intenção.","price":500,"image":"./assets/loja/jaquetas/02-intencao.png"},{"id":"jaquetas-03","category":"Jaquetas","name":"Jaqueta Disciplina","description":"Vestimenta colecionável que simboliza disciplina.","price":500,"image":"./assets/loja/jaquetas/03-disciplina.png"},{"id":"jaquetas-04","category":"Jaquetas","name":"Jaqueta Constância","description":"Vestimenta colecionável que simboliza constância.","price":500,"image":"./assets/loja/jaquetas/04-constancia.png"},{"id":"jaquetas-05","category":"Jaquetas","name":"Jaqueta Equilíbrio","description":"Vestimenta colecionável que simboliza equilíbrio.","price":500,"image":"./assets/loja/jaquetas/05-equilibrio.png"},{"id":"jaquetas-06","category":"Jaquetas","name":"Jaqueta Descoberta","description":"Vestimenta colecionável que simboliza descoberta.","price":500,"image":"./assets/loja/jaquetas/06-descoberta.png"},{"id":"jaquetas-07","category":"Jaquetas","name":"Jaqueta Conhecimento","description":"Vestimenta colecionável que simboliza conhecimento.","price":500,"image":"./assets/loja/jaquetas/07-conhecimento.png"},{"id":"jaquetas-08","category":"Jaquetas","name":"Jaqueta Criação","description":"Vestimenta colecionável que simboliza criação.","price":500,"image":"./assets/loja/jaquetas/08-criacao.png"},{"id":"jaquetas-09","category":"Jaquetas","name":"Jaqueta Superação","description":"Vestimenta colecionável que simboliza superação.","price":500,"image":"./assets/loja/jaquetas/09-superacao.png"},{"id":"jaquetas-10","category":"Jaquetas","name":"Jaqueta Sabedoria","description":"Vestimenta colecionável que simboliza sabedoria.","price":500,"image":"./assets/loja/jaquetas/10-sabedoria.png"},{"id":"jaquetas-11","category":"Jaquetas","name":"Jaqueta Plenitude","description":"Vestimenta colecionável que simboliza plenitude.","price":500,"image":"./assets/loja/jaquetas/11-plenitude.png"},{"id":"jaquetas-12","category":"Jaquetas","name":"Jaqueta Transcendência","description":"Vestimenta colecionável que simboliza transcendência.","price":500,"image":"./assets/loja/jaquetas/12-transcendencia.png"}];}
function galleryRooms(){return [{"id":"cosmos","name":"Cosmos","door":"./assets/galeria/portas/01-cosmos.png","works":[{"id":"cosmos-01","image":"./assets/galeria/cosmos/01-galaxia-espiral.png","title":"Galaxia espiral"},{"id":"cosmos-02","image":"./assets/galeria/cosmos/02-pilares-estelares.png","title":"Pilares estelares"},{"id":"cosmos-03","image":"./assets/galeria/cosmos/03-eclipse.png","title":"Eclipse"},{"id":"cosmos-04","image":"./assets/galeria/cosmos/04-nebulosa.png","title":"Nebulosa"},{"id":"cosmos-05","image":"./assets/galeria/cosmos/05-planeta-anelado.png","title":"Planeta anelado"},{"id":"cosmos-06","image":"./assets/galeria/cosmos/06-buraco-negro.png","title":"Buraco negro"},{"id":"cosmos-07","image":"./assets/galeria/cosmos/07-galaxias-em-colisao.png","title":"Galaxias em colisao"},{"id":"cosmos-08","image":"./assets/galeria/cosmos/08-supernova.png","title":"Supernova"},{"id":"cosmos-09","image":"./assets/galeria/cosmos/09-bercario-estelar.png","title":"Bercario estelar"},{"id":"cosmos-10","image":"./assets/galeria/cosmos/10-sistema-planetario.png","title":"Sistema planetario"},{"id":"cosmos-11","image":"./assets/galeria/cosmos/11-teia-cosmica.png","title":"Teia cosmica"},{"id":"cosmos-12","image":"./assets/galeria/cosmos/12-aglomerado-de-galaxias.png","title":"Aglomerado de galaxias"}]},{"id":"mundos","name":"Mundos","door":"./assets/galeria/portas/02-mundos.png","works":[{"id":"mundos-01","image":"./assets/galeria/mundos/01-montanhas-alienigenas.png","title":"Montanhas alienigenas"},{"id":"mundos-02","image":"./assets/galeria/mundos/02-cidade-suspensa.png","title":"Cidade suspensa"},{"id":"mundos-03","image":"./assets/galeria/mundos/03-civilizacao-das-cupulas.png","title":"Civilizacao das cupulas"},{"id":"mundos-04","image":"./assets/galeria/mundos/04-mundo-glacial.png","title":"Mundo glacial"},{"id":"mundos-05","image":"./assets/galeria/mundos/05-planeta-vulcanico.png","title":"Planeta vulcanico"},{"id":"mundos-06","image":"./assets/galeria/mundos/06-floresta-de-gigantes.png","title":"Floresta de gigantes"},{"id":"mundos-07","image":"./assets/galeria/mundos/07-deserto-extraterrestre.png","title":"Deserto extraterrestre"},{"id":"mundos-08","image":"./assets/galeria/mundos/08-costa-alienigena.png","title":"Costa alienigena"},{"id":"mundos-09","image":"./assets/galeria/mundos/09-vale-dos-cristais.png","title":"Vale dos cristais"},{"id":"mundos-10","image":"./assets/galeria/mundos/10-ilhas-flutuantes.png","title":"Ilhas flutuantes"},{"id":"mundos-11","image":"./assets/galeria/mundos/11-horizonte-anelado.png","title":"Horizonte anelado"},{"id":"mundos-12","image":"./assets/galeria/mundos/12-cavernas-colossais.png","title":"Cavernas colossais"}]},{"id":"natureza","name":"Natureza","door":"./assets/galeria/portas/03-natureza.png","works":[{"id":"natureza-01","image":"./assets/galeria/natureza/01-montanhas.png","title":"Montanhas"},{"id":"natureza-02","image":"./assets/galeria/natureza/02-cachoeira.png","title":"Cachoeira"},{"id":"natureza-03","image":"./assets/galeria/natureza/03-arvore-ancestral.png","title":"Arvore ancestral"},{"id":"natureza-04","image":"./assets/galeria/natureza/04-litoral.png","title":"Litoral"},{"id":"natureza-05","image":"./assets/galeria/natureza/05-dunas.png","title":"Dunas"},{"id":"natureza-06","image":"./assets/galeria/natureza/06-aurora.png","title":"Aurora"},{"id":"natureza-07","image":"./assets/galeria/natureza/07-floresta-tropical.png","title":"Floresta tropical"},{"id":"natureza-08","image":"./assets/galeria/natureza/08-girassois.png","title":"Girassois"},{"id":"natureza-09","image":"./assets/galeria/natureza/09-tempestade.png","title":"Tempestade"},{"id":"natureza-10","image":"./assets/galeria/natureza/10-lago-sereno.png","title":"Lago sereno"},{"id":"natureza-11","image":"./assets/galeria/natureza/11-geleira.png","title":"Geleira"},{"id":"natureza-12","image":"./assets/galeria/natureza/12-vulcao.png","title":"Vulcao"}]},{"id":"abismos","name":"Abismos","door":"./assets/galeria/portas/04-abismos.png","works":[{"id":"abismos-01","image":"./assets/galeria/abismos/01-baleias.png","title":"Baleias"},{"id":"abismos-02","image":"./assets/galeria/abismos/02-aguas-vivas.png","title":"Aguas vivas"},{"id":"abismos-03","image":"./assets/galeria/abismos/03-recife.png","title":"Recife"},{"id":"abismos-04","image":"./assets/galeria/abismos/04-naufragio.png","title":"Naufragio"},{"id":"abismos-05","image":"./assets/galeria/abismos/05-polvo.png","title":"Polvo"},{"id":"abismos-06","image":"./assets/galeria/abismos/06-peixe-abissal.png","title":"Peixe abissal"},{"id":"abismos-07","image":"./assets/galeria/abismos/07-manta.png","title":"Manta"},{"id":"abismos-08","image":"./assets/galeria/abismos/08-caverna.png","title":"Caverna"},{"id":"abismos-09","image":"./assets/galeria/abismos/09-cardume.png","title":"Cardume"},{"id":"abismos-10","image":"./assets/galeria/abismos/10-fontes-hidrotermais.png","title":"Fontes hidrotermais"},{"id":"abismos-11","image":"./assets/galeria/abismos/11-fossa-abissal.png","title":"Fossa abissal"},{"id":"abismos-12","image":"./assets/galeria/abismos/12-ruinas-submersas.png","title":"Ruinas submersas"}]},{"id":"consciencia","name":"Consciência","door":"./assets/galeria/portas/09-consciencia.png","works":[{"id":"consciencia-01","image":"./assets/galeria/consciencia/01-mente-cosmica.png","title":"Mente cosmica"},{"id":"consciencia-02","image":"./assets/galeria/consciencia/02-pensamento.png","title":"Pensamento"},{"id":"consciencia-03","image":"./assets/galeria/consciencia/03-meditacao.png","title":"Meditacao"},{"id":"consciencia-04","image":"./assets/galeria/consciencia/04-identidade.png","title":"Identidade"},{"id":"consciencia-05","image":"./assets/galeria/consciencia/05-portal-interior.png","title":"Portal interior"},{"id":"consciencia-06","image":"./assets/galeria/consciencia/06-conexoes-neurais.png","title":"Conexoes neurais"},{"id":"consciencia-07","image":"./assets/galeria/consciencia/07-arvore-do-conhecimento.png","title":"Arvore do conhecimento"},{"id":"consciencia-08","image":"./assets/galeria/consciencia/08-paisagem-interior.png","title":"Paisagem interior"},{"id":"consciencia-09","image":"./assets/galeria/consciencia/09-tempo-interior.png","title":"Tempo interior"},{"id":"consciencia-10","image":"./assets/galeria/consciencia/10-superacao.png","title":"Superacao"},{"id":"consciencia-11","image":"./assets/galeria/consciencia/11-serenidade.png","title":"Serenidade"},{"id":"consciencia-12","image":"./assets/galeria/consciencia/12-despertar.png","title":"Despertar"}]},{"id":"sonhos","name":"Sonhos","door":"./assets/galeria/portas/07-sonhos.png","works":[{"id":"sonhos-01","image":"./assets/galeria/sonhos/01-janela-dos-sonhos.png","title":"Janela dos sonhos"},{"id":"sonhos-02","image":"./assets/galeria/sonhos/02-castelo-flutuante.png","title":"Castelo flutuante"},{"id":"sonhos-03","image":"./assets/galeria/sonhos/03-portal-onirico.png","title":"Portal onirico"},{"id":"sonhos-04","image":"./assets/galeria/sonhos/04-baloes-no-infinito.png","title":"Baloes no infinito"},{"id":"sonhos-05","image":"./assets/galeria/sonhos/05-escadaria-lunar.png","title":"Escadaria lunar"},{"id":"sonhos-06","image":"./assets/galeria/sonhos/06-sonhadora.png","title":"Sonhadora"},{"id":"sonhos-07","image":"./assets/galeria/sonhos/07-tempo-liquido.png","title":"Tempo liquido"},{"id":"sonhos-08","image":"./assets/galeria/sonhos/08-labirinto.png","title":"Labirinto"},{"id":"sonhos-09","image":"./assets/galeria/sonhos/09-arvore-do-espelho.png","title":"Arvore do espelho"},{"id":"sonhos-10","image":"./assets/galeria/sonhos/10-baleias-celestes.png","title":"Baleias celestes"},{"id":"sonhos-11","image":"./assets/galeria/sonhos/11-cidade-das-nuvens.png","title":"Cidade das nuvens"},{"id":"sonhos-12","image":"./assets/galeria/sonhos/12-porta-de-cristal.png","title":"Porta de cristal"}]},{"id":"geometria","name":"Geometria","door":"./assets/galeria/portas/08-geometria.png","works":[{"id":"geometria-01","image":"./assets/galeria/geometria/01-geometria-cosmica.png","title":"Geometria cosmica"},{"id":"geometria-02","image":"./assets/galeria/geometria/02-espiral-fractal.png","title":"Espiral fractal"},{"id":"geometria-03","image":"./assets/galeria/geometria/03-triangulo-impossivel.png","title":"Triangulo impossivel"},{"id":"geometria-04","image":"./assets/galeria/geometria/04-curvatura-espacial.png","title":"Curvatura espacial"},{"id":"geometria-05","image":"./assets/galeria/geometria/05-fractal-mandelbrot.png","title":"Fractal mandelbrot"},{"id":"geometria-06","image":"./assets/galeria/geometria/06-aneis-entrelaçados.png","title":"Aneis entrelaçados"},{"id":"geometria-07","image":"./assets/galeria/geometria/07-estrela-poliedrica.png","title":"Estrela poliedrica"},{"id":"geometria-08","image":"./assets/galeria/geometria/08-corredor-cubico.png","title":"Corredor cubico"},{"id":"geometria-09","image":"./assets/galeria/geometria/09-flor-da-vida.png","title":"Flor da vida"},{"id":"geometria-10","image":"./assets/galeria/geometria/10-piramide-fractal.png","title":"Piramide fractal"},{"id":"geometria-11","image":"./assets/galeria/geometria/11-vortice-geometrico.png","title":"Vortice geometrico"},{"id":"geometria-12","image":"./assets/galeria/geometria/12-cristal-hexagonal.png","title":"Cristal hexagonal"}]},{"id":"futuros","name":"Futuros","door":"./assets/galeria/portas/10-futuros.png","works":[{"id":"futuros-01","image":"./assets/galeria/futuros/01-metropole.png","title":"Metropole"},{"id":"futuros-02","image":"./assets/galeria/futuros/02-androide.png","title":"Androide"},{"id":"futuros-03","image":"./assets/galeria/futuros/03-biodomos.png","title":"Biodomos"},{"id":"futuros-04","image":"./assets/galeria/futuros/04-estacao-orbital.png","title":"Estacao orbital"},{"id":"futuros-05","image":"./assets/galeria/futuros/05-explorador.png","title":"Explorador"},{"id":"futuros-06","image":"./assets/galeria/futuros/06-reator-quantico.png","title":"Reator quantico"},{"id":"futuros-07","image":"./assets/galeria/futuros/07-cidade-aerea.png","title":"Cidade aerea"},{"id":"futuros-08","image":"./assets/galeria/futuros/08-horizonte-espacial.png","title":"Horizonte espacial"},{"id":"futuros-09","image":"./assets/galeria/futuros/09-biotecnologia.png","title":"Biotecnologia"},{"id":"futuros-10","image":"./assets/galeria/futuros/10-energia-renovavel.png","title":"Energia renovavel"},{"id":"futuros-11","image":"./assets/galeria/futuros/11-trem-magnetico.png","title":"Trem magnetico"},{"id":"futuros-12","image":"./assets/galeria/futuros/12-futuro-harmonioso.png","title":"Futuro harmonioso"}]},{"id":"mitos","name":"Mitos","door":"./assets/galeria/portas/06-mitos.png","works":[{"id":"mitos-01","image":"./assets/galeria/mitos/01-zeus.png","title":"Zeus"},{"id":"mitos-02","image":"./assets/galeria/mitos/02-atena.png","title":"Atena"},{"id":"mitos-03","image":"./assets/galeria/mitos/03-odin.png","title":"Odin"},{"id":"mitos-04","image":"./assets/galeria/mitos/04-dragao-ocidental.png","title":"Dragao ocidental"},{"id":"mitos-05","image":"./assets/galeria/mitos/05-anubis.png","title":"Anubis"},{"id":"mitos-06","image":"./assets/galeria/mitos/06-dragao-oriental.png","title":"Dragao oriental"},{"id":"mitos-07","image":"./assets/galeria/mitos/07-medusa.png","title":"Medusa"},{"id":"mitos-08","image":"./assets/galeria/mitos/08-pegaso.png","title":"Pegaso"},{"id":"mitos-09","image":"./assets/galeria/mitos/09-guardiao-celta.png","title":"Guardiao celta"},{"id":"mitos-10","image":"./assets/galeria/mitos/10-sereia.png","title":"Sereia"},{"id":"mitos-11","image":"./assets/galeria/mitos/11-fenix.png","title":"Fenix"},{"id":"mitos-12","image":"./assets/galeria/mitos/12-minotauro.png","title":"Minotauro"}]},{"id":"essencias","name":"Essências","door":"./assets/galeria/portas/11-essencias.png","works":[{"id":"essencias-01","image":"./assets/galeria/essencias/01-quatro-elementos.png","title":"Quatro elementos"},{"id":"essencias-02","image":"./assets/galeria/essencias/02-cristais.png","title":"Cristais"},{"id":"essencias-03","image":"./assets/galeria/essencias/03-pureza.png","title":"Pureza"},{"id":"essencias-04","image":"./assets/galeria/essencias/04-arvore-da-vida.png","title":"Arvore da vida"},{"id":"essencias-05","image":"./assets/galeria/essencias/05-ar.png","title":"Ar"},{"id":"essencias-06","image":"./assets/galeria/essencias/06-fogo.png","title":"Fogo"},{"id":"essencias-07","image":"./assets/galeria/essencias/07-agua.png","title":"Agua"},{"id":"essencias-08","image":"./assets/galeria/essencias/08-terra.png","title":"Terra"},{"id":"essencias-09","image":"./assets/galeria/essencias/09-sol.png","title":"Sol"},{"id":"essencias-10","image":"./assets/galeria/essencias/10-lua.png","title":"Lua"},{"id":"essencias-11","image":"./assets/galeria/essencias/11-equilibrio.png","title":"Equilibrio"},{"id":"essencias-12","image":"./assets/galeria/essencias/12-infinito.png","title":"Infinito"}]},{"id":"tempo","name":"Tempo","door":"./assets/galeria/portas/05-tempo.png","works":[{"id":"tempo-01","image":"./assets/galeria/tempo/01-ampulheta-cosmica.png","title":"Ampulheta cosmica"},{"id":"tempo-02","image":"./assets/galeria/tempo/02-espiral-do-tempo.png","title":"Espiral do tempo"},{"id":"tempo-03","image":"./assets/galeria/tempo/03-portal-temporal.png","title":"Portal temporal"},{"id":"tempo-04","image":"./assets/galeria/tempo/04-fases-lunares.png","title":"Fases lunares"},{"id":"tempo-05","image":"./assets/galeria/tempo/05-tempo-fragmentado.png","title":"Tempo fragmentado"},{"id":"tempo-06","image":"./assets/galeria/tempo/06-ciclos-da-vida.png","title":"Ciclos da vida"},{"id":"tempo-07","image":"./assets/galeria/tempo/07-esfera-armilar.png","title":"Esfera armilar"},{"id":"tempo-08","image":"./assets/galeria/tempo/08-relogio-solar.png","title":"Relogio solar"},{"id":"tempo-09","image":"./assets/galeria/tempo/09-trem-do-tempo.png","title":"Trem do tempo"},{"id":"tempo-10","image":"./assets/galeria/tempo/10-arcos-das-eras.png","title":"Arcos das eras"},{"id":"tempo-11","image":"./assets/galeria/tempo/11-guardiao-do-tempo.png","title":"Guardiao do tempo"},{"id":"tempo-12","image":"./assets/galeria/tempo/12-ouroboros.png","title":"Ouroboros"}]},{"id":"jornadas","name":"Jornadas","door":"./assets/galeria/portas/12-jornadas.png","works":[{"id":"jornadas-01","image":"./assets/galeria/jornadas/01-primeiro-passo.png","title":"Primeiro passo"},{"id":"jornadas-02","image":"./assets/galeria/jornadas/02-caminho-da-conquista.png","title":"Caminho da conquista"},{"id":"jornadas-03","image":"./assets/galeria/jornadas/03-portal-da-descoberta.png","title":"Portal da descoberta"},{"id":"jornadas-04","image":"./assets/galeria/jornadas/04-navegacao-celeste.png","title":"Navegacao celeste"},{"id":"jornadas-05","image":"./assets/galeria/jornadas/05-bussola.png","title":"Bussola"},{"id":"jornadas-06","image":"./assets/galeria/jornadas/06-encruzilhada.png","title":"Encruzilhada"},{"id":"jornadas-07","image":"./assets/galeria/jornadas/07-travessia.png","title":"Travessia"},{"id":"jornadas-08","image":"./assets/galeria/jornadas/08-voo-da-liberdade.png","title":"Voo da liberdade"},{"id":"jornadas-09","image":"./assets/galeria/jornadas/09-portal-ancestral.png","title":"Portal ancestral"},{"id":"jornadas-10","image":"./assets/galeria/jornadas/10-contemplacao.png","title":"Contemplacao"},{"id":"jornadas-11","image":"./assets/galeria/jornadas/11-ascensao.png","title":"Ascensao"},{"id":"jornadas-12","image":"./assets/galeria/jornadas/12-novo-horizonte.png","title":"Novo horizonte"}]}];}
function galleryWorks(){return galleryRooms().flatMap(r=>r.works);}
function validateGallery(v){const ids=new Set(galleryWorks().map(x=>x.id));const completed=Array.isArray(v?.completed)?[...new Set(v.completed.filter(x=>ids.has(x)))]:[];const active=ids.has(v?.active)&&!completed.includes(v.active)?v.active:null;const tiles=active&&Array.isArray(v?.tiles)?[...new Set(v.tiles.filter(x=>Number.isInteger(x)&&x>=0&&x<48))].slice(0,47):[];return {completed,active,tiles};}
function galleryDraw(completed){const pool=galleryWorks().filter(x=>!completed.includes(x.id));return pool.length?pool[Math.floor(Math.random()*pool.length)].id:null;}
function galleryStart(){const p=validateGameProfile(state.gameProfile),g=p.gallery;if(!p.enabled||g.active||g.completed.length===144)return false;return updateGameProfile({gallery:{...g,active:galleryDraw(g.completed),tiles:[]}});}
function galleryBuyTile(index){const p=validateGameProfile(state.gameProfile),g=p.gallery;if(!p.enabled||p.xp<10||!g.active||!Number.isInteger(index)||index<0||index>=48||g.tiles.includes(index))return false;const tiles=[...g.tiles,index];let next={...g,tiles};if(tiles.length===48){const completed=[...g.completed,g.active];next={completed,active:galleryDraw(completed),tiles:[]};}return updateGameProfile({xp:p.xp-10,xpSpent:p.xpSpent+10,gallery:next});}
function gameAwards(){return [{"id": "emblemas-1", "name": "Emblema — Despertar", "image": "./assets/condecoracoes/emblemas/01-despertar.png", "price": 0, "description": "Condecoração da fase 1.", "phase": 1}, {"id": "insignias-1", "name": "Insígnia — Clareza", "image": "./assets/condecoracoes/insignias/01-clareza.png", "price": 0, "description": "Condecoração da fase 1.", "phase": 1}, {"id": "medalhas-1", "name": "Medalha — Despertar", "image": "./assets/condecoracoes/medalhas/01-despertar.png", "price": 0, "description": "Condecoração da fase 1.", "phase": 1}, {"id": "emblemas-2", "name": "Emblema — Intencao", "image": "./assets/condecoracoes/emblemas/02-intencao.png", "price": 0, "description": "Condecoração da fase 2.", "phase": 2}, {"id": "insignias-2", "name": "Insígnia — Foco", "image": "./assets/condecoracoes/insignias/02-foco.png", "price": 0, "description": "Condecoração da fase 2.", "phase": 2}, {"id": "medalhas-2", "name": "Medalha — Intencao", "image": "./assets/condecoracoes/medalhas/02-intencao.png", "price": 0, "description": "Condecoração da fase 2.", "phase": 2}, {"id": "emblemas-3", "name": "Emblema — Disciplina", "image": "./assets/condecoracoes/emblemas/03-disciplina.png", "price": 0, "description": "Condecoração da fase 3.", "phase": 3}, {"id": "insignias-3", "name": "Insígnia — Pratica", "image": "./assets/condecoracoes/insignias/03-pratica.png", "price": 0, "description": "Condecoração da fase 3.", "phase": 3}, {"id": "medalhas-3", "name": "Medalha — Disciplina", "image": "./assets/condecoracoes/medalhas/03-disciplina.png", "price": 0, "description": "Condecoração da fase 3.", "phase": 3}, {"id": "emblemas-4", "name": "Emblema — Constancia", "image": "./assets/condecoracoes/emblemas/04-constancia.png", "price": 0, "description": "Condecoração da fase 4.", "phase": 4}, {"id": "insignias-4", "name": "Insígnia — Ritmo", "image": "./assets/condecoracoes/insignias/04-ritmo.png", "price": 0, "description": "Condecoração da fase 4.", "phase": 4}, {"id": "medalhas-4", "name": "Medalha — Constancia", "image": "./assets/condecoracoes/medalhas/04-constancia.png", "price": 0, "description": "Condecoração da fase 4.", "phase": 4}, {"id": "emblemas-5", "name": "Emblema — Equilibrio", "image": "./assets/condecoracoes/emblemas/05-equilibrio.png", "price": 0, "description": "Condecoração da fase 5.", "phase": 5}, {"id": "insignias-5", "name": "Insígnia — Harmonia", "image": "./assets/condecoracoes/insignias/05-harmonia.png", "price": 0, "description": "Condecoração da fase 5.", "phase": 5}, {"id": "medalhas-5", "name": "Medalha — Equilibrio", "image": "./assets/condecoracoes/medalhas/05-equilibrio.png", "price": 0, "description": "Condecoração da fase 5.", "phase": 5}, {"id": "emblemas-6", "name": "Emblema — Descoberta", "image": "./assets/condecoracoes/emblemas/06-descoberta.png", "price": 0, "description": "Condecoração da fase 6.", "phase": 6}, {"id": "insignias-6", "name": "Insígnia — Investigacao", "image": "./assets/condecoracoes/insignias/06-investigacao.png", "price": 0, "description": "Condecoração da fase 6.", "phase": 6}, {"id": "medalhas-6", "name": "Medalha — Descoberta", "image": "./assets/condecoracoes/medalhas/06-descoberta.png", "price": 0, "description": "Condecoração da fase 6.", "phase": 6}, {"id": "emblemas-7", "name": "Emblema — Conhecimento", "image": "./assets/condecoracoes/emblemas/07-conhecimento.png", "price": 0, "description": "Condecoração da fase 7.", "phase": 7}, {"id": "insignias-7", "name": "Insígnia — Sintese", "image": "./assets/condecoracoes/insignias/07-sintese.png", "price": 0, "description": "Condecoração da fase 7.", "phase": 7}, {"id": "medalhas-7", "name": "Medalha — Conhecimento", "image": "./assets/condecoracoes/medalhas/07-conhecimento.png", "price": 0, "description": "Condecoração da fase 7.", "phase": 7}, {"id": "emblemas-8", "name": "Emblema — Criacao", "image": "./assets/condecoracoes/emblemas/08-criacao.png", "price": 0, "description": "Condecoração da fase 8.", "phase": 8}, {"id": "insignias-8", "name": "Insígnia — Expressao", "image": "./assets/condecoracoes/insignias/08-expressao.png", "price": 0, "description": "Condecoração da fase 8.", "phase": 8}, {"id": "medalhas-8", "name": "Medalha — Criacao", "image": "./assets/condecoracoes/medalhas/08-criacao.png", "price": 0, "description": "Condecoração da fase 8.", "phase": 8}, {"id": "emblemas-9", "name": "Emblema — Superacao", "image": "./assets/condecoracoes/emblemas/09-superacao.png", "price": 0, "description": "Condecoração da fase 9.", "phase": 9}, {"id": "insignias-9", "name": "Insígnia — Resiliencia", "image": "./assets/condecoracoes/insignias/09-resiliencia.png", "price": 0, "description": "Condecoração da fase 9.", "phase": 9}, {"id": "medalhas-9", "name": "Medalha — Superacao", "image": "./assets/condecoracoes/medalhas/09-superacao.png", "price": 0, "description": "Condecoração da fase 9.", "phase": 9}, {"id": "emblemas-10", "name": "Emblema — Sabedoria", "image": "./assets/condecoracoes/emblemas/10-sabedoria.png", "price": 0, "description": "Condecoração da fase 10.", "phase": 10}, {"id": "insignias-10", "name": "Insígnia — Discernimento", "image": "./assets/condecoracoes/insignias/10-discernimento.png", "price": 0, "description": "Condecoração da fase 10.", "phase": 10}, {"id": "medalhas-10", "name": "Medalha — Sabedoria", "image": "./assets/condecoracoes/medalhas/10-sabedoria.png", "price": 0, "description": "Condecoração da fase 10.", "phase": 10}, {"id": "emblemas-11", "name": "Emblema — Plenitude", "image": "./assets/condecoracoes/emblemas/11-plenitude.png", "price": 0, "description": "Condecoração da fase 11.", "phase": 11}, {"id": "insignias-11", "name": "Insígnia — Inteireza", "image": "./assets/condecoracoes/insignias/11-inteireza.png", "price": 0, "description": "Condecoração da fase 11.", "phase": 11}, {"id": "medalhas-11", "name": "Medalha — Plenitude", "image": "./assets/condecoracoes/medalhas/11-plenitude.png", "price": 0, "description": "Condecoração da fase 11.", "phase": 11}, {"id": "emblemas-12", "name": "Emblema — Transcendencia", "image": "./assets/condecoracoes/emblemas/12-transcendencia.png", "price": 0, "description": "Condecoração da fase 12.", "phase": 12}, {"id": "insignias-12", "name": "Insígnia — Legado", "image": "./assets/condecoracoes/insignias/12-legado.png", "price": 0, "description": "Condecoração da fase 12.", "phase": 12}, {"id": "medalhas-12", "name": "Medalha — Transcendencia", "image": "./assets/condecoracoes/medalhas/12-transcendencia.png", "price": 0, "description": "Condecoração da fase 12.", "phase": 12}];}
function gameRates(){return {'Focar':25,'Habituar':20,'Fazer':15,'Lançar':10,'Agendar':5};}
const GAME_RATES=gameRates();
function gameProgress(p){const ms=Math.min(5760*3600000,Math.max(0,p.activityMs||0));return {ms,earned:Math.floor((p.xpUnits??ms*15)/3600000),phases:Math.floor(ms/(480*3600000))};}
// Consolidate historical credit intervals without counting simultaneous actions twice.
function gameCoverage(credits){const edges=new Map(),counts={};for(const x of credits){for(const [t,d] of [[x.start,1],[x.end,-1]]){if(!edges.has(t))edges.set(t,[]);edges.get(t).push([x.rate,d]);}}let last=null,ms=0,units=0;for(const t of [...edges.keys()].sort((a,b)=>a-b)){const rate=Math.max(0,...Object.keys(counts).map(Number).filter(r=>counts[r]>0));if(last!==null&&rate){ms+=t-last;units+=(t-last)*rate;}for(const [r,d] of edges.get(t))counts[r]=(counts[r]||0)+d;last=t;}return {ms,units};}
function creditGameAction(page,start,end,key){const p=validateGameProfile(state.gameProfile),rate=GAME_RATES[page],cap=5760*3600000;if(!p.enabled||!rate||typeof key!=='string'||!key||!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(end)||end<=start||end>Date.now()||p.credits.some(x=>x.key===key))return;const old=gameCoverage(p.credits),credits=[...p.credits,{key,start,end,rate}],next=gameCoverage(credits),fresh=next.ms-old.ms,room=Math.max(0,cap-p.activityMs),accepted=Math.min(fresh,room);if(!room)return;const upgrade=Math.max(0,next.units-old.units-fresh*rate),units=p.xpUnits+upgrade+accepted*rate;credits.at(-1).earnedUnits=units-p.xpUnits;state.gameProfile=validateGameProfile({...p,activityMs:p.activityMs+accepted,xpUnits:units,xp:p.xp+Math.floor(units/3600000)-Math.floor(p.xpUnits/3600000),credits});}
// Completion rewards are separate from the interval ledger: no fictitious hours.
function gameCreditUnits(keys){
 const wanted=new Set(keys),p=validateGameProfile(state.gameProfile);
 return p.credits.filter(x=>wanted.has(x.key)).reduce((n,x)=>n+(Number.isSafeInteger(x.earnedUnits)&&x.earnedUnits>=0?x.earnedUnits:(x.end-x.start)*x.rate),0);
}
// Reusable pure completion credit; no I/O and no change to phase hours.
function gameCompletionProfile(profile,key,temporalUnits=0){
 const p=validateGameProfile(profile);
 if(!p.enabled||p.completionCredits.includes(key))return profile;
 const bonus=Math.max(0,3600000-temporalUnits),units=p.xpUnits+bonus;
 return validateGameProfile({...p,completionCredits:[...p.completionCredits,key],xpUnits:units,xp:p.xp+Math.floor(units/3600000)-Math.floor(p.xpUnits/3600000)});
}
function creditGameCompletion(key,temporalUnits=0){
 state.gameProfile=gameCompletionProfile(state.gameProfile,key,temporalUnits);
}
// Ressignificar provides only independently random tokens from the authenticated
// transaction. The ledger has no card ID, phrase, review type, timestamp or duration.
function rewardPrivateCompletions(profile,tokens){
 if(!validateGameProfile(profile).enabled)return {profile,awarded:0};
 let next=profile,awarded=0;
 for(const token of new Set(tokens)){
  if(typeof token!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(token))throw Error('Token de conclusão inválido.');
  const key=JSON.stringify(['private-completion',token]),p=validateGameProfile(next);
  if(p.completionCredits.includes(key))continue;
  if(!Number.isSafeInteger(p.xpUnits+3600000)||!Number.isSafeInteger(p.xp+1))throw Error('Limite de pontos atingido.');
  next=gameCompletionProfile(next,key);awarded++;
 }
 return {profile:next,awarded};
}
function rewardCompletedActions(prev,r,records){
 const T=OrbitarTemporal;
 if(!validateGameProfile(state.gameProfile).enabled)return;
 const complete=(parts,keys=[])=>creditGameCompletion(JSON.stringify([r.page,r.id,...parts]),gameCreditUnits(keys));
 const remember=parts=>creditGameCompletion(JSON.stringify([r.page,r.id,...parts]),3600000);
 const habitKeys=xs=>r.kind==='negative'?[]:xs.map(x=>r.id+':session:'+x.id);
 if(r.page==='Fazer'){
  if(prev?.completedAt)remember(['conclusao']);
  else if(r.completedAt)complete(['conclusao'],(r.gameIntervals||[]).map((_,i)=>r.id+':'+i));
 }else if(r.page==='Capturar'){
  if(prev?.ideaStatus==='done')remember(['conclusao']);
  else if(r.ideaStatus==='done'&&!r.archived)complete(['conclusao']);
 }else if(r.page==='Avaliar'){
  if(!prev)complete(['conclusao']);
 }else if(r.page==='Lançar'){
  if(!prev)complete(['conclusao'],records.find(x=>x.id===r.link)?.kind==='negative'?[]:T.launchHistory(r).flatMap(x=>x.intervals.map((_,i)=>r.id+':launch:'+x.id+':'+i)));
 }else if(r.page==='Agendar'){
  const seen=new Set(T.eventHistory(prev||{}).map(x=>x.occurrence));
  for(const x of T.eventHistory(r))if(!seen.has(x.occurrence))complete(['ocorrencia',x.occurrence],x.intervals.map((_,i)=>r.id+':event:'+x.occurrence+':'+i));
 }else if(r.page==='Habituar'){
  const prior=prev||{},oldSlots=new Set((prior.habitCompletions||[]).map(x=>x.key)),oldSessions=new Set((prior.habitSessions||[]).map(x=>x.id)),oldMarks=new Set((prior.habitMarkings||[]).map(x=>x.id));
  const sessions=r.habitSessions||[],added=sessions.filter(x=>!oldSessions.has(x.id)),marks=(r.habitMarkings||[]).filter(x=>!oldMarks.has(x.id));
  if(r.habitScheduleMode==='scheduled'){
   for(const x of r.habitCompletions||[])if(!oldSlots.has(x.key))complete(['sessao',x.key],habitKeys(sessions.filter(y=>y.id.startsWith(x.key+':'))));
   return;
  }
  const days=new Set([...marks.map(x=>x.day),...added.map(x=>x.day),...Object.keys(r.logs||{}).filter(k=>r.logs[k]!==prior.logs?.[k])]);
  for(const k of days){
   const before=prior.logs?.[k]||0,after=r.logs?.[k]||0,daySessions=added.filter(x=>x.day===k);
   if(T.isDayHabit(r)){
    // Each positive free-day registration is one occurrence, regardless of quantity.
    let total=before;
    for(const x of marks.filter(x=>x.day===k)){if(x.total>total)complete(['registro',x.id]);total=x.total;}
    if(daySessions.length&&after>before)complete(['registro-temporal',daySessions[0].id],habitKeys(daySessions));
   }else{
    // A day's fixed goal is rewarded once, even after corrections or reopening.
    const previousTotal=prev?T.habitProgress(records,prev,k).total:0;
    const nextTotal=T.habitProgress(records,r,k).total;
    if(T.habitDayReached(r,previousTotal))remember(['dia',k]);
    else if(T.habitDayReached(r,nextTotal)){
     const keys=habitKeys(sessions.filter(x=>x.day===k));
     if(r.kind!=='negative'&&r.gameHabit?.day===k)keys.push(r.id+':'+k);
     complete(['dia',k],keys);
    }
   }
  }
 }
}
function creditGameFocus(ms,end=Date.now()){if(!Number.isFinite(ms)||ms<=0)return;creditGameAction('Focar',end-Math.floor(ms),end,'focus:'+end);}
function validateGameProfile(v){return {xpUnits:Number.isSafeInteger(v?.xpUnits)&&v.xpUnits>=0?v.xpUnits:Math.max(0,Math.min(5760*3600000,Number.isSafeInteger(v?.activityMs)?v.activityMs:0))*15,credits:Array.isArray(v?.credits)?v.credits.filter(x=>x&&typeof x.key==='string'&&x.key&&Number.isSafeInteger(x.start)&&x.start>=0&&Number.isSafeInteger(x.end)&&x.end>x.start&&x.end<=Date.now()&&(x.rate==null||Object.values(gameRates()).includes(x.rate))).map(x=>({...x,rate:x.rate??15})).filter((x,i,a)=>a.findIndex(y=>y.key===x.key)===i):[],completionCredits:Array.isArray(v?.completionCredits)?[...new Set(v.completionCredits.filter(x=>typeof x==='string'&&x.length>0))]:[],activityMs:Number.isSafeInteger(v?.activityMs)&&v.activityMs>=0?Math.min(v.activityMs,5760*3600000):0,xpSpent:Number.isSafeInteger(v?.xpSpent)&&v.xpSpent>=0?v.xpSpent:Math.max(0,Math.floor((Number.isSafeInteger(v?.xpUnits)?v.xpUnits:0)/3600000)-(Number.isSafeInteger(v?.xp)?v.xp:0)),enabled:v?.enabled===true,name:typeof v?.name==='string'?v.name.slice(0,60):'',gallery:validateGallery(v?.gallery),avatar:Number.isInteger(v?.avatar)&&v.avatar>=1&&v.avatar<=12?v.avatar:null,xp:Number.isSafeInteger(v?.xp)&&v.xp>=0?v.xp:0,owned:Array.isArray(v?.owned)?[...new Set(v.owned.filter(id=>gameCatalog().some(item=>item.id===id)))]:[]};}
function updateGameProfile(patch){const old=state.gameProfile;state.gameProfile=validateGameProfile({...old,...patch});if(!save()){state.gameProfile=old;return false}return true;}
function gameSettingsWindow(){const d=floatingWindow('gamification-settings-window','Gamificação');d.querySelector('.game-settings')?.remove();const body=el('div',undefined,d);body.className='floating-body game-settings';el('p','Ative ou desative a área de jogos. Seu perfil será preservado.',body);el('p','Ressignificar: 1 XP por reflexão concluída ou nova revisão salva, independentemente da duração. Sem crédito retroativo ou horas de fase.',body);const toggle=btn('',body,()=>{if(updateGameProfile({enabled:!validateGameProfile(state.gameProfile).enabled})){sync();if(!state.gameProfile.enabled&&['Início','Identidade','Loja','Galeria'].includes(current))render('Orbitar');}});toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','Gamificação');function sync(){const enabled=validateGameProfile(state.gameProfile).enabled;toggle.textContent=enabled?'Desativar':'Ativar';toggle.setAttribute('aria-checked',String(enabled));}sync();}
function openGame(){const profile=validateGameProfile(state.gameProfile);if(!profile.enabled){gameSettingsWindow();return}render(profile.name.trim()&&profile.avatar!==null?'Identidade':'Início');}
function gameNav(w,page){document.querySelectorAll('#pages button').forEach(b=>{b.classList.remove('active');b.removeAttribute('aria-current')});const nav=el('div',undefined,w);nav.className='actions';for(const name of ['Início','Identidade','Loja','Galeria']){const b=btn(name,nav,()=>render(name));if(name===page){b.className='active';b.setAttribute('aria-current','page')}}}
function renderGameIdentity(w){gameNav(w,'Identidade');const profile=validateGameProfile(state.gameProfile);const top=el('div',undefined,w);top.className='game-identity-top';const player=el('section',undefined,top);player.className='panel game-identity-player';el('h3','Jogador',player);if(profile.avatar){const frame=el('div',undefined,player);frame.className='game-identity-avatar';const img=el('img',undefined,frame);img.src='./assets/avatars/'+String(profile.avatar).padStart(2,'0')+'-avatar-'+(profile.avatar%2?'masculino':'feminino')+'.png';img.alt='Avatar do jogador'}else{const placeholder=el('div','Avatar não escolhido',player);placeholder.className='game-identity-avatar game-identity-placeholder'}el('h3',profile.name||'Nome ou apelido',player);const xp=el('div',undefined,player);xp.className='game-identity-xp';const progress=gameProgress(profile);el('small','XP disponível',xp);el('strong',regionalNumber(profile.xp)+' XP',xp);el('small','XP acumulado: '+regionalNumber(progress.earned),xp);el('small','XP gasto: '+regionalNumber(profile.xpSpent||0),xp);el('p','Fases concluídas: '+progress.phases+'/12',player);el('p','Horas: '+regionalNumber(Math.floor(progress.ms/3600000))+'/5.760',player);const awards=el('section',undefined,top);awards.className='panel';el('h3','Conquistas',awards);const medals=gameAwards();gameEmptySlots(awards,36,6,'Conquista',medals,medals.filter(x=>x.phase<=progress.phases).map(x=>x.id));el('p',progress.phases*3+' de 36 conquistas',awards);const inventory=el('section',undefined,w);inventory.className='panel game-identity-inventory';el('h3','Itens adquiridos',inventory);const owned=profile.owned||[];el('p',owned.length+'/60',inventory);for(const name of ['Armas','Elixires','Jaquetas']){const items=gameCatalog().filter(item=>item.category===name);el('h4',name+' · '+items.filter(item=>owned.includes(item.id)).length+'/'+items.length,inventory);gameEmptySlots(inventory,items.length,12,name,items,owned)}}
function gameEmptySlots(parent,count,columns,label,items=[],owned=[]){const grid=el('div',undefined,parent);grid.className='game-identity-slots game-identity-slots-'+columns;grid.setAttribute('role','list');grid.setAttribute('aria-label',label);for(let i=1;i<=count;i++){const slot=el('div',undefined,grid);slot.className='game-identity-slot';slot.setAttribute('role','listitem');const item=items[i-1];if(item&&owned.includes(item.id)){slot.setAttribute('aria-label',item.name);const b=btn('',slot,()=>gameItemDetails(item));b.setAttribute('aria-label',item.name);const img=el('img',undefined,b);img.src=item.image;img.alt=item.name}else slot.setAttribute('aria-label',label+' '+i+' — espaço vazio')}}
function buyGameItem(id){const profile=validateGameProfile(state.gameProfile),item=gameCatalog().find(x=>x.id===id);if(!profile.enabled||!item||profile.owned.includes(id)||profile.xp<item.price)return false;return updateGameProfile({xp:profile.xp-item.price,xpSpent:profile.xpSpent+item.price,owned:[...profile.owned,id]});}
function gameItemDetails(item){const d=floatingWindow('game-item-window',item.name);d.querySelector('.game-item-details')?.remove();const body=el('div',undefined,d);body.className='floating-body game-item-details';const img=el('img',undefined,body);img.src=item.image;img.alt=item.name;el('p',item.description,body);el('p',item.phase?'Conquistado · Fase '+item.phase:'Adquirido · '+regionalNumber(item.price)+' XP',body);}
let shopCategory='Todos',shopQuery='',shopOrder='catalog';
function shopAvailable(profile,category='Todos',query='',order='catalog'){
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const items=gameCatalog().filter(x=>!profile.owned.includes(x.id)&&(category==='Todos'||x.category===category)&&norm(x.name+' '+x.description).includes(norm(query.trim())));
 if(order==='price-up')items.sort((a,b)=>a.price-b.price);if(order==='price-down')items.sort((a,b)=>b.price-a.price);if(order==='name')items.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));return items;
}
function shopLongDescription(item){const theme=item.name.replace(/^(Elixir |Jaqueta (?:da |do |de )?)/,'');return item.description+' Na coleção Orbitar, '+item.name+' é um lembrete visual de que a evolução pessoal se constrói por escolhas e ações cotidianas. '+(item.category==='Armas'?'Este artefato representa recursos interiores para enfrentar desafios, sem combate real.':item.category==='Elixires'?'O frasco representa uma qualidade a cultivar; não é consumível nem possui efeito medicinal.':'A peça representa uma etapa simbólica da jornada pessoal; sua aquisição não altera o avatar nesta versão.')+' Ao adquirir o artigo, ele passa a integrar permanentemente sua coleção em Identidade.';}
function renderGameShop(w,notice='',selectedId=null){
 gameNav(w,'Loja');const profile=validateGameProfile(state.gameProfile);const panel=el('section',undefined,w);panel.className='panel game-shop';el('h3','Saldo: '+regionalNumber(profile.xp)+' XP',panel);const message=el('p',notice||'Escolha seus artigos colecionáveis. Cada artigo pode ser adquirido uma única vez.',panel);message.setAttribute('role','status');
 function open(id=null,notice=''){w.replaceChildren();el('h2','Loja',w);renderGameShop(w,notice,id);w.scrollTop=0;window.scrollTo(0,0);}panel.refreshRecords=()=>{w.replaceChildren();el('h2','Loja',w);renderGameShop(w,notice,selectedId);};
 function purchase(item,parent){const b=btn('Comprar',parent,()=>{if(!confirm('Adquirir '+item.name+' por '+regionalNumber(item.price)+' XP?'))return;if(buyGameItem(item.id))open(null,item.name+' adquirido!');else message.textContent='Compra não realizada. Verifique seu saldo ou o armazenamento.'});b.className='game-shop-buy';b.disabled=profile.xp<item.price;if(b.disabled){b.title='XP insuficiente';el('small','XP insuficiente',parent);}return b;}
 function image(item,parent,clickable){const frame=clickable?btn('',parent,()=>open(item.id)):el('div',undefined,parent);frame.className='game-shop-image';if(clickable)frame.setAttribute('aria-label','Ver detalhes: '+item.name);const img=el('img',undefined,frame);img.src=item.image;img.alt=item.name;img.loading='lazy';}
 function card(item,grid){const c=el('article',undefined,grid);c.className='game-shop-card';image(item,c,true);const body=el('div',undefined,c);body.className='game-shop-card-body';el('h4',item.name,body);el('p',item.description,body);el('strong',regionalNumber(item.price)+' XP',body);purchase(item,c);}
 const selected=shopAvailable(profile).find(x=>x.id===selectedId);
 if(selected){btn('Voltar à Loja',panel,()=>open());el('p','Loja / '+selected.category+' / '+selected.name,panel);const detail=el('div',undefined,panel);detail.className='game-shop-detail';image(selected,detail,false);const info=el('div',undefined,detail);info.className='game-shop-detail-info';el('h3',selected.name,info);el('p',selected.description,info);el('strong',regionalNumber(selected.price)+' XP',info);purchase(selected,info);el('p','Item colecionável · aquisição única',info);el('h3','Descrição',panel);el('p',shopLongDescription(selected),panel);const related=shopAvailable(profile,selected.category).filter(x=>x.id!==selected.id).slice(0,3);if(related.length){el('h3','Veja também',panel);const grid=el('div',undefined,panel);grid.className='game-shop-grid';related.forEach(x=>card(x,grid));}return;}
 const tools=el('div',undefined,panel);tools.className='game-shop-tools';const search=el('input',undefined,tools);search.type='search';search.placeholder='Buscar artigos';search.setAttribute('aria-label','Buscar artigos');search.value=shopQuery;const sort=el('select',undefined,tools);sort.setAttribute('aria-label','Ordenar artigos');for(const [value,label] of [['catalog','Ordem do catálogo'],['price-up','Menor preço'],['price-down','Maior preço'],['name','Nome']]){const o=el('option',label,sort);o.value=value;}sort.value=shopOrder;
 const filters=el('div',undefined,panel);filters.className='actions';const count=el('p','',panel);count.setAttribute('aria-live','polite');const grid=el('div',undefined,panel);grid.className='game-shop-grid';const buttons=[];for(const cat of ['Todos','Armas','Elixires','Jaquetas']){const b=btn(cat,filters,()=>{shopCategory=cat;refresh()});buttons.push([cat,b]);}function refresh(){buttons.forEach(([cat,b])=>{b.className=cat===shopCategory?'active':'';b.setAttribute('aria-pressed',String(cat===shopCategory));});const items=shopAvailable(profile,shopCategory,shopQuery,shopOrder);count.textContent=items.length+' artigos disponíveis';grid.replaceChildren();if(!items.length)el('p','Nenhum artigo disponível para esta seleção.',grid);else items.forEach(x=>card(x,grid));}search.oninput=()=>{shopQuery=search.value;refresh()};sort.onchange=()=>{shopOrder=sort.value;refresh()};refresh();
}
function renderGameGallery(w,roomId=null,notice=''){
 gameNav(w,'Galeria');let p=validateGameProfile(state.gameProfile);if(!roomId&&!p.gallery.active&&p.gallery.completed.length<144){galleryStart();p=validateGameProfile(state.gameProfile)}const g=p.gallery,rooms=galleryRooms();
 const redraw=(room=null,msg='')=>{w.replaceChildren();el('h2','Galeria',w);renderGameGallery(w,room,msg);};
 const room=rooms.find(r=>r.id===roomId&&r.works.some(x=>g.completed.includes(x.id)));
 const panel=el('section',undefined,w);panel.className='panel gallery-panel';panel.refreshRecords=()=>redraw(roomId,notice);el('p','Saldo: '+regionalNumber(p.xp)+' XP',panel);const status=el('p',notice,panel);status.setAttribute('role','status');
 if(room){btn('Voltar',panel,()=>{redraw();w.scrollTop=0;window.scrollTo(0,0)});el('h3',room.name,panel);el('p',room.works.filter(x=>g.completed.includes(x.id)).length+'/12 obras conquistadas',panel);const grid=el('div',undefined,panel);grid.className='gallery-grid';for(const work of room.works){const frame=el('div',undefined,grid);frame.className='gallery-frame';if(g.completed.includes(work.id)){const b=btn('',frame,()=>{const d=floatingWindow('gallery-work-window',work.title);d.querySelector('.gallery-work-detail')?.remove();const body=el('div',undefined,d);body.className='floating-body gallery-work-detail';const im=el('img',undefined,body);im.src=work.image;im.alt=work.title;el('p',work.title+' — Salão '+room.name,body)});b.setAttribute('aria-label',work.title);const im=el('img',undefined,b);im.src=work.image;im.alt=work.title;el('p',work.title,frame)}else{const empty=el('div','',frame);empty.className='gallery-empty';empty.setAttribute('aria-label','Espaço vazio')}}return;}
 el('h3','Ateliê',panel);const work=galleryWorks().find(x=>x.id===g.active);if(work){el('p','Uma obra desconhecida espera por você.',panel);const board=el('div',undefined,panel);board.className='gallery-board';for(let i=0;i<48;i++){const revealed=g.tiles.includes(i);const tile=btn(revealed?'':'+',board,()=>{if(!confirm('Encomendar este quadradinho por 10 XP?'))return;const previous=g.completed.length;if(galleryBuyTile(i)){const done=validateGameProfile(state.gameProfile).gallery.completed.length>previous;redraw(null,done?'Obra concluída e enviada ao salão correspondente!':'Quadradinho revelado.')}else status.textContent='Não foi possível adquirir o quadradinho.'});tile.className='gallery-tile'+(revealed?' revealed':'');tile.disabled=revealed||p.xp<10;tile.setAttribute('aria-label','Quadradinho '+(i+1)+(revealed?' revelado':' — 10 XP'));if(revealed){tile.style.backgroundImage='url("'+work.image+'")';tile.style.backgroundPosition=(i%6)*20+'% '+Math.floor(i/6)*100/7+'%';}}el('p',g.tiles.length+'/48 · 10 XP por quadradinho',panel);const progress=el('progress',undefined,panel);progress.max=48;progress.value=g.tiles.length;if(p.xp<10)el('p','Saldo insuficiente para encomendar.',panel);}else el('p',g.completed.length===144?'Galeria completa!':'Não foi possível iniciar uma obra. Verifique o armazenamento.',panel);
 el('h3','Salões',panel);el('p',rooms.filter(r=>r.works.some(x=>g.completed.includes(x.id))).length+'/12 salões abertos · '+g.completed.length+'/144 obras',panel);const grid=el('div',undefined,panel);grid.className='gallery-grid';for(const r of rooms){const count=r.works.filter(x=>g.completed.includes(x.id)).length;const card=el('div',undefined,grid);card.className='gallery-door';const b=btn('',card,()=>{redraw(r.id);w.scrollTop=0;window.scrollTo(0,0)});b.disabled=!count;b.setAttribute('aria-label',r.name+' — '+(count?'Aberto':'Fechado'));const im=el('img',undefined,b);im.src=r.door;im.alt='';el('strong',r.name,card);el('p',count+'/12 · '+(count===12?'Completo':count?'Aberto':'Fechado'),card);}
}
function renderGameHome(w){gameNav(w,'Início');const panel=el('section',undefined,w);panel.className='panel game-home';el('h3','Perfil',panel);const profile=validateGameProfile(state.gameProfile);const label=el('label','Nome ou apelido',panel),input=el('input',undefined,label);input.maxLength=60;input.value=profile.name;const message=el('p','',panel);message.setAttribute('role','status');input.oninput=()=>{message.textContent=updateGameProfile({name:input.value})?'Perfil salvo.':'Não foi possível salvar.'};el('h3','Avatares',panel);const grid=el('div',undefined,panel);grid.className='game-avatar-grid';const choices=[];for(let i=1;i<=12;i++){const b=btn('',grid,()=>{if(updateGameProfile({avatar:i})){sync();message.textContent='Avatar salvo.'}else message.textContent='Não foi possível salvar.'});const img=el('img',undefined,b);img.src='./assets/avatars/'+String(i).padStart(2,'0')+'-avatar-'+(i%2?'masculino':'feminino')+'.png';img.alt='';el('span','Avatar '+String(i).padStart(2,'0'),b);b.setAttribute('aria-label','Avatar '+i);choices.push(b);}function sync(){choices.forEach((b,i)=>{const selected=validateGameProfile(state.gameProfile).avatar===i+1;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))})}sync();}
function validateAIPrefs(v){v=v&&typeof v==='object'?v:{};return {enabled:v.enabled===true,provider:['demo','gemini','groq','openrouter','openai','anthropic','custom','local'].includes(v.provider)?v.provider:'demo',model:typeof v.model==='string'?v.model.slice(0,120):'',voice:v.voice===true,context:['manual','session'].includes(v.context)?v.context:'off',name:typeof v.name==='string'&&v.name.trim()?v.name.trim().slice(0,32):'Orbit',motion:aiNumber(v.motion,0,100,50),expression:aiNumber(v.expression,0,100,100),rate:aiNumber(v.rate,0.6,1.5,1),frequency:aiNumber(v.frequency,0,100,100),idle:aiNumber(v.idle,5,600,30),petHead:Math.round(aiNumber(v.petHead,0,5,0)),petSize:aiNumber(v.petSize,80,240,140),petX:Number.isFinite(v.petX)?v.petX:null,petY:Number.isFinite(v.petY)?v.petY:null,petVisible:v.petVisible!==false,petMode:['complete','conversation','companion'].includes(v.petMode)?v.petMode:'complete',petSpontaneity:aiNumber(v.petSpontaneity,0,100,20)};}
function aiNumber(v,min,max,fallback){return typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;}

function validateOrbitCredentials(v){if(v==null)return {};if(typeof v!=='object'||Array.isArray(v))throw Error('Credenciais inválidas.');const out={};for(const k of ['gemini','groq','openrouter','openai','anthropic','custom']){if(v[k]===undefined)continue;if(typeof v[k]!=='string'||v[k].length>8192)throw Error('Credencial inválida.');if(v[k].trim())out[k]=v[k].trim();}return out;}
function validHabitSchedule(r){
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v), stamp=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000, date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v, time=v=>typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v), id=v=>typeof v==='string'&&v.length>0;
 if(r.habitUntimed!=null&&typeof r.habitUntimed!=='boolean')return false;
 if(r.habitScheduleMode!=null&&!['free','scheduled'].includes(r.habitScheduleMode))return false;
 if(r.habitPeriod!=null&&(!['Madrugada','Manhã','Tarde','Noite','Dia'].includes(r.habitPeriod)||(r.habitPeriod==='Dia'&&r.habitScheduleMode==='scheduled')))return false;
 const slots=r.habitSlots??[], completions=r.habitCompletions??[], timers=r.habitSlotTimers??{};
 if(!Array.isArray(slots)||slots.some(x=>!obj(x)||!id(x.id)||!time(x.time)||!['Madrugada','Manhã','Tarde','Noite'].includes(x.period)||(x.minutes!=null&&(!Number.isInteger(x.minutes)||x.minutes<0||x.minutes>1440)))||new Set(slots.map(x=>x.id)).size!==slots.length)return false;
 if(r.habitScheduleMode==='scheduled'&&(!slots.length||r.goal!==slots.length))return false;
 if(!Array.isArray(completions)||completions.some(x=>!obj(x)||!date(x.day)||!id(x.slotId)||x.key!==x.day+':'+x.slotId||!time(x.time)||!stamp(x.completedAt))||new Set(completions.map(x=>x.key)).size!==completions.length)return false;
 if(!obj(timers)||Object.entries(timers).some(([k,t])=>!obj(t)||!date(k.slice(0,10))||k[10]!==':'||!id(k.slice(11))||t.id!==r.id||t.action!=='Habituar'||!stamp(t.plannedMs)||!['idle','running','paused'].includes(t.status)||!Array.isArray(t.intervals)||t.intervals.some(x=>!Array.isArray(x)||!stamp(x[0])||!stamp(x[1])||x[1]<=x[0])||(t.status==='running'?!stamp(t.started):t.started!==null)))return false;
 return true;
}
function validateBackup(data){
 const source=data?.format==='orbitar-backup'?data.state:data;
 const x=source&&typeof source==='object'&&!Array.isArray(source)?{...source}:source;
 if(x&&typeof x==='object'&&!Array.isArray(x))delete x.gamification;
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
 const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 const stamp=v=>num(v)&&v<=8640000000000000;
 const str=v=>typeof v==='string';
 if(!obj(x)||x.version!==1||!Object.hasOwn(palettes,x.theme)||typeof x.dark!=='boolean'||!num(x.grade)||x.grade<5||x.grade>60||!Array.isArray(x.tags)||!Array.isArray(x.records))throw Error('Formato ou versão incompatível.');
 if(x.orbitName!=null&&(typeof x.orbitName!=='string'||x.orbitName.length>24))throw Error('Nome orbital inválido.');
 if(x.orbitSound!=null&&typeof x.orbitSound!=='boolean')throw Error('Som orbital inválido.');
 if(x.orbitIdentity!=null&&typeof x.orbitIdentity!=='boolean')throw Error('Visibilidade orbital inválida.');
 if(x.orbitPhoto!=null&&(typeof x.orbitPhoto!=='string'||x.orbitPhoto.length>400000||(x.orbitPhoto!==''&&!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(x.orbitPhoto))))throw Error('Foto orbital inválida.');
 if(x.volume!=null&&(!num(x.volume)||x.volume>100))throw Error('Volume inválido.');
 const ids=new Set(), names=new Set();
 for(const t of x.tags){if(!obj(t)||!str(t.id)||!t.id||ids.has(t.id)||!str(t.name)||!t.name.trim()||names.has(t.name.trim().toLowerCase())||!/^#[0-9a-f]{6}$/i.test(t.color))throw Error('Etiqueta inválida ou duplicada.');ids.add(t.id);names.add(t.name.trim().toLowerCase())}
 const records=new Set();
 for(const r of x.records){if(!obj(r)||!str(r.id)||!r.id||records.has(r.id)||!pages.includes(r.page)||!str(r.name)||!r.name.trim()||!Array.isArray(r.tagIds)||r.tagIds.some(id=>!ids.has(id)))throw Error('Registro ou etiqueta associada inválida.');records.add(r.id);
 if(r.page==='Fazer'&&((r.date!=null&&r.date!==''&&!date(r.date))||!Array.isArray(r.sub)||r.sub.some(v=>!obj(v)||!str(v.name)||typeof v.done!=='boolean')||(r.elapsed!=null&&!num(r.elapsed))||[r.started,r.completedAt].some(v=>v!=null&&!stamp(v))))throw Error('Tarefa inválida.');
 if(r.page==='Fazer'&&((r.taskPlanned!=null&&(!Number.isInteger(r.taskPlanned)||r.taskPlanned<0||r.taskPlanned>100000))||(r.gameIntervals!=null&&(!Array.isArray(r.gameIntervals)||r.gameIntervals.some(v=>!Array.isArray(v)||!stamp(v[0])||!stamp(v[1])||v[1]<=v[0])))))throw Error('Tempo da tarefa inválido.');
 if(r.page==='Habituar'&&(!['positive','negative','numeric'].includes(r.kind)||!num(r.goal)||r.goal<1||!Array.isArray(r.days)||!r.days.length||r.days.some(v=>!Number.isInteger(v)||v<0||v>6)||(r.logs!=null&&(!obj(r.logs)||Object.entries(r.logs).some(([k,v])=>!date(k)||!num(v))))||(r.frozen!=null&&(!Array.isArray(r.frozen)||r.frozen.some(v=>!date(v))))))throw Error('Hábito inválido.');
 if(r.page==='Habituar'&&((r.habitPlanned!=null&&(!Number.isInteger(r.habitPlanned)||r.habitPlanned<0||r.habitPlanned>1440))||(r.habitMethod!=null&&!['clock','manual','confirmed'].includes(r.habitMethod))||(r.habitSessions!=null&&(!Array.isArray(r.habitSessions)||r.habitSessions.some(x=>!x||!str(x.id)||!date(x.day)||!stamp(x.start)||!stamp(x.end)||x.end<=x.start||!['clock','manual','confirmed'].includes(x.method))||new Set(r.habitSessions.map(x=>x.id)).size!==r.habitSessions.length))||(r.habitTimer!=null&&(!obj(r.habitTimer)||r.habitTimer.id!==r.id||r.habitTimer.action!=='Habituar'||!['idle','running','paused'].includes(r.habitTimer.status)||!Array.isArray(r.habitTimer.intervals)||r.habitTimer.intervals.some(x=>!Array.isArray(x)||!stamp(x[0])||!stamp(x[1])||x[1]<=x[0])||(r.habitTimer.status==='running'?!stamp(r.habitTimer.started):r.habitTimer.started!==null)))))throw Error('Tempo do hábito inválido.');
 if(r.page==='Habituar'&&!validHabitSchedule(r))throw Error('Programação do hábito inválida.');
 if(r.page==='Habituar'&&r.habitMarkings!=null&&(!Array.isArray(r.habitMarkings)||r.habitMarkings.some(m=>!obj(m)||!str(m.id)||!m.id||!date(m.day)||!stamp(m.at)||!Number.isSafeInteger(m.at)||!num(m.total))||new Set(r.habitMarkings.map(m=>m.id)).size!==r.habitMarkings.length))throw Error('Horário de marcação do hábito inválido.');
 if(r.page==='Focar'&&r.restIntervals!=null&&!OrbitarTemporal.validFocusIntervals(r.restIntervals))throw Error('Descanso inválido.');
 if(r.page==='Focar'&&(!num(r.elapsed)||!stamp(r.finished)||(r.focusIntervals!=null&&(!OrbitarTemporal.validFocusIntervals(r.focusIntervals)||r.focusIntervals.reduce((n,[a,b])=>n+b-a,0)!==r.elapsed||r.focusIntervals.at(-1)?.[1]!==r.finished))))throw Error('Sessão inválida.');
 if(r.page==='Agendar'&&(!stamp(r.when)||!['none','daily','weekly','monthly'].includes(r.repeat)||(r.alert!=null&&!num(r.alert))))throw Error('Evento inválido.');
 if(r.periodOrigin!=null&&(!obj(r.periodOrigin)||r.page!=='Agendar'||!/^[-\w]{1,80}$/.test(r.periodOrigin.slotId)||!/^[-\w]{1,80}$/.test(r.periodOrigin.gradeId)||!date(r.periodOrigin.date)||r.id!=='period:'+r.periodOrigin.slotId+':'+r.periodOrigin.date||r.repeat!=='none'||r.periodOverride!=null&&typeof r.periodOverride!=='boolean'))throw Error('Ocorrência da Periodizadora inválida.');
 if(r.page==='Agendar'&&r.eventEnd!=null&&(!stamp(r.eventEnd)||r.eventEnd<=r.when))throw Error('Término agendado inválido.');
 if(r.page==='Agendar'&&!OrbitarTemporal.validEvent(r))throw Error('Tempo do evento inválido.');
 if(r.page==='Lançar'&&(!stamp(r.when)||!num(r.minutes)||!num(r.progress)||((r.launchSessions!=null||r.launchTimer!=null||r.launchPlanned!=null)&&!OrbitarTemporal.validLaunch(r))))throw Error('Lançamento inválido.');
 if(r.page==='Lançar'&&r.habitProgressMode!=null){
  const mode=r.habitProgressMode;if(!['none','positive','negative','numeric','scheduled'].includes(mode)||mode==='none'&&r.progress!==0||['positive','negative'].includes(mode)&&![0,1].includes(r.progress)||mode!=='none'&&!date(r.habitProgressDay)||mode==='scheduled'&&(r.progress!==1||!str(r.habitProgressSlotId)||!r.habitProgressSlotId)||mode!=='scheduled'&&r.habitProgressSlotId!=null)throw Error('Progresso vinculado inválido.');
 }
 if(r.page==='Capturar'&&r.ideaStatus!=null&&!orbitStatusOptions().some(([key])=>key===r.ideaStatus&&key!=='late'))throw Error('Status da ideia inválido.');
 if(r.page==='Capturar'&&r.capturedAt!=null&&!stamp(r.capturedAt))throw Error('Data de captura inválida.');
 if(r.page==='Avaliar'&&(!date(r.date)||(r.reviewedAt!=null&&(!stamp(r.reviewedAt)||!Number.isSafeInteger(r.reviewedAt)))||![r.energy,r.mood].every(v=>Number.isInteger(v)&&v>=1&&v<=5)))throw Error('Avaliação inválida.');
 }
 if(x.focus?.intervals!=null&&(!OrbitarTemporal.validFocusIntervals(x.focus.intervals)||!stamp(x.focus.segmentStart)||(x.focus.paused&&(!stamp(x.focus.remaining)||x.focus.remaining>x.focus.end))))throw Error('Pausa inválida.');
 if(x.focus!=null&&(!obj(x.focus)||!['focus','rest'].includes(x.focus.phase)||!stamp(x.focus.end)||![x.focus.work,x.focus.rest].every(v=>Number.isInteger(v)&&v>=1&&v<=240)))throw Error('Cronômetro inválido.');
 const reviews=new Set(),habitById=new Map(x.records.filter(r=>r.page==='Habituar').map(r=>[r.id,r]));
 for(const r of x.records){if(r.page==='Avaliar'){if(reviews.has(r.date))throw Error('Revisões duplicadas no mesmo dia.');reviews.add(r.date)}if(r.page==='Habituar'){const seen=new Set([r.id]);let id=r.stack;while(id){if(!str(id)||seen.has(id))throw Error('Encadeamento de hábitos inválido.');seen.add(id);id=habitById.get(id)?.stack}}}
 // Older backups may contain orphan links; normalize without deleting history.
 const byId=new Map(x.records.map(r=>[r.id,r]));
 const activity=id=>['Fazer','Habituar'].includes(byId.get(id)?.page);
 const normalized=x.records.map(r=>({...r,...(['Focar','Lançar'].includes(r.page)&&r.link&&!activity(r.link)&&!(byId.get(r.link)?.page==='Agendar')?{link:''}:{}),...(r.page==='Habituar'&&r.stack&&byId.get(r.stack)?.page!=='Habituar'?{stack:''}:{})}));
 const focus=x.focus?.link&&!activity(x.focus.link)&&byId.get(x.focus.link)?.page!=='Agendar'?{...x.focus,link:''}:x.focus;
 return {...x,...(Object.hasOwn(x,'ressignificarVault')?{ressignificarVault:x.ressignificarVault==null?null:globalThis.OrbitarRessignificarVault.validateEnvelope(x.ressignificarVault)}:{}),...(Object.hasOwn(x,'ressignificarOrbital')?{ressignificarOrbital:globalThis.OrbitarRessignificarModel?.validateOrbitalIndex(x.ressignificarOrbital,x.ressignificarVault)||null}:{}),orbitCredentials:validateOrbitCredentials(x.orbitCredentials),orbitVault:x.orbitVault==null?null:OrbitVault.validate(x.orbitVault),aiPrefs:validateAIPrefs(x.aiPrefs),gameProfile:validateGameProfile(x.gameProfile),shortcutPrefs:validateShortcutPrefs(x.shortcutPrefs),accessibilityPrefs:validateAccessibilityPrefs(x.accessibilityPrefs),privacyPrefs:validatePrivacyPrefs(x.privacyPrefs),storagePrefs:validateStoragePrefs(x.storagePrefs),notificationPrefs:validateNotificationPrefs(x.notificationPrefs),toolSettings:validateToolSettings(x.toolSettings),actionPrefs:validateActionPrefs(x.actionPrefs),preferences:validatePreferences(x.preferences),interface:validateInterface(x.interface),appearance:validateAppearance(x.appearance),netreviews:validateNetReviews(x.netreviews),analytics:validateAnalytics(x.analytics),...(x.toolPrefs!==undefined?{toolPrefs:portablePrefs(x.toolPrefs)}:{}),periodizadora:x.periodizadora==null?{grades:[],excluded:[]}:OrbitarPeriodizadora.validate(x.periodizadora,x.tags.map(t=>t.id)),conversora:x.conversora==null?null:OrbitarConversora.validate(x.conversora),memorizadora:x.memorizadora==null?{cards:[]}:OrbitarMemorizadora.validate(x.memorizadora),cronografadora:validateCronografadora(x.cronografadora),orcadora:validateOrcadora(x.orcadora),mapear:validateMapear(x.mapear),orbitName:x.orbitName?.trim()||'',orbitPhoto:x.orbitPhoto||'',orbitIdentity:x.orbitIdentity!==false,orbitSound:x.orbitSound!==false,orbitStatuses:normalizeOrbitStatuses(x.orbitStatuses),records:normalized,focus,sidebarPinned:x.sidebarPinned!==false};
}
function validateNetReviews(v){if(v==null)return {records:[]};if(!v||!Array.isArray(v.records)||v.records.length>2000||v.records.some(r=>!r||!Number.isFinite(r.ts)||r.ts<0||r.ts>8640000000000000||!Number.isInteger(r.server)||r.server<0||r.server>=12||!['ok','offline','timeout','erro'].includes(r.st)||!(r.ms===null||Number.isFinite(r.ms)&&r.ms>=0)||((r.st==='ok')!==(r.ms!==null))||!(r.d===null||Number.isFinite(r.d)&&r.d>=0)||!Number.isFinite(r.sc)||r.sc<0||r.sc>10))throw Error('Medições NetReviews inválidas.');return {records:v.records.map(r=>({ts:r.ts,server:r.server,st:r.st,ms:r.ms,d:r.d,sc:r.sc}))}}
function openNetReviews(){const d=floatingWindow('netreviews-window','NetReviews');d.classList.remove('nr-compact-collector');if(d.querySelector('.nr-root'))return;const root=el('div',undefined,d);root.className='nr-root floating-body';OrbitarNetReviews.mount(root,()=>state.netreviews,v=>{const old=state.netreviews;state.netreviews=validateNetReviews(v);if(save(true))return true;state.netreviews=old;return false})}
function dailyBackupName(t=Date.now()){return 'Orbitar-'+day(t)+'.json'}
function backupPayload(t=Date.now(),includeKeys=true){if(typeof checkPrivateBackup==='function')checkPrivateBackup();if(includeKeys&&Object.keys(state.orbitCredentials||{}).length)throw Error('Migre as chaves em entrada do Orbitar antes de exportar.');if(!state.cronografadora&&typeof localStorage!=='undefined'&&localStorage.getItem('orbitar-cronografadora-draft-v1'))throw Error('Rascunho da Cronografadora não migrado.');flushMapear();if(!state.orcadora&&typeof localStorage!=='undefined'&&localStorage.getItem('orbitar-orcadora-draft-v1'))throw Error('Rascunho da Orçadeira não migrado.');const portable={...state,orbitCredentials:{},orbitVault:includeKeys?state.orbitVault||null:null,toolPrefs:collectPrefs()};delete portable.ressignificarOrbital;const payload=JSON.stringify({format:'orbitar-backup',exportedAt:new Date(t).toISOString(),state:portable},null,2);if(new TextEncoder().encode(payload).length>20*1024*1024)throw Error('O arquivo excede o limite de abertura de 20 MB.');validateBackup(JSON.parse(payload));return payload}
// The digest is computed before the download or replacement of the daily file.
async function checkedBackupPayload(t,includeKeys){return globalThis.OrbitarBackupIntegrity.seal(backupPayload(t,includeKeys));}
function directoryStore(mode,operation){return new Promise((resolve,reject)=>{const req=indexedDB.open('orbitar-files',1);req.onupgradeneeded=()=>req.result.createObjectStore('settings');req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result;try{const tx=db.transaction('settings',mode),r=operation(tx.objectStore('settings'));tx.oncomplete=()=>{db.close();resolve(r.result)};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('Falha no armazenamento da pasta.'))}}catch(e){db.close();reject(e)}}})}
let backupDirectory=null,backupBusy=false;
if(typeof indexedDB!=='undefined')directoryStore('readonly',s=>s.get('directory')).then(h=>{if(!backupDirectory&&h)backupDirectory=h}).catch(()=>{});
async function writeDailyBackup(directory,t,payload){
 const name=dailyBackupName(t),file=await directory.getFileHandle(name,{create:true}),writer=await file.createWritable();
 try{await writer.write(payload);await writer.close()}catch(e){try{await writer.abort()}catch{}throw e}
 // Browsers implementing File System Access permit a read-back after close.
 // A verification failure is reported separately from a failed write.
 try{if(typeof file.getFile==='function'&&await (await file.getFile()).text()!==payload)throw Error('Cópia diferente.');}
 catch{const e=Error('Arquivo gravado, mas a conferência da cópia na pasta falhou. Verifique o arquivo antes de usá-lo.');e.code='ORBITAR_BACKUP_UNVERIFIED';throw e;}
 return name;
}
function downloadBackup(t,payload){const blob=new Blob([payload],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a',undefined,document.body);a.href=url;a.download=dailyBackupName(t);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function setBackupBusy(value){backupBusy=value;const button=$('quick-save');if(button){button.disabled=value;button.setAttribute('aria-busy',String(value))}}
async function exportBackup(){if(backupBusy||openBusy||updateApplying)return;try{if(typeof checkPrivateBackup==='function')checkPrivateBackup();}catch(e){$('status').textContent=e.message;return}const privacy=validatePrivacyPrefs(state.privacyPrefs);if(privacy.confirmBackup&&!confirm('Exportar JSON completo? Os dados comuns não são criptografados; o cofre de Ressignificar permanece criptografado.'))return;const includeKeys=privacy.includeVaultInBackup;setBackupBusy(true);const status=$('status');try{if(validateStoragePrefs(state.storagePrefs).destination==='download'||typeof window.showDirectoryPicker!=='function'){const t=Date.now();downloadBackup(t,await checkedBackupPayload(t,includeKeys));status.textContent='Download solicitado. O navegador pode criar cópias numeradas; substituição diária não garantida.';return}let directory=backupDirectory;if(directory){const permission=await directory.requestPermission({mode:'readwrite'});if(permission!=='granted'){backupDirectory=null;status.textContent='Permissão não concedida. Clique em Salvar novamente para escolher uma pasta.';return}}else{directory=await window.showDirectoryPicker({mode:'readwrite',id:'orbitar-backups'});backupDirectory=directory;directoryStore('readwrite',s=>s.put(directory,'directory')).catch(()=>{})}const t=Date.now(),name=await writeDailyBackup(directory,t,await checkedBackupPayload(t,includeKeys));status.textContent='Arquivo salvo: '+name}catch(e){status.textContent=e.code==='ORBITAR_BACKUP_UNVERIFIED'?e.message:e.name==='AbortError'?'Salvamento cancelado.':'Não foi possível salvar o arquivo. '+(e.message||'Verifique a pasta e suas permissões.');if(e.name==='NotFoundError'||e.name==='NotAllowedError')backupDirectory=null}finally{setBackupBusy(false)}}
// Open a portable Orbitar document without the legacy backup dialog.
async function readOrbitarFile(file){
 if(!file||file.size>20*1024*1024)throw Error('Selecione um arquivo JSON de até 20 MB.');
 let data;try{data=JSON.parse(await file.text())}catch{throw Error('Não foi possível ler um JSON válido.');}
 const verified=await globalThis.OrbitarBackupIntegrity.verify(data);
 return {next:validateBackup(data),verified};
}
function chooseOrbitarFile(){
 return new Promise(resolve=>{const input=el('input',undefined,document.body);input.type='file';input.accept='.json,application/json';input.hidden=true;const finish=file=>{input.remove();resolve(file)};input.addEventListener('change',()=>finish(input.files[0]),{once:true});input.addEventListener('cancel',()=>finish(null),{once:true});input.click()});
}
function replaceOrbitarState(next,restoredSession){
 const previous=state;state=next;
 if(!save(true,true)){state=previous;throw Error('Não foi possível gravar os dados locais. O arquivo atual foi preservado.');}
 if(typeof vaultSession!=='undefined')vaultSession=restoredSession||null;
}
function finishRestoredState(){
 if(typeof closeReflectionsWindow==='function')closeReflectionsWindow();
 if(typeof document!=='undefined')for(const id of ['metas-window','analytics-settings-window','analytics-management-window']){document.getElementById(id)?.remove();document.getElementById(id+'-restore')?.remove();}
 if(typeof closeRessignificarView==='function')closeRessignificarView();
 if(typeof recordViewChoices!=='undefined'){recordViewChoices.clear();pendingExternalRecords=null;}
 if(typeof recordCardVisibility!=='undefined')recordCardVisibility.clear();
 if(typeof orbitExpandedEntries!=='undefined')orbitExpandedEntries.clear();
 if(typeof document!=='undefined')document.getElementById('ai-settings-window')?.remove();
 if(typeof window!=='undefined')window.dispatchEvent(new Event('orbit-prefs'));
}
let openBusy=false;
async function importBackup(){
 if(openBusy||backupBusy||updateApplying)return;const status=$('status');try{if(typeof privateFileReady==='function')privateFileReady();}catch(e){status.textContent=e.message;return}openBusy=true;let committed=false;const priorPassword=typeof sessionPassword!=='undefined'?sessionPassword:null;
 try{const file=await chooseOrbitarFile();if(!file){status.textContent='Abertura cancelada.';return}const {next,verified}=await readOrbitarFile(file);const expectedRaw=storageBaseline;
 if(!confirm('Abrir '+file.name+'? Os dados locais serão substituídos por '+next.records.length+' registros e '+next.tags.length+' etiquetas. '+(next.ressignificarVault?'O cofre criptografado de Ressignificar do arquivo substituirá o atual e permanecerá bloqueado. Seu conteúdo será verificado somente no acesso privado.':'O arquivo não contém cofre de Ressignificar; a área privada local será removida se existir.')+(verified?' A verificação de integridade do arquivo passou.':' Arquivo anterior sem verificação de integridade; mantenha uma cópia dos dados atuais.')+' Se precisar preservar os dados atuais, cancele e use Salvar na barra principal.')){status.textContent='Abertura cancelada.';return}
 if(typeof preparePrivateImport==='function')await preparePrivateImport(next);const restoredSession=await prepareImportedVault(next);
 const replace=()=>{if(typeof privateFileReady==='function')privateFileReady();if(storageBaseline!==expectedRaw||localStorage.getItem('orbitar.v1')!==expectedRaw)throw Error('Os dados locais mudaram durante a abertura. Salve ou recarregue e tente novamente.');if(next.toolPrefs){const previous=Object.fromEntries(portableKeys().map(k=>[k,localStorage.getItem(k)]));try{for(const k of portableKeys()){if(!Object.hasOwn(next.toolPrefs,k))continue;const v=next.toolPrefs[k];if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}replaceOrbitarState(next,restoredSession);}catch(e){let rollbackFailed=false;for(const k of portableKeys()){try{const v=previous[k];if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch{rollbackFailed=true;}}if(rollbackFailed)throw Error('Falha ao restaurar preferências locais; preserve o backup original.');throw e;}}else replaceOrbitarState(next,restoredSession);};if(typeof privateExclusive==='function')await privateExclusive(replace);else replace();committed=true;finishRestoredState();$('calculator-window')?.dispatchEvent(new Event('calculator-reload'));$('datacalc-window')?.dispatchEvent(new Event('dc-reload'));$('gamification-settings-window')?.remove();$('gamification-settings-window-restore')?.remove();$('netreviews-window')?.querySelector('.nr-root')?.dispatchEvent(new Event('nr-reload'));periodLastDay='';syncPeriodizadora(true);$('periodizadora-window')?.dispatchEvent(new Event('period-reload'));$('conversora-window')?.dispatchEvent(new Event('converter-reload'));$('memorizadora-window')?.dispatchEvent(new Event('memo-reload'));$('cronografadora-window')?.dispatchEvent(new Event('cron-reload'));$('orcadora-window')?.dispatchEvent(new Event('orc-reload'));$('mapear-window')?.querySelector('iframe')?.contentWindow?.orbitarMapearReload?.();activeTag='';sidebarOpen=false;ambient('');volume=state.volume??12;theme();applyInterface();updateSidebar();renderTags();render(current);status.textContent='Arquivo aberto: '+file.name+(next.ressignificarVault?' · Ressignificar permanece bloqueado.':'');
 }catch(e){if(committed){status.textContent='Arquivo restaurado. Não foi possível atualizar toda a interface; recarregue o Orbitar.';return;}if(typeof sessionPassword!=='undefined')sessionPassword=priorPassword;if(typeof ressignificarDiaryClose==='function')closeRessignificarView();if(typeof closeRessignificarView==='function'&&typeof ressignificarMounted!=='undefined'&&ressignificarMounted&&!ressignificarMounted.isDirty()){closeRessignificarView();if(current==='Ressignificar')render(current);}status.textContent=e.code==='ORBITAR_BACKUP_CANCELLED'?'Abertura cancelada.':'Não foi possível abrir o arquivo. '+e.message}finally{openBusy=false}
}

function fileShortcut(e){
 if(e.defaultPrevented||e.isComposing||e.altKey||e.shiftKey||!(e.ctrlKey||e.metaKey))return null;
 const key=e.key.toLowerCase();return key==='s'?'save':key==='o'?'open':null;
}
document.addEventListener('keydown',e=>{const action=fileShortcut(e);if(!action||!validateShortcutPrefs(state.shortcutPrefs)[action]||!validateShortcutPrefs(state.shortcutPrefs).enabled)return;e.preventDefault();if(e.repeat||openBusy||backupBusy||document.querySelector('dialog[open]'))return;document.querySelectorAll('nav details').forEach(d=>d.open=false);if(action==='save')exportBackup();else importBackup()});

setInterval(tick,500);setInterval(agendaTick,1000);setInterval(refreshDailyReminders,15000);setInterval(syncPeriodizadora,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDailyReminders()});
document.addEventListener('focusin',()=>{if(typeof dailyReminderUI!=='undefined'&&dailyReminderUI?.open)refreshDailyReminders()});
document.addEventListener('close',()=>{if(typeof dailyReminderUI!=='undefined'&&dailyReminderUI)refreshDailyReminders()},true);
function openAbout(){
 const d=el('dialog',undefined,document.body);d.id='about-dialog';d.setAttribute('aria-labelledby','about-title');
 const h=el('header',undefined,d);const title=el('h2','Sobre o Orbitar',h);title.id='about-title';const close=btn('×',h,()=>d.close());close.setAttribute('aria-label','Fechar');
 const body=el('div',undefined,d);body.className='about-body';const intro=el('div',undefined,body);intro.className='about-intro';const img=el('img',undefined,intro);img.src='./assets/icons/icon-192.png';img.alt='';const identity=el('div',undefined,intro);el('strong','Orbitar v'+ORBITAR_VERSION,identity);el('p','Organização, foco e evolução pessoal. PWA com recursos offline.',identity);
 const section=(name)=>{const x=el('section',undefined,body);el('h3',name,x);return x};
 const link=(parent,label,url)=>{const a=el('a',label,parent);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
 const dev=section('Desenvolvimento');el('p','Idealização e desenvolvimento: Magpe Stack.',dev);el('p','Desenvolvimento assistido por ChatGPT, da OpenAI.',dev);
 const links=section('Links');const base='https://github.com/magpe-stack/Orbitar';for(const [label,url] of [['Aplicativo oficial','https://magpe-stack.github.io/Orbitar/'],['Código-fonte',base],['README',base+'/blob/main/README.md'],['Manual','./manual.html'],['Blog','https://magpe-stack.github.io/Orbitar-Blog/']])link(links,label,url);
 const licenses=section('Licenças e créditos');el('p','Código do Orbitar, NetReviews e Mapeadora: licença MIT. Consulte os avisos originais de copyright.',licenses);for(const [label,path] of [['Orbitar','LICENSE'],['NetReviews','LICENSE-NetReviews'],['Mapeadora','mapear/LICENSE']])link(licenses,label,base+'/blob/main/'+path);
 const privacy=section('Privacidade');el('p','Dados armazenados localmente. IA opcional e NetReviews podem realizar conexões externas quando utilizados.',privacy);
 const footer=el('footer',undefined,d);el('strong','© 2026 — Magpe Stack',footer);el('p','Transforme seu tempo em evolução.',footer);
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();close.focus();
}
for(const [name,items] of Object.entries(menus)){if(name==='Gamificação'){const b=btn(name,$('menus'),()=>{document.querySelectorAll('nav details').forEach(x=>x.open=false);openGame()});b.id='game-menu';continue}const d=el('details',undefined,$('menus'));el('summary',name,d);const list=el('div',undefined,d);list.className='dropdown';for(const item of items){const menuButton=btn(item,list,()=>{d.open=false;if(name==='Iniciar'&&item==='Arquivo')archiveView();else if(name==='Configurações'&&item==='Etiquetas')tagSettingsWindow();else if(name==='Configurações'&&item==='Inteligência')aiSettingsWindow();else if(name==='Configurações'&&item==='Gamificação')gameSettingsWindow();else if(name==='Configurações'&&item==='Senha')passwordSettingsWindow();else if(name==='Configurações'&&item==='Redefinição')resetSettingsWindow();else if(name==='Configurações'&&item==='Atalhos')shortcutSettingsWindow();else if(name==='Configurações'&&item==='Acessibilidade')accessibilitySettingsWindow();else if(name==='Configurações'&&item==='Privacidade')privacySettingsWindow();else if(name==='Configurações'&&item==='Análise')analyticsSettingsWindow();else if(name==='Configurações'&&item==='Gerenciamento')managementSettingsWindow();else if(name==='Configurações'&&item==='Armazenamento')storageSettingsWindow();else if(name==='Configurações'&&item==='Notificações')notificationSettingsWindow();else if(name==='Configurações'&&item==='Ferramentas')toolSettingsWindow();else if(name==='Configurações'&&item==='Ações')actionSettings();else if(actionPages.includes(item))render(item);else if(item==='Calculadora')openCalculator();else if(item==='Datadora')openDatacalc();else if(item==='Mapeadora')openMapear();else if(item==='Orçadeira')openOrcadora();else if(item==='Cronografadora')openCronografadora();else if(item==='Memorizadora')openMemorizadora();else if(item==='Conversora')openConversora();else if(item==='Periodizadora')openPeriodizadora();else if(name==='Ferramentas'&&item==='Reflexões')openReflections();else if(name==='Ferramentas'&&item==='Metas')openMetas();else if(item==='Aparência')appearance();else if(item==='Interface')interfaceSettings();else if(item==='Preferências')preferencesSettings();else if(item==='Salvar')exportBackup();else if(item==='Abrir')importBackup();else if(name==='Dados')openDataPage(item);else if(item==='Manual')window.open('./manual.html','_blank','noopener');else if(name==='Ajuda'&&item==='FAQ')window.open('./faq.html','_blank','noopener');else if(item==='Sobre')openAbout();else if(item==='Verificar')openUpdateWindow();else if(item==='NetReviews')openNetReviews();else if(name==='Sistema'&&item==='Instalar')installOrbitar();else if(item==='Blog')window.open('https://magpe-stack.github.io/Orbitar-Blog/','_blank','noopener');else if(item==='Github')window.open('https://github.com/magpe-stack/Orbitar','_blank','noopener');else $('status').textContent=item+' — Módulo em desenvolvimento.'});}d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('nav details').forEach(x=>{if(x!==d)x.open=false})})}
document.addEventListener('click',e=>{if(!e.target.closest('nav'))document.querySelectorAll('nav details').forEach(d=>d.open=false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('nav details').forEach(d=>d.open=false)});// Barra lateral: fixada ocupa espaço; desafixada abre sobre a área principal.
const sidebar=$('sidebar'), toggle=$('sidebar-toggle'), pin=$('sidebar-pin');
// Compatibilidade com o HTML de versões anteriores: retire somente o bloco legado.
const legacyTagHost=$('tags');
if(legacyTagHost&&sidebar.contains(legacyTagHost)){
 const heading=legacyTagHost.previousElementSibling;
 if(heading?.tagName==='H3'&&heading.textContent.trim()==='Etiquetas'){const separator=heading.previousElementSibling;if(separator?.tagName==='HR')separator.remove();heading.remove();}
 legacyTagHost.remove();
}
toggle.setAttribute('aria-controls','pages');
let sidebarOpen=false;
function updateSidebar(){
 const expanded=state.sidebarPinned||sidebarOpen;
 sidebar.classList.toggle('pinned',state.sidebarPinned);
 sidebar.classList.toggle('expanded',expanded);
 document.querySelector('main').classList.toggle('sidebar-pinned',state.sidebarPinned);
 toggle.setAttribute('aria-expanded',String(expanded));
 toggle.title=expanded?'Recolher barra':'Expandir barra';toggle.setAttribute('aria-label',toggle.title);
 pin.setAttribute('aria-pressed',String(state.sidebarPinned));
 pin.title=state.sidebarPinned?'Desafixar barra':'Fixar barra';pin.setAttribute('aria-label',pin.title);

}
toggle.onclick=()=>{if(state.sidebarPinned){state.sidebarPinned=false;sidebarOpen=false;save()}else sidebarOpen=!sidebarOpen;updateSidebar()};
pin.onclick=()=>{state.sidebarPinned=!state.sidebarPinned;sidebarOpen=false;save();updateSidebar()};
sidebar.addEventListener('click',e=>{if(!sidebar.classList.contains('expanded')&&!e.target.closest('button')){sidebarOpen=true;updateSidebar()}});
sidebar.addEventListener('pointerleave',()=>{if(!state.sidebarPinned){sidebarOpen=false;updateSidebar()}});
sidebar.addEventListener('focusout',e=>{if(!sidebar.contains(e.relatedTarget)&&!state.sidebarPinned){sidebarOpen=false;updateSidebar()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('isolated')){document.querySelector('.isolate-toggle')?.click();return}if(e.key==='Escape'&&!state.sidebarPinned&&sidebarOpen){sidebarOpen=false;updateSidebar();toggle.focus()}});
const pageIcons=['◉','✓','↻','◎','▦','↶','✎','☆','◈'];
actionPages.forEach((p,i)=>{const b=btn('', $('pages'),()=>{if(!sidebar.classList.contains('expanded')){sidebarOpen=true;updateSidebar();return}render(p);sidebarOpen=false;updateSidebar()});b.dataset.page=p;b.title=p;b.setAttribute('aria-label',p);const icon=el('span',pageIcons[i],b);icon.className='page-icon';icon.setAttribute('aria-hidden','true');el('span',p,b).className='page-label'});
const themeToggle=$('theme-toggle'), fullscreenToggle=$('fullscreen-toggle');
$('palette-toggle').onclick=cyclePalette;
themeToggle.onclick=()=>{const dark=!effectiveDark();updateAppearance({mode:dark?'dark':'light'},dark)};
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(state.appearance?.mode==='auto')theme()});
function syncFullscreen(){const active=Boolean(document.fullscreenElement);fullscreenToggle.setAttribute('aria-pressed',String(active));fullscreenToggle.title=active?'Sair da tela cheia':'Entrar em tela cheia';fullscreenToggle.setAttribute('aria-label',fullscreenToggle.title);fullscreenToggle.disabled=!active&&(!document.fullscreenEnabled||!document.documentElement.requestFullscreen)}
fullscreenToggle.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){$('status').textContent='Não foi possível alternar a tela cheia neste navegador.'}finally{syncFullscreen()}};
document.addEventListener('fullscreenchange',syncFullscreen);syncFullscreen();
$('brand-home').onclick=()=>render('Orbitar');
const quickSaveButton=$('quick-save');if(quickSaveButton)quickSaveButton.onclick=()=>exportBackup();
let updateRegistration=null,updateRegistrationPromise=null,updateChecking=false,updateApplying=false,updateTimeout=null;
function updateAvailable(reg){return Boolean(reg?.waiting&&navigator.serviceWorker.controller)}
function syncUpdateButton(){const ready=updateAvailable(updateRegistration);const b=$('apply-update');if(b){b.hidden=!ready;b.disabled=!ready||updateApplying;}document.querySelectorAll('#menus details').forEach(d=>{if(d.querySelector('summary').textContent==='Sistema')d.classList.toggle('update-available',ready)});}
function showUpdateAvailable(){syncUpdateButton();updateNotice('Nova versão disponível. Use Sistema > Verificar.');const worker=updateRegistration.waiting;if(worker){const channel=new MessageChannel();channel.port1.onmessage=e=>{channel.port1.close();if(updateRegistration.waiting===worker&&/^\d+\.\d+\.\d+(?:\.\d+)?$/.test(e.data?.version||''))updateNotice('Nova versão disponível: '+e.data.version)};worker.postMessage({type:'ORBITAR_VERSION'},[channel.port2]);setTimeout(()=>channel.port1.close(),5000)}}
function updateNotice(message){$('status').textContent=message;const info=$('update-info');if(info)info.textContent=message}
function openUpdateWindow(){const d=floatingWindow('update-window','Verificar atualizações');if(!$('update-info')){const body=el('div',undefined,d);body.className='floating-body';el('h2','Orbitar',body);el('p','Versão atual: '+ORBITAR_VERSION,body);const info=el('p','Verificando atualizações…',body);info.id='update-info';info.setAttribute('role','status');const b=btn('Atualizar',body,applyOrbitarUpdate);b.id='apply-update';b.hidden=true;btn('Verificar novamente',body,checkOrbitarUpdate);btn('Fechar',body,()=>setFloatingState(d,'closed'))}syncUpdateButton();checkOrbitarUpdate()}

function watchUpdate(reg){const observe=worker=>{if(!worker)return;worker.addEventListener('statechange',()=>{if(updateAvailable(reg))showUpdateAvailable();else syncUpdateButton();if(worker.state==='activated'&&!navigator.serviceWorker.controller)updateNotice('Serviço offline preparado.');if(worker.state==='redundant'&&!updateAvailable(reg))updateNotice('Não foi possível preparar a atualização.')})};observe(reg.installing);observe(reg.waiting);if(updateAvailable(reg))showUpdateAvailable();reg.addEventListener('updatefound',()=>observe(reg.installing));}
function updateBlockReason(busy,dialogOpen){return busy?'Aguarde a operação de arquivo terminar.':dialogOpen?'Salve ou feche o formulário antes de atualizar.':'';}
function applyOrbitarUpdate(){if(updateApplying||!updateAvailable(updateRegistration))return;const status=$('status');const reason=updateBlockReason(openBusy||backupBusy,Boolean(document.querySelector('dialog[open]')));if(reason){updateNotice(reason);return}const activeWarning=typeof activeActionEntries==='function'&&activeActionEntries(state).length?' Há ações em andamento. Elas não serão concluídas por esta atualização.':'';if(!confirm('Instalar a nova versão e recarregar o Orbitar? Alterações ainda não registradas na tela serão descartadas.'+activeWarning))return;try{flushMapear();}catch(e){updateNotice('Atualização cancelada: '+e.message);return}if(!save()){const detail=status.textContent||'Não foi possível preservar os dados locais.';updateNotice('Atualização cancelada: '+detail+' Exporte um backup antes de recarregar.');return}const worker=updateRegistration.waiting;if(!worker)return;updateApplying=true;syncUpdateButton();updateNotice('Ativando nova versão…');try{updateTimeout=setTimeout(()=>{updateApplying=false;syncUpdateButton();updateNotice('A ativação ainda não foi confirmada. Verifique novamente ou feche as abas do Orbitar.')},30000);worker.postMessage({type:'ORBITAR_ACTIVATE'})}catch(e){clearTimeout(updateTimeout);updateApplying=false;syncUpdateButton();updateNotice('Não foi possível solicitar a atualização.')}}
function onOrbitarControllerChange(){if(updateApplying){clearTimeout(updateTimeout);if(typeof authorizeConfirmedUpdateReload==='function')authorizeConfirmedUpdateReload();location.reload();return}syncUpdateButton();updateNotice('Nova versão ativada em outra aba. Salve alterações pendentes e recarregue esta página.');}
function compareOrbitarVersions(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return Math.sign(d)}return 0}
async function publishedOrbitarVersion(){const url=new URL('./version.js',location.href);url.searchParams.set('orbitar-check',String(Date.now()));const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);const match=(await response.text()).match(/ORBITAR_VERSION\s*=\s*['"](\d+\.\d+\.\d+(?:\.\d+)?)['"]/);if(!match)throw Error('Versão publicada inválida');return match[1]}
async function checkOrbitarUpdate(){if(updateChecking||updateApplying)return;updateChecking=true;try{if(navigator.onLine===false){updateNotice('Sem conexão para verificar atualizações.');return}updateNotice('Consultando versão publicada…');let published;try{published=await publishedOrbitarVersion()}catch(e){updateNotice('Consulta ao servidor falhou: '+e.message);return}if(compareOrbitarVersions(published,ORBITAR_VERSION)<=0){updateNotice('Não há novas versões disponíveis.');return}try{const reg=await prepareOrbitarWorker();if(updateAvailable(reg)){showUpdateAvailable();return}updateNotice('Versão '+published+' publicada. '+(reg.installing?'Preparando instalação…':'Aguardando preparação. Verifique novamente em instantes.'))}catch(e){updateNotice('Versão '+published+' publicada. Não foi possível preparar o serviço offline. Feche as outras abas do Orbitar e verifique novamente.');console.warn('Orbitar: preparação',e)}}finally{updateChecking=false}}
const watchedUpdateRegistrations=new WeakSet();
function registerOrbitarWorker(){if(!('serviceWorker' in navigator))return Promise.reject(new Error('Navegador sem suporte ao serviço offline'));if(!updateRegistrationPromise)updateRegistrationPromise=navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'}).then(reg=>{updateRegistration=reg;if(!watchedUpdateRegistrations.has(reg)){watchedUpdateRegistrations.add(reg);watchUpdate(reg)}return reg}).finally(()=>{updateRegistrationPromise=null});return updateRegistrationPromise}
async function prepareOrbitarWorker(){const sw=navigator.serviceWorker;if(!sw)throw Error('Serviço offline indisponível');let reg=await sw.getRegistration(location.href);if(!reg||(!reg.active&&!reg.waiting&&!reg.installing))reg=await registerOrbitarWorker();updateRegistration=reg;if(!watchedUpdateRegistrations.has(reg)){watchedUpdateRegistrations.add(reg);watchUpdate(reg)}if(reg.waiting||reg.installing)return reg;try{await reg.update();return reg}catch(e){if(e.name!=='InvalidStateError')throw e;reg=await registerOrbitarWorker();return reg}}
window.addEventListener('storage',e=>{if((e.key==='orbitar.v1'||e.key===null)&&e.newValue!==storageBaseline){pendingExternalRecords=null;if(!syncExternalRecords(e.newValue)){if(ressignificarMounted)ressignificarMounted.lock({force:true});if(ressignificarDiaryClose)closeRessignificarView();updateNotice('Dados alterados em outra aba. Se houver edição aberta ou conflito, preserve suas alterações antes de recarregar.');}}});
window.addEventListener('beforeunload',e=>{if(ressignificarMounted?.isDirty()||ressignificarBridge?.isBusy()){e.preventDefault();e.returnValue='';}});window.addEventListener('pagehide',()=>closeRessignificarView());window.addEventListener('pageshow',e=>{if(e.persisted&&(['Ressignificar','Meu Dia','Ressignificações'].includes(current)||globalThis.OrbitarRessignificarRelatedUI?.supports(current)))render(current);});
applyInterface();current=validateInterface(state.interface).home;updateSidebar();renderTags();theme();render(current);if(storageInvalid)updateNotice('Dados locais inválidos ou inacessíveis. Gravação bloqueada; abra um backup válido para recuperar.');if('serviceWorker'in navigator){
 const sw=navigator.serviceWorker;
 let hadController=Boolean(sw.controller),reportedController=null;
 function offlineStatus(){
  const controller=sw.controller;if(!controller)return;
  if(controller!==reportedController){
   reportedController=controller;
   try{const channel=new MessageChannel(),timeout=setTimeout(()=>channel.port1.close(),3000);
    channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();if(sw.controller===controller&&e.data?.version===ORBITAR_VERSION){const status=$('status');if(status&&!updateApplying&&!updateChecking)status.textContent=e.data.ready?(navigator.onLine===false?'Sem internet. Orbitar em modo offline.':'Orbitar preparado para uso offline.'):'Arquivos offline incompletos. Reconecte para preparar o cache.';}};
    controller.postMessage({type:'ORBITAR_OFFLINE_STATUS'},[channel.port2]);
   }catch{}
  }
  if(navigator.onLine!==false)try{controller.postMessage({type:'ORBITAR_WARM_ART'})}catch{}
 }
 async function initializeOffline(){
  try{
   const reg=await sw.getRegistration(location.href);
   if(reg&&(reg.active||reg.waiting||reg.installing)){updateRegistration=reg;if(!watchedUpdateRegistrations.has(reg)){watchedUpdateRegistrations.add(reg);watchUpdate(reg)}offlineStatus();}
   else if(navigator.onLine!==false)await registerOrbitarWorker();
   else if(!updateChecking&&!updateApplying)updateNotice('Sem internet. Abra o Orbitar conectado uma vez para preparar o modo offline.');
  }catch{if(!sw.controller&&!updateChecking&&!updateApplying)updateNotice('Cache offline ainda não preparado. Reconecte e abra novamente.')}
 }
 sw.addEventListener('controllerchange',()=>{if(hadController||updateApplying)onOrbitarControllerChange();hadController=Boolean(sw.controller);offlineStatus()});
 window.addEventListener('online',()=>{reportedController=null;initializeOffline()});
 window.addEventListener('offline',()=>{if(sw.controller&&!updateChecking&&!updateApplying)updateNotice('Sem internet. Os recursos locais continuam disponíveis.')});
 // Não espera registro, atualização, interface de rede ou arte para exibir os dados.
 initializeOffline();
}

// Keep floating windows below the actual header, including wrapped menus.
function appHeaderBottom(){return Math.max(0,document.querySelector('#desktop>header')?.getBoundingClientRect().bottom||0)}
function syncHeaderGeometry(){const top=appHeaderBottom();document.documentElement.style.setProperty('--app-header-height',top+'px');for(const d of document.querySelectorAll('.floating-settings:not([hidden])')){if(!d.style.top)continue;const r=d.getBoundingClientRect();d.style.top=Math.max(top,Math.min(innerHeight-r.height,r.top))+'px';d.style.left=Math.max(0,Math.min(innerWidth-r.width,r.left))+'px'}}
if(typeof ResizeObserver!=='undefined'){const headerObserver=new ResizeObserver(syncHeaderGeometry);headerObserver.observe(document.querySelector('#desktop>header'));window.addEventListener('resize',syncHeaderGeometry);syncHeaderGeometry()}

function openCalculator(){
 recordToolOpening('Calculadora');
 const d=floatingWindow('calculator-window','Calculadora');
 if($('calculator-display')){d.dispatchEvent(new Event('calculator-reopen'));d.focus();return}
 const content=el('div',undefined,d);content.className='calculator-content';const body=el('div',undefined,content);body.className='calculator-body';
 const heading=el('div',undefined,body);heading.className='calculator-heading';el('h2','Padrão',heading);const historyToggle=btn('Histórico',heading,()=>{historyPanel.hidden=!historyPanel.hidden;historyPage=0;historyToggle.setAttribute('aria-expanded',String(!historyPanel.hidden));layoutHistory();refreshHistory()});historyToggle.setAttribute('aria-expanded','false');
 const expression=el('div','',body);expression.className='calculator-expression';
 const display=el('output','0',body);display.id='calculator-display';display.setAttribute('aria-live','polite');
 const memory=el('div',undefined,body);memory.className='calculator-memory';
 const keys=el('div',undefined,body);keys.className='calculator-keys';
 const tools=el('div',undefined,body);tools.className='calculator-heading';
 const notice=el('small','',body);notice.setAttribute('role','status');
 const historyPanel=el('section',undefined,content);historyPanel.className='calculator-history';historyPanel.hidden=!validateToolSettings(state.toolSettings).calculatorHistory;historyToggle.setAttribute('aria-expanded',String(!historyPanel.hidden));
 const storageKey='orbitar-calculator-v1';let raw=null;try{raw=JSON.parse(localStorage.getItem(storageKey))}catch{}
 const restored=OrbitarCalculator.restore(raw);let session=restored.session;const memoryButtons={};let historyPage=0;
 function persist(){if(d.hidden)return;const r=maxControl.normal()||d.getBoundingClientRect();try{localStorage.setItem(storageKey,JSON.stringify({value:session.value,memory:session.memory,history:session.history,geometry:{left:r.left,top:r.top,width:r.width,height:r.height}}))}catch{notice.textContent='Não foi possível salvar as preferências da calculadora.'}}
 d.interfacePlace=place;function place(g){const b=OrbitarCalculator.bounds(g,innerWidth,innerHeight,appHeaderBottom());d.style.transform='none';for(const k of ['left','top','width','height'])d.style[k]=b[k]+'px';layoutHistory();}
 function layoutHistory(){const r=d.getBoundingClientRect();const side=!historyPanel.hidden&&innerWidth-r.right>=220;d.classList.toggle('history-side',side);d.classList.toggle('history-replace',!historyPanel.hidden&&!side);d.style.setProperty('--calc-scale',String(Math.min(1,Math.max(.35,(r.height-2)/460))));}

 const grip=el('div',undefined,d);grip.className='calculator-resize';grip.tabIndex=0;grip.setAttribute('role','button');grip.setAttribute('aria-label','Redimensionar calculadora com as setas');
 const maxControl=simpleToolMax(d,grip,place);
 grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const r=d.getBoundingClientRect(),x=e.clientX,y=e.clientY;grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>place({left:r.left,top:r.top,width:r.width+m.clientX-x,height:r.height+m.clientY-y});grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;persist()}};
 grip.onkeydown=e=>{const delta={ArrowRight:[16,0],ArrowLeft:[-16,0],ArrowDown:[0,16],ArrowUp:[0,-16]}[e.key];if(!delta)return;e.preventDefault();e.stopPropagation();const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width+delta[0],height:r.height+delta[1]});persist()};
 d.querySelector('header').addEventListener('pointerup',()=>{layoutHistory();persist()});d.querySelector('header').addEventListener('pointercancel',persist);
 function fit(){if(!d.hidden){if(!maxControl.fit())place(d.getBoundingClientRect());persist()}}
 window.addEventListener('resize',fit);d.addEventListener('calculator-reopen',fit);d.addEventListener('floating-restore',fit);

 function refreshHistory(){historyPanel.replaceChildren();const h=el('div',undefined,historyPanel);h.className='calculator-heading';el('strong','Histórico',h);btn('×',h,()=>{historyPanel.hidden=true;historyToggle.setAttribute('aria-expanded','false');layoutHistory();historyToggle.focus()}).setAttribute('aria-label','Fechar histórico');const page=OrbitarCalculator.historyPage(session.history,historyPage);historyPage=page.index;const list=el('div',undefined,historyPanel);list.className='calculator-history-list';if(!page.items.length)el('p','Nenhum cálculo realizado.',list);page.items.forEach((item,i)=>{const b=btn(item.expression.replaceAll('.',',')+' '+item.display.replace('.',','),list,()=>{session=OrbitarCalculator.recall(session,page.index*5+i);refresh();historyPanel.hidden=true;historyToggle.setAttribute('aria-expanded','false');layoutHistory();d.focus()});b.className='calculator-history-item';b.title=b.textContent});const nav=el('div',undefined,historyPanel);nav.className='calculator-heading';btn('‹',nav,()=>{historyPage--;refreshHistory()}).disabled=page.index===0;el('span',`${page.index+1} / ${page.total}`,nav);btn('›',nav,()=>{historyPage++;refreshHistory()}).disabled=page.index===page.total-1;btn('Limpar',historyPanel,()=>{session={...session,history:[]};historyPage=0;refresh()});}
 d.addEventListener('calculator-reload',()=>{let raw=null;try{raw=JSON.parse(localStorage.getItem(storageKey))}catch{}const restored=OrbitarCalculator.restore(raw);session=restored.session;historyPage=0;if(restored.geometry)place(restored.geometry);refresh();});
 function refresh(){persist();display.textContent=session.value.display.replace('.',',');expression.textContent=session.value.expression.replaceAll('.',',');memoryButtons.MR.disabled=memoryButtons.MC.disabled=session.memory===null;refreshHistory()}

 function run(key){session=OrbitarCalculator.command(session,key);notice.textContent='';refresh()}
 function pasteText(text){const next=OrbitarCalculator.paste(session,text);if(next===session){notice.textContent='Cole um número válido.';return}session=next;refresh();notice.textContent='Valor colado.'}
 for(const key of ['MC','MR','M+','M−','MS'])memoryButtons[key]=btn(key,memory,()=>run(key));
 btn('Copiar',tools,async()=>{try{await navigator.clipboard.writeText(display.textContent);notice.textContent='Valor copiado.'}catch{notice.textContent='Não foi possível copiar. Selecione o valor e use Ctrl+C.'}});
 btn('Colar',tools,async()=>{try{pasteText(await navigator.clipboard.readText())}catch{notice.textContent='Use Ctrl+V com a calculadora em foco.'}});
 d.addEventListener('paste',e=>{e.preventDefault();pasteText(e.clipboardData.getData('text/plain'))});
 d.addEventListener('copy',e=>{if(window.getSelection()?.toString())return;e.preventDefault();e.clipboardData.setData('text/plain',display.textContent)});
 d.addEventListener('keydown',e=>{if(!validateShortcutPrefs(state.shortcutPrefs).enabled||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;if(e.key==='Enter'&&e.target.closest('button')&&!e.target.closest('.calculator-keys'))return;const key=OrbitarCalculator.keyboard(e.key);if(key){e.preventDefault();e.stopPropagation();run(key)}});
 d.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))d.focus({preventScroll:true})});d.tabIndex=-1;
 const labels={'%':'Porcentagem','CE':'Limpar entrada','C':'Limpar tudo','⌫':'Apagar último dígito','1/x':'Inverso','x²':'Quadrado','√x':'Raiz quadrada','÷':'Dividir','×':'Multiplicar','−':'Subtrair','+':'Somar','±':'Alterar sinal',',':'Vírgula decimal','=':'Igual'};
 for(const key of ['%','CE','C','⌫','1/x','x²','√x','÷','7','8','9','×','4','5','6','−','1','2','3','+','±','0',',','=']){
  const b=btn(key,keys,()=>run(key));
  b.setAttribute('aria-label',labels[key]||key);b.className=key==='='?'calculator-equals':/^\d$/.test(key)?'calculator-number':'calculator-function';
 }
 if(restored.geometry)place(restored.geometry);else {const r=d.getBoundingClientRect();place({...r,left:r.left,top:r.top,width:340,height:460})}
 refresh();d.focus();
}

// Datadora: fundamental civil-date calculations.
function openDatacalc(){
 recordToolOpening('Datadora');
 const d=floatingWindow('datacalc-window','Datadora');if($('datacalc-body')){d.dispatchEvent(new Event('dc-reopen'));d.querySelector('select').focus();return}
 const body=el('div',undefined,d);body.id='datacalc-body';const D=OrbitarDatacalc;
 const mode=el('select',undefined,body);mode.setAttribute('aria-label','Modalidade de cálculo');for(const [v,t] of [['interval','Intervalo'],['shift','Deslocamento'],['age','Idade'],['info','Consultar data'],['work','Dias úteis'],['countdown','Contagem regressiva']]){const o=el('option',t,mode);o.value=v}
 const fields=el('div',undefined,body),result=el('output','',body);result.setAttribute('aria-live','polite');const bar=el('progress',undefined,result);bar.max=100;bar.hidden=true;let a=D.today(),b=a;let transferTarget=null, validResult=false, snapshot=null, restore=null, history=[], remember=true;try{const h=JSON.parse(localStorage.getItem('orbitar-datacalc-history'));if(h){remember=h.remember!==false;history=Array.isArray(h.items)?h.items.filter(x=>x&&typeof x.result==='string'&&Array.isArray(x.values)&&typeof x.mode==='string').slice(0,50):[]}}catch{};const persist=()=>{try{localStorage.setItem('orbitar-datacalc-history',JSON.stringify({remember,items:history}));return true}catch{return false}};let workPrefs={week:[false,true,true,true,true,true,false],holidays:[]};try{const saved=JSON.parse(localStorage.getItem('orbitar-datacalc-work'));if(saved&&Array.isArray(saved.week)&&saved.week.length===7&&Array.isArray(saved.holidays))workPrefs={week:saved.week.map(Boolean),holidays:saved.holidays.filter(h=>h&&D.parse(h.date)!==null&&typeof h.scope==='string')}}catch{};const saveWork=()=>{try{localStorage.setItem('orbitar-datacalc-work',JSON.stringify(workPrefs))}catch{}};
 const draftKey='orbitar-datacalc-draft';let drafts={modes:{}},hydrating=false,renderedMode=null;
 try{drafts=D.validateDraft(JSON.parse(localStorage.getItem(draftKey)))}catch{}
 const controls=()=>[...fields.querySelectorAll('input,select')].filter(x=>!x.closest('.dc-calendar'));
 function saveDraft(){if(hydrating||!renderedMode)return;drafts.mode=renderedMode;drafts.modes[renderedMode]=controls().map(x=>x.orbitarDateDraft?x.orbitarDateDraft():({value:x.value,checked:!!x.checked}));try{localStorage.setItem(draftKey,JSON.stringify(drafts))}catch{}}
 function renderMode(){hydrating=true;renderedMode=mode.value;fields.replaceChildren();let inclusive=false,sign=1,nums=[],march=false,progressStart=null,workOp='count',workN,workEnd,workAmount,holidayEnabled=true;const first=createOrbitarDateInput(fields,mode.value==='age'?'Nascimento':mode.value==='info'?'Data':'Data inicial',a,t=>{a=t;refresh()});let second;
 if(['interval','age','countdown'].includes(mode.value))second=createOrbitarDateInput(fields,mode.value==='age'?'Referência':'Data final',b,t=>{b=t;refresh()});
 if(mode.value==='age'){const l=el('label',undefined,fields),c=el('input',undefined,l);c.type='checkbox';l.append(' Aniversário em 1º de março (nascidos em 29/02)');c.onchange=()=>{march=c.checked;refresh()}}
 if(mode.value==='countdown'){createOrbitarDateInput(fields,'Início do período (opcional)',null,t=>{progressStart=t;refresh()})}
 if(mode.value==='interval'){const row=el('div',undefined,fields);row.className='dc-row';btn('Inverter',row,()=>{const old=a;first.set(b);second.set(old)});const label=el('label',undefined,row),check=el('input',undefined,label);check.type='checkbox';label.append(' Incluir ambas as datas');check.onchange=()=>{inclusive=check.checked;refresh()}}
 if(mode.value==='shift'){const dir=el('select',undefined,fields);dir.setAttribute('aria-label','Operação');for(const [v,t] of [[1,'Adicionar'],[-1,'Subtrair']]){const o=el('option',t,dir);o.value=v}dir.onchange=()=>{sign=+dir.value;refresh()};const row=el('div',undefined,fields);row.className='dc-period';for(const t of ['Anos','Meses','Semanas','Dias']){const l=el('label',t,row),i=el('input',undefined,l);i.type='text';i.inputMode='numeric';i.value='0';i.oninput=refresh;nums.push(i)}el('small','Anos e meses primeiro; depois semanas e dias.',fields)}
 if(mode.value==='work'){const op=el('select',undefined,fields);op.setAttribute('aria-label','Operação de dias úteis');for(const [v,t] of [['count','Contar dias úteis'],['add','Adicionar dias úteis'],['sub','Subtrair dias úteis']]){const o=el('option',t,op);o.value=v}workEnd=el('div',undefined,fields);createOrbitarDateInput(workEnd,'Data final',b,t=>{b=t;refresh()});const incl=el('label',undefined,workEnd),ck=el('input',undefined,incl);ck.type='checkbox';incl.append(' Incluir data final');ck.onchange=()=>{inclusive=ck.checked;refresh()};workAmount=el('label','Quantidade de dias úteis',fields);workN=el('input',undefined,workAmount);workN.inputMode='numeric';workN.value='1';workN.oninput=refresh;workAmount.hidden=true;op.onchange=()=>{workOp=op.value;workEnd.hidden=workOp!=='count';workAmount.hidden=workOp==='count';refresh()};const week=el('div',undefined,fields);week.className='dc-workweek';for(const [i,t] of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].entries()){const l=el('label',t,week),c=el('input',undefined,l);c.type='checkbox';c.checked=workPrefs.week[i];c.onchange=()=>{workPrefs.week[i]=c.checked;saveWork();refresh()}}const hl=el('label',undefined,fields),hc=el('input',undefined,hl);hc.type='checkbox';hc.checked=true;hl.append(' Descontar feriados cadastrados');hc.onchange=()=>{holidayEnabled=hc.checked;refresh()};const panel=el('div',undefined,fields);panel.hidden=true;btn('Gerenciar feriados',fields,()=>{const opening=panel.hidden;for(const child of fields.children)if(child!==panel)child.hidden=opening;panel.hidden=!opening;result.hidden=actions.hidden=opening;if(!opening){workEnd.hidden=workOp!=='count';workAmount.hidden=workOp==='count'}});btn('Voltar aos cálculos',panel,()=>{panel.hidden=true;for(const child of fields.children)if(child!==panel)child.hidden=false;workEnd.hidden=workOp!=='count';workAmount.hidden=workOp==='count';result.hidden=actions.hidden=false});let hd=null,page=0;createOrbitarDateInput(panel,'Data do feriado',null,t=>{hd=t;saveDraft()});const scope=el('select',undefined,panel);scope.setAttribute('aria-label','Abrangência');for(const t of ['Nacional','Estadual','Municipal','Pessoal','Ponto facultativo'])el('option',t,scope);const msg=el('small','',panel),list=el('div',undefined,panel);function showH(){list.replaceChildren();const max=Math.max(0,Math.ceil(workPrefs.holidays.length/2)-1);page=Math.min(page,max);for(const h of workPrefs.holidays.slice(page*2,page*2+2)){const row=el('div',undefined,list);row.className='dc-row';const label=el('span',regionalDatacalcText(h.date)+' · '+h.scope,row);label.dataset.regionalHoliday=h.date+' · '+h.scope;btn('Excluir',row,()=>{workPrefs.holidays=workPrefs.holidays.filter(x=>x!==h);saveWork();showH();refresh()})}const nav=el('div',undefined,list);nav.className='dc-row';btn('‹',nav,()=>{page=Math.max(0,page-1);showH()});el('span',`${page+1}/${max+1}`,nav);btn('›',nav,()=>{page=Math.min(max,page+1);showH()})}btn('Cadastrar',panel,()=>{if(hd===null){msg.textContent='Informe uma data válida.';return}const date=D.format(hd);if(!workPrefs.holidays.some(h=>h.date===date&&h.scope===scope.value))workPrefs.holidays.push({date,scope:scope.value});saveWork();saveDraft();msg.textContent='Feriado registrado.';showH();refresh()});showH();el('small','Contagem: início incluído, fim opcional. Deslocamento: início excluído. Pontos facultativos não são descontados.',fields)}
 function refresh(){transferTarget=null;validResult=false;let text='Preencha datas válidas.';if(a!==null){if(mode.value==='interval'&&b!==null){validResult=true;const n=D.difference(a,b),v=D.duration(Math.min(a,b),Math.max(a,b));text=`${Math.abs(n)+(inclusive?1:0)} dias ${inclusive?'contados':'decorridos'}${n<0?' (sentido inverso)':''}\n${v.years} anos, ${v.months} meses e ${v.days} dias decorridos`}
 else if(mode.value==='age'&&b!==null){const v=D.age(a,b,march);validResult=!!v;const next=D.birthday(a,b,march);text=v?`${v.years} anos, ${v.months} meses e ${v.days} dias\n${v.totalDays} dias de vida · ${D.weekday(a)}`+(next?`\nAniversário: ${D.format(next.date)} · ${next.age} anos · ${next.days} dias restantes`:''):'Nascimento posterior à referência.'}
 else if(mode.value==='shift'){const values=nums.map(i=>/^\d+$/.test(i.value)?Number(i.value):NaN);if(values.every(v=>Number.isSafeInteger(v)&&v<=3652058)){const [y,m,w,dd]=values,t=D.shift(a,sign*(y*12+m),sign*(w*7+dd));transferTarget=t;validResult=t!==null;text=t===null?'Resultado fora do intervalo 0001–9999.':`${D.format(t)}\n${D.weekday(t)}`}else text='Informe períodos inteiros não negativos.'}
 else if(mode.value==='work'){const hs=holidayEnabled?workPrefs.holidays.filter(h=>h.scope!=='Ponto facultativo').map(h=>D.parse(h.date)):[];if(workOp==='count'&&b!==null){const n=D.workCount(a,b,workPrefs.week,hs,inclusive);validResult=true;text=`${n} dias úteis${b<a?' (sentido inverso)':''}`}else if(workOp!=='count'){const n=/^\d+$/.test(workN.value)?Number(workN.value):NaN;const t=D.workShift(a,(workOp==='sub'?-1:1)*n,workPrefs.week,hs);transferTarget=t;validResult=t!==null;text=t===null?'Verifique a quantidade, jornada e limites da data.':D.format(t)+' · '+D.weekday(t)}}else if(mode.value==='countdown'&&b!==null){const v=D.countdown(a,b);transferTarget=b;validResult=true;text=v.direction===0?'É hoje (data de referência).':`${v.direction>0?'Faltam':'Passaram'} ${v.days} dias\n${v.weeks} semanas e ${v.remainder} dias`;const pct=D.progress(progressStart,b,a);if(pct!==null)text+=`\nProgresso: ${pct.toFixed(1).replace('.',',')}%`}else if(mode.value==='info'){transferTarget=a;validResult=true;const v=D.info(a);text=`${v.weekday} · dia ${v.ordinal} do ano\nSemana ISO ${v.isoWeek}/${v.isoYear} · ${v.quarter}º trimestre · ${v.semester}º semestre\n${v.monthDays} dias no mês · ${v.yearDays} no ano\n${v.remaining} dias restantes no ano`}}
 result.textContent=regionalDatacalcText(text);const pct=mode.value==='countdown'&&validResult?D.progress(progressStart,b,a):null;if(pct!==null){bar.value=pct;bar.hidden=false;bar.setAttribute('aria-label','Progresso do período');result.append(bar)}copy.disabled=copyFull.disabled=save.disabled=!validResult;agenda.disabled=task.disabled=!validResult||!D.transferDate(transferTarget);snapshot={mode:mode.value,a:D.format(a),b:D.format(b),values:[...fields.querySelectorAll('input,select')].filter(x=>!x.closest('.dc-calendar')&&!x.closest('[hidden]')).map(x=>x.orbitarDateDraft?x.orbitarDateDraft():({value:x.value,checked:x.checked})),result:text};saveDraft();}
 if(!restore&&drafts.modes[mode.value]){const saved=drafts.modes[mode.value];controls().forEach((c,i)=>{const v=saved[i];if(!v)return;if(c.orbitarDateRestore)c.orbitarDateRestore(v);else c.value=v.value;if(c.type==='checkbox')c.checked=v.checked;c.dispatchEvent(new Event(c.tagName==='SELECT'||c.type==='checkbox'?'change':'input'));});}
 if(restore){const old=restore;restore=null;for(let i=0;i<old.values.length;i++){const controls=[...fields.querySelectorAll('input,select')].filter(x=>!x.closest('.dc-calendar')&&!x.closest('[hidden]'));const c=controls[i],v=old.values[i];if(!c||!v)continue;if(c.orbitarDateRestore)c.orbitarDateRestore(v);else c.value=v.value;if(c.type==='checkbox')c.checked=!!v.checked;c.dispatchEvent(new Event(c.tagName==='SELECT'||c.type==='checkbox'?'change':'input'));} }
 hydrating=false;refresh();d.refreshRegional=()=>{hydrating=true;for(const c of controls())c.orbitarDateRefresh?.();hydrating=false;refresh();if(!panel.hidden)showHistory();for(const n of fields.querySelectorAll('[data-regional-holiday]'))n.textContent=regionalDatacalcText(n.dataset.regionalHoliday);};}
 const actions=el('div',undefined,body);actions.className='dc-row';const status=el('small','',body);status.setAttribute('aria-live','polite');const copy=btn('Copiar',actions,async()=>{try{await navigator.clipboard.writeText(result.textContent);status.textContent='Resultado copiado.'}catch{const r=document.createRange();r.selectNodeContents(result);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);status.textContent='Resultado selecionado. Use Ctrl+C.'}});const copyFull=btn('Copiar detalhes',actions,async()=>{if(!validResult)return;const detail=`Datadora — ${mode.selectedOptions[0].textContent}\n${[...fields.querySelectorAll('input,select')].filter(x=>!x.closest('.dc-calendar')&&!x.closest('[hidden]')).map(x=>`${x.getAttribute('aria-label')||x.closest('label')?.textContent.trim()||'Data/valor'}: ${x.type==='checkbox'?(x.checked?'Sim':'Não'):x.value}`).join('\n')}\nResultado: ${result.textContent}`;try{await navigator.clipboard.writeText(detail);status.textContent='Detalhes copiados.'}catch{status.textContent=detail;status.style.whiteSpace='pre-line'}});const save=btn('Registrar',actions,()=>{if(!validResult)return;if(!remember){status.textContent='Histórico desativado.';return}history=D.historyAdd(history,snapshot);const ok=persist();status.textContent=ok?'Cálculo registrado.':'Registrado apenas nesta sessão.';actionFeedback(status.textContent,ok?'success':'info')});const send=page=>{const date=D.transferDate(transferTarget);if(!validResult||!date||$('dialog').open)return;if(page==='Fazer')editor('Fazer',{date});else extendedEditor('Agendar',{when:new Date(date+'T09:00:00').getTime()});};const agenda=btn('Agendar',actions,()=>send('Agendar')),task=btn('Fazer',actions,()=>send('Fazer'));agenda.title=task.title='Usar a data resultante ou consultada';const panel=el('div',undefined,body);panel.hidden=true;let page=0;function showHistory(){panel.replaceChildren();const top=el('div',undefined,panel);top.className='dc-row';btn('Voltar',top,()=>{panel.hidden=true;for(const x of [mode,fields,result,actions,status])x.hidden=false;mode.focus()});const l=el('label',undefined,panel),ck=el('input',undefined,l);ck.type='checkbox';ck.checked=remember;l.append(' Registrar histórico');ck.onchange=()=>{remember=ck.checked;persist()};const max=Math.max(0,Math.ceil(history.length/3)-1);page=Math.min(page,max);if(!history.length)el('p','Nenhum cálculo registrado.',panel);for(const h of history.slice(page*3,page*3+3)){const row=el('div',undefined,panel);row.className='dc-history-item';const t=el('span',regionalDatacalcText(h.a+' · '+h.result),row);t.title=t.textContent;btn('Reutilizar',row,()=>{a=D.parse(h.a);b=D.parse(h.b);mode.value=h.mode;if(!mode.value)mode.value='interval';restore=h;panel.hidden=true;for(const x of [mode,fields,result,actions,status])x.hidden=false;renderMode()});btn('Excluir',row,()=>{history=history.filter(x=>x!==h);persist();showHistory()})}const nav=el('div',undefined,panel);nav.className='dc-row';btn('Anterior',nav,()=>{page=Math.max(0,page-1);showHistory()}).disabled=page===0;el('span',`${page+1}/${max+1}`,nav);btn('Próxima',nav,()=>{page=Math.min(max,page+1);showHistory()}).disabled=page===max;btn('Limpar histórico',panel,()=>{if(confirm('Excluir todos os cálculos registrados?')){history=[];persist();showHistory()}})}btn('Histórico',actions,()=>{for(const x of [mode,fields,result,actions,status])x.hidden=true;panel.hidden=false;showHistory()});mode.onchange=()=>{result.hidden=actions.hidden=false;renderMode()};fields.addEventListener("input",saveDraft);fields.addEventListener("change",saveDraft);fields.addEventListener("focusout",saveDraft);const initialMode=validateToolSettings(state.toolSettings).dateMode;if(initialMode!=='remember')mode.value=initialMode;else if(drafts.mode)mode.value=drafts.mode;renderMode();mode.focus();
 const grip=btn('↘',d,()=>{});grip.className='dc-resize';grip.setAttribute('aria-label','Redimensionar janela da Datadora');grip.title='Arraste ou use as setas para ajustar largura e altura';
 const key='orbitar-datacalc-geometry';function saveGeometry(){if(d.hidden)return;const r=maxControl.normal()||d.getBoundingClientRect();try{localStorage.setItem(key,JSON.stringify({left:r.left,top:r.top,width:r.width,height:r.height}))}catch{}}
 d.interfacePlace=place;function place(g={}){const r=d.getBoundingClientRect(),w=Math.min(Math.max(340,Number(g.width)||r.width||460),innerWidth-16);d.style.transform='none';d.style.width=w+'px';if(Number.isFinite(g.height))d.style.minHeight=Math.min(Math.max(0,g.height),Math.max(0,innerHeight-appHeaderBottom()-8))+'px';d.style.left=Math.max(8,Math.min(innerWidth-w-8,Number.isFinite(g.left)?g.left:r.left))+'px';d.style.top=Math.max(appHeaderBottom(),Math.min(innerHeight-d.offsetHeight-8,Number.isFinite(g.top)?g.top:r.top))+'px'}
 const maxControl=simpleToolMax(d,grip,place);let g;try{g=JSON.parse(localStorage.getItem(key))}catch{}place(g||{});grip.onpointerdown=e=>{if(e.button!==0)return;const r=d.getBoundingClientRect();grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>place({left:r.left,top:r.top,width:r.width+m.clientX-e.clientX,height:r.height+m.clientY-e.clientY});grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;saveGeometry()}};grip.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width+(e.key==='ArrowRight'?16:e.key==='ArrowLeft'?-16:0),height:r.height+(e.key==='ArrowDown'?16:e.key==='ArrowUp'?-16:0)});saveGeometry()};d.querySelector('header').addEventListener('pointerup',saveGeometry);const fit=()=>{if(!d.hidden&&!maxControl.fit())place()};d.addEventListener('dc-reload',()=>{history=[];remember=true;workPrefs={week:[false,true,true,true,true,true,false],holidays:[]};try{const h=JSON.parse(localStorage.getItem('orbitar-datacalc-history'));if(h){remember=h.remember!==false;history=Array.isArray(h.items)?h.items.filter(x=>x&&typeof x.result==='string'&&Array.isArray(x.values)&&typeof x.mode==='string').slice(0,50):[]}}catch{}try{const w=JSON.parse(localStorage.getItem('orbitar-datacalc-work'));if(w&&Array.isArray(w.week)&&w.week.length===7&&Array.isArray(w.holidays))workPrefs={week:w.week.map(Boolean),holidays:w.holidays.filter(h=>h&&D.parse(h.date)!==null&&typeof h.scope==='string')}}catch{}drafts={modes:{}};try{drafts=D.validateDraft(JSON.parse(localStorage.getItem(draftKey)))}catch{}a=D.today();b=a;restore=null;mode.value=drafts.mode||'interval';if(!mode.value)mode.value='interval';panel.hidden=true;for(const x of [mode,fields,result,actions,status])x.hidden=false;renderMode();try{place(JSON.parse(localStorage.getItem(key))||{})}catch{}});d.addEventListener('dc-reopen',fit);d.addEventListener('floating-restore',fit);window.addEventListener('resize',fit);if(typeof ResizeObserver!=='undefined')new ResizeObserver(fit).observe(body);

}

// Mapeadora: isolated same-origin editor, sharing only the Orbitar theme.
function openMapear(){
 recordToolOpening('Mapeadora');
 const d=floatingWindow('mapear-window','Mapeadora');
 let frame=d.querySelector('iframe');
 if(frame){frame.focus();return;}
 frame=el('iframe',undefined,d);frame.title='Editor de mapas mentais';frame.src='./mapear/index.html';
 const sync=()=>{const root=document.documentElement, css=getComputedStyle(root),v=k=>css.getPropertyValue(k).trim();frame.contentWindow?.postMessage({type:'orbitar-mapear-theme',dark:root.classList.contains('dark'),colors:{bg:v('--bg'),panel:v('--surface'),ink:v('--ink'),acc:v('--accent'),bd:v('--color-3'),dot:v('--color-2'),node:v('--surface'),line:v('--color-4')}},location.origin);};
 frame.addEventListener('load',sync);new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class','style']});
 const key='orbitar-mapear-geometry';
 const header=d.querySelector('header'),controls=header.querySelector('.window-controls');
 let normal={},maximized=false;
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&typeof saved==='object')normal=saved}catch{}
 d.interfacePlace=place;function place(g=normal){const r=d.getBoundingClientRect();const b=mapearGeometry(g,{width:innerWidth,height:innerHeight,top:appHeaderBottom()},r,maximized);d.style.transform='none';for(const k of ['left','top','width','height'])d.style[k]=b[k]+'px';}
 function remember(){if(d.hidden||maximized)return;const r=d.getBoundingClientRect();normal={left:r.left,top:r.top,width:r.width,height:r.height};try{localStorage.setItem(key,JSON.stringify(normal))}catch{}}
 const maximize=btn('□',controls,()=>{if(!maximized)remember();maximized=!maximized;maximize.textContent=maximized?'❐':'□';maximize.title=maximized?'Restaurar tamanho':'Maximizar Mapeadora';maximize.setAttribute('aria-label',maximize.title);maximize.setAttribute('aria-pressed',String(maximized));grip.hidden=maximized;d.classList.toggle('mapear-maximized',maximized);place();});
 controls.insertBefore(maximize,controls.lastElementChild);maximize.title='Maximizar Mapeadora';maximize.setAttribute('aria-label',maximize.title);maximize.setAttribute('aria-pressed','false');
 const grip=btn('↘',d,()=>{});grip.className='mapear-resize';grip.title='Redimensionar: arraste ou use as setas';grip.setAttribute('aria-label',grip.title);
 const drag=header.onpointerdown;header.onpointerdown=e=>{if(!maximized)drag(e)};header.addEventListener('pointerup',remember);header.addEventListener('pointercancel',remember);
 grip.onpointerdown=e=>{if(e.button!==0||maximized)return;e.preventDefault();const r=d.getBoundingClientRect();grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>place({left:r.left,top:r.top,width:r.width+m.clientX-e.clientX,height:r.height+m.clientY-e.clientY});grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;remember()}};
 grip.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width+(e.key==='ArrowRight'?16:e.key==='ArrowLeft'?-16:0),height:r.height+(e.key==='ArrowDown'?16:e.key==='ArrowUp'?-16:0)});remember()};
 d.addEventListener('floating-restore',()=>{place();frame.focus()});window.addEventListener('resize',()=>{if(!d.hidden)place()});place();remember();
}

function mapearGeometry(g,v,r,maximized=false){
 const top=Math.max(0,v.top)+8,aw=Math.max(1,v.width-16),ah=Math.max(1,v.height-top-8);
 const num=(x,f)=>Number.isFinite(x)?x:f;
 const w=maximized?aw:Math.min(aw,Math.max(560,num(g.width,r.width||1000)));
 const h=maximized?ah:Math.min(ah,Math.max(360,num(g.height,r.height||700)));
 return {width:w,height:h,left:maximized?8:Math.max(8,Math.min(v.width-w-8,num(g.left,r.left||8))),top:maximized?top:Math.max(top,Math.min(v.height-h-8,num(g.top,r.top||top)))};
}

function openOrcadora(){
 recordToolOpening('Orçadeira');
 const d=floatingWindow('orcadora-window','Orçadeira');if(d.querySelector('.orc-body'))return;
 const geo='orbitar-orcadora-geometry';let items=[],page=0,editing=-1,normal={},maximized=false;
 let data=validateOrcadora(state.orcadora);const active=()=>data.budgets.find(b=>b.id===data.current);items=active().items;
 try{normal=JSON.parse(localStorage.getItem(geo))||{}}catch{}
 const body=el('div',undefined,d);body.className='orc-body';const tools=el('div',undefined,body);tools.className='orc-tools';const picker=el('select',undefined,tools);picker.setAttribute('aria-label','Meus orçamentos');
 function store(next){const old=state.orcadora;try{if(!old&&localStorage.getItem('orbitar-orcadora-draft-v1'))throw Error('Migração pendente');state.orcadora=validateOrcadora(next);if(!save())throw Error('Falha');data=state.orcadora;items=active().items;return true}catch{state.orcadora=old;notice.textContent='Não foi possível salvar o orçamento.';return false}}
 function refresh(){picker.replaceChildren();for(const b of data.budgets){const o=el('option',b.name,picker);o.value=b.id}picker.value=data.current;page=0;reset();restoreItem();showFinance(false);draw()}
 function change(fn){const next=JSON.parse(JSON.stringify(data));fn(next);if(store(next))refresh();else picker.value=data.current}
 picker.onchange=()=>change(n=>n.current=picker.value);
 function create(copy){const name=prompt('Nome do orçamento',copy?active().name+' — cópia':'Novo orçamento');if(!name?.trim())return;change(n=>{const id=crypto.randomUUID();n.budgets.push({id,name:name.trim(),items:copy?JSON.parse(JSON.stringify(items)):[],...(copy&&active().commercial?{commercial:JSON.parse(JSON.stringify(active().commercial))}:{}),...(copy&&active().finance?{finance:JSON.parse(JSON.stringify(active().finance))}:{})});n.current=id})}
 btn('Novo',tools,()=>create(false));btn('Renomear',tools,()=>{const name=prompt('Nome do orçamento',active().name);if(name?.trim())change(n=>n.budgets.find(b=>b.id===n.current).name=name.trim())});btn('Duplicar',tools,()=>create(true));btn('Excluir orçamento',tools,()=>{if(confirm('Excluir este orçamento e todos os seus itens?'))change(n=>{n.budgets=n.budgets.filter(b=>b.id!==n.current);if(!n.budgets.length)n.budgets=validateOrcadora(null).budgets;n.current=n.budgets[0].id})});
 const form=el('form',undefined,body);form.className='orc-form';
 function field(label,type){const l=el('label',label,form),i=el('input',undefined,l);i.type='text';i.required=true;if(type){i.inputMode='decimal';i.maxLength=4096;}return i;}
 const name=field('Descrição'),q=field('Quantidade',true),p=field('Preço unitário (R$)',true);const category=field('Categoria');category.required=false;category.maxLength=60;name.maxLength=120;q.value='1';p.value='0';const submit=el('button','Adicionar',form);submit.type='submit';const cancel=btn('Cancelar edição',form,()=>{reset();persistDraft('item',null)});cancel.hidden=true;
 const notice=el('div','',body);notice.setAttribute('role','status');const list=el('div',undefined,body);list.className='orc-list';const nav=el('div',undefined,body);nav.className='orc-nav';const sum=el('output','',body);sum.className='orc-total';sum.setAttribute('aria-live','polite');
 const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const finance=el('form',undefined,body);finance.className='orc-finance';finance.hidden=true;const finFields={};
 function finField(key,label){const l=el('label',label,finance),i=el('input',undefined,l);i.inputMode='decimal';i.maxLength=4096;finFields[key]=i;return i;}
 const modeLabel=el('label','Tipo de desconto',finance),mode=el('select',undefined,modeLabel);for(const [v,t] of [['percent','Percentual (%)'],['fixed','Fixo (R$)']]){const o=el('option',t,mode);o.value=v;}
 for(const [k,t] of [['discount','Desconto'],['freight','Frete (R$)'],['fees','Taxas (R$)'],['extra','Outros acréscimos (R$)'],['limit','Limite (R$, opcional)'],['realized','Realizado (R$, opcional)']])finField(k,t);
 const finSave=el('button','Aplicar valores',finance);finSave.type='submit';const finBack=btn('Voltar aos itens',finance,()=>showFinance(false));finBack.type='button';const finToggle=btn('Valores financeiros',tools,()=>showFinance(finance.hidden));
 function showFinance(open){pdfPanel.hidden=true;commercialPanel.hidden=comparePanel.hidden=true;sum.hidden=false;finance.hidden=!open;form.hidden=list.hidden=nav.hidden=open;finToggle.textContent=open?'Itens':'Valores financeiros';if(open){const f=active().finance||{};mode.value=f.discountType||'percent';for(const [k,i] of Object.entries(finFields))i.value=f[k]==null?(['limit','realized'].includes(k)?'':'0'):String(f[k]/100);const r=active().drafts?.finance;if(r){mode.value=r.discountType;for(const [k,i] of Object.entries(finFields))i.value=r[k];} }draw();}
 finance.onsubmit=e=>{e.preventDefault();try{const raw=Object.fromEntries(Object.entries(finFields).map(([k,i])=>[k,i.value]));raw.discountType=mode.value;const f=OrbitarOrcadora.financial(raw),n=JSON.parse(JSON.stringify(data));n.budgets.find(b=>b.id===n.current).finance=f;delete n.budgets.find(b=>b.id===n.current).drafts?.finance;if(store(n)){notice.textContent='Valores financeiros salvos.';draw();}}catch(err){notice.textContent=err.message;}};
 const commercialPanel=el('form',undefined,body);commercialPanel.className='orc-finance';commercialPanel.hidden=true;const commercialFields={};
 for(const [k,label,max] of [['supplier','Fornecedor',120],['payment','Pagamento',160],['delivery','Prazo de entrega',100],['warranty','Garantia',100],['notes','Observações',300]]){const l=el('label',label,commercialPanel),i=el('input',undefined,l);i.maxLength=max;commercialFields[k]=i;}
 const commercialSave=el('button','Salvar condições',commercialPanel);commercialSave.type='submit';const commercialBack=btn('Voltar aos itens',commercialPanel,()=>showFinance(false));commercialBack.type='button';
 const comparePanel=el('div',undefined,body);comparePanel.className='orc-compare';comparePanel.hidden=true;const selectors=el('div',undefined,comparePanel);selectors.className='orc-compare-select';const choices=[];for(let i=0;i<3;i++){const l=el('label','Proposta '+(i+1),selectors),select=el('select',undefined,l);choices.push(select);select.onchange=renderComparison;}
 const comparison=el('div',undefined,comparePanel);comparison.className='orc-comparison';const compareNav=el('div',undefined,comparePanel);compareNav.className='orc-nav';let comparePage=0;
 function switchPanel(panel){pdfPanel.hidden=true;form.hidden=list.hidden=nav.hidden=finance.hidden=sum.hidden=true;commercialPanel.hidden=panel!==commercialPanel;comparePanel.hidden=panel!==comparePanel;finToggle.textContent='Valores financeiros';}
 btn('Condições',tools,()=>{switchPanel(commercialPanel);for(const [k,i] of Object.entries(commercialFields))i.value=active().drafts?.commercial?.[k]??active().commercial?.[k]??'';});
 commercialPanel.onsubmit=e=>{e.preventDefault();try{const c=OrbitarOrcadora.commercial(Object.fromEntries(Object.entries(commercialFields).map(([k,i])=>[k,i.value])));const n=JSON.parse(JSON.stringify(data));n.budgets.find(b=>b.id===n.current).commercial=c;delete n.budgets.find(b=>b.id===n.current).drafts?.commercial;if(store(n))notice.textContent='Condições comerciais salvas.';}catch(err){notice.textContent=err.message;}};
 btn('Comparar',tools,()=>{switchPanel(comparePanel);const ordered=[active(),...data.budgets.filter(b=>b.id!==data.current)];choices.forEach((select,i)=>{select.replaceChildren();const empty=el('option','Não selecionar',select);empty.value='';for(const b of ordered){const o=el('option',b.name,select);o.value=b.id;}select.value=ordered[i]?.id||'';});comparePage=0;renderComparison();});
 function renderComparison(){const rows=OrbitarOrcadora.compare(data.budgets,choices.map(x=>x.value));comparison.replaceChildren();compareNav.replaceChildren();if(rows.length<2){el('p','Selecione pelo menos dois orçamentos distintos.',comparison);return;}const max=Math.max(1,...rows.map(r=>r.planned));const pages=rows.length;comparePage=Math.min(comparePage,pages-1);for(const r of rows){const line=el('div',undefined,comparison);line.className='orc-compare-line';const label=el('span',r.name,line);label.title=r.name;el('strong',money(r.planned),line);const bar=el('div',undefined,line);bar.className='orc-bar';const fill=el('div',undefined,bar);fill.style.width=(r.planned/max*100)+'%';}el('small','Diferença entre extremos: '+money(rows.at(-1).planned-rows[0].planned),comparison);const r=rows[comparePage];const details=el('div',undefined,comparison);details.className='orc-commercial-details';el('strong',r.name,details);for(const [k,label] of [['supplier','Fornecedor'],['payment','Pagamento'],['delivery','Prazo'],['warranty','Garantia'],['notes','Observações']]){const t=el('div',label+': '+(r.commercial[k]||'Não informado'),details);t.title=t.textContent;}btn('‹',compareNav,()=>{comparePage--;renderComparison()}).disabled=comparePage===0;el('span','Condições '+(comparePage+1)+' / '+pages,compareNav);btn('›',compareNav,()=>{comparePage++;renderComparison()}).disabled=comparePage===pages-1;}
 btn('Voltar aos itens',comparePanel,()=>showFinance(false));
 const pdfPanel=el('div',undefined,body);pdfPanel.hidden=true;pdfPanel.className='orc-pdf';const preview=el('canvas',undefined,pdfPanel),pdfNav=el('div',undefined,pdfPanel);pdfNav.className='orc-nav';let pdfPages=[],pdfPage=0;function drawPDF(){OrbitarOrcadoraPDF.preview(preview,pdfPages[pdfPage],pdfPage,pdfPages.length);preview.setAttribute('aria-label','Prévia do PDF, página '+(pdfPage+1)+' de '+pdfPages.length);preview.textContent=pdfPages[pdfPage].join('\n');pdfNav.replaceChildren();btn('‹',pdfNav,()=>{pdfPage--;drawPDF()}).disabled=pdfPage===0;el('span',`${pdfPage+1} / ${pdfPages.length}`,pdfNav);btn('›',pdfNav,()=>{pdfPage++;drawPDF()}).disabled=pdfPage===pdfPages.length-1;}btn('PDF',tools,()=>{switchPanel(null);pdfPages=OrbitarOrcadoraPDF.pages(active(),OrbitarOrcadora);pdfPage=0;pdfPanel.hidden=false;drawPDF();});btn('Baixar PDF',pdfPanel,()=>{const url=URL.createObjectURL(new Blob([OrbitarOrcadoraPDF.encode(pdfPages)],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=active().name.replace(/[\\/:*?"<>|]/g,'_')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});btn('Voltar aos itens',pdfPanel,()=>showFinance(false));

 function persistDraft(group,value){const n=JSON.parse(JSON.stringify(data)),b=n.budgets.find(b=>b.id===n.current);b.drafts??={};if(value===null)delete b.drafts[group];else b.drafts[group]=value;return store(n);}
 function itemDraft(){return {name:name.value,category:category.value,q:q.value,p:p.value,editing};}
 function restoreItem(){const r=active().drafts?.item;if(!r)return;({editing}=r);name.value=r.name;category.value=r.category;q.value=r.q;p.value=r.p;submit.textContent=editing<0?'Adicionar':'Atualizar';cancel.hidden=editing<0;}
 form.addEventListener('input',()=>persistDraft('item',itemDraft()));
 const captureFinance=()=>persistDraft('finance',{...Object.fromEntries(Object.entries(finFields).map(([k,i])=>[k,i.value])),discountType:mode.value});
 finance.addEventListener('input',captureFinance);finance.addEventListener('change',captureFinance);
 commercialPanel.addEventListener('input',()=>persistDraft('commercial',Object.fromEntries(Object.entries(commercialFields).map(([k,i])=>[k,i.value]))));
 function reset(){editing=-1;name.value='';category.value='';q.value='1';p.value='0';submit.textContent='Adicionar';cancel.hidden=true;}
 function commit(next){const n=JSON.parse(JSON.stringify(data));n.budgets.find(b=>b.id===n.current).items=next;delete n.budgets.find(b=>b.id===n.current).drafts?.item;return store(n)}
 form.onsubmit=e=>{e.preventDefault();try{const x=OrbitarOrcadora.item(name.value,q.value,p.value),next=items.slice();x.category=category.value.trim();if(editing<0){if(next.length>=1000)throw Error('Limite de 1000 itens.');next.push(x)}else next[editing]=x;if(commit(next)){reset();notice.textContent='Item salvo.';draw();name.focus()}}catch(err){notice.textContent=err.message}};
 function draw(){if(d.hidden)return;if(!comparePanel.hidden){renderComparison();return;}const count=Math.max(1,Math.min(8,Math.floor((body.clientHeight-tools.offsetHeight-form.offsetHeight-notice.offsetHeight-nav.offsetHeight-sum.offsetHeight-65)/42)));const pages=Math.max(1,Math.ceil(items.length/count));page=Math.max(0,Math.min(page,pages-1));list.replaceChildren();if(!items.length)el('p','Nenhum item cadastrado.',list);items.slice(page*count,(page+1)*count).forEach((x,j)=>{const i=page*count+j,r=el('div',undefined,list);r.className='orc-row';const label=el('span',x.name+(x.category?' · '+x.category:''),r);label.title=label.textContent;el('span',`${x.quantity/1000} × ${money(x.price)}`,r);el('strong',money(OrbitarOrcadora.line(x)),r);btn('Editar',r,()=>{editing=i;name.value=x.name;category.value=x.category||'';q.value=String(x.quantity/1000);p.value=String(x.price/100);submit.textContent='Atualizar';cancel.hidden=false;persistDraft('item',itemDraft());name.focus()});btn('Excluir',r,()=>{if(confirm('Excluir este item?')&&commit(items.filter((_,k)=>k!==i))){reset();draw()}})});nav.replaceChildren();btn('‹',nav,()=>{page--;draw()}).disabled=page===0;el('span',`${page+1} / ${pages} · ${items.length} itens`,nav);btn('›',nav,()=>{page++;draw()}).disabled=page===pages-1;const f=OrbitarOrcadora.summary(active());sum.replaceChildren();el('strong','Previsto: '+money(f.planned),sum);el('small','Subtotal '+money(f.subtotal)+' · Desconto '+money(f.discount)+' · Acréscimos '+money(f.additions),sum);if(f.balance!==null)el('small',(f.balance<0?'Excedente previsto: ':'Saldo previsto: ')+money(Math.abs(f.balance)),sum);if(f.realized!==null)el('small','Realizado: '+money(f.realized)+' · '+(f.variance<0?'Acima do previsto: ':'Economia prevista: ')+money(Math.abs(f.variance))+(f.actualBalance===null?'':' · Saldo real: '+money(f.actualBalance)),sum);}
 const header=d.querySelector('header'),controls=header.querySelector('.window-controls');
 d.interfacePlace=place;function place(g=normal){const b=mapearGeometry(g,{width:innerWidth,height:innerHeight,top:appHeaderBottom()},d.getBoundingClientRect(),maximized);d.style.transform='none';for(const k of ['left','top','width','height'])d.style[k]=b[k]+'px';draw()}
 function remember(){if(d.hidden||maximized)return;const r=d.getBoundingClientRect();normal={left:r.left,top:r.top,width:r.width,height:r.height};try{localStorage.setItem(geo,JSON.stringify(normal))}catch{}}
 const max=btn('□',controls,()=>{if(!maximized)remember();maximized=!maximized;max.textContent=maximized?'❐':'□';max.setAttribute('aria-pressed',String(maximized));grip.hidden=maximized;place()});max.setAttribute('aria-label','Maximizar ou restaurar Orçadeira');controls.insertBefore(max,controls.lastElementChild);
 const grip=btn('↘',d,()=>{});grip.className='orc-grip';grip.setAttribute('aria-label','Redimensionar Orçadeira');const drag=header.onpointerdown;header.onpointerdown=e=>{if(!maximized)drag(e)};header.addEventListener('pointerup',remember);header.addEventListener('pointercancel',remember);
 grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const r=d.getBoundingClientRect();grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>place({left:r.left,top:r.top,width:r.width+m.clientX-e.clientX,height:r.height+m.clientY-e.clientY});grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;remember()}};
 grip.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width+(e.key==='ArrowRight'?16:e.key==='ArrowLeft'?-16:0),height:r.height+(e.key==='ArrowDown'?16:e.key==='ArrowUp'?-16:0)});remember()};
 d.addEventListener('floating-restore',()=>place());window.addEventListener('resize',()=>{if(!d.hidden)place()});d.addEventListener('orc-reload',()=>{data=validateOrcadora(state.orcadora);items=active().items;refresh()});refresh();place({...{width:820,height:560},...normal});remember();
}

function openCronografadora(){
 recordToolOpening('Cronografadora');
 const d=floatingWindow('cronografadora-window','Cronografadora');if(d.querySelector('.cron-body'))return;
 const api=OrbitarCronografadora,key='orbitar-cronografadora-draft-v1',geo='orbitar-cronografadora-geometry';let scale="auto",anchor=null,timeline=false;let items=[],editing=-1,normal={},maximized=false;
 const body=el('div',undefined,d);body.className='cron-body';const notice=el('div','',body);notice.setAttribute('role','status');
 let data=validateCronografadora(state.cronografadora);const active=()=>data.projects.find(p=>p.id===data.current);items=active().items;
 try{normal=JSON.parse(localStorage.getItem(geo))||{};}catch{}
 const tools=el('div',undefined,body);tools.className='orc-nav';tools.style.flexWrap='wrap';const select=el('select',undefined,tools);select.setAttribute('aria-label','Meus cronogramas');
 function commit(next){const old=state.cronografadora;try{if(!old&&localStorage.getItem(key))throw Error('Migração pendente.');state.cronografadora=validateCronografadora(next);if(!save())throw Error('Falha no armazenamento.');data=state.cronografadora;items=active().items;notice.textContent='Cronograma salvo.';return true;}catch(e){state.cronografadora=old;notice.textContent=e.message;return false;}}
 function refresh(){select.replaceChildren();for(const p of data.projects){const o=el('option',p.name,select);o.value=p.id;}select.value=data.current;list.scrollTop=0;reset();restoreDraft();draw();}
 function change(fn){const next=JSON.parse(JSON.stringify(data));fn(next);if(commit(next))refresh();else select.value=data.current;}
 function named(initial){const n=prompt('Nome do cronograma',initial);return n===null?null:n.trim().slice(0,80)||null;}
 select.onchange=()=>change(n=>n.current=select.value);
 btn('Novo',tools,()=>{const name=named('Novo cronograma');if(name)change(n=>{const id=crypto.randomUUID();n.projects.push({id,name,items:[]});n.current=id;});});
 btn('Renomear',tools,()=>{const name=named(active().name);if(name)change(n=>n.projects.find(p=>p.id===n.current).name=name);});
 btn('Duplicar',tools,()=>{const name=named((active().name+' — cópia').slice(0,80));if(name)change(n=>{const p=JSON.parse(JSON.stringify(active()));p.id=crypto.randomUUID();p.name=name;n.projects.push(p);n.current=p.id;});});
 btn('Excluir',tools,()=>{if(confirm('Excluir este cronograma e suas etapas?'))change(n=>{n.projects=n.projects.filter(p=>p.id!==n.current);if(!n.projects.length)n.projects=validateCronografadora(null).projects;n.current=n.projects[0].id;});});
 const form=el('form',undefined,body);form.hidden=true;const editToggle=btn('Nova etapa',tools,()=>{form.hidden=!form.hidden;depTools.hidden=true;draw();if(!form.hidden)name.focus()});form.className='cron-form';function field(label,type){const l=el('label',label,form),i=el('input',undefined,l);i.type=type;i.required=true;regionalNativeInput(i);return i;}
 const name=field('Etapa','text'),start=field('Início','date'),end=field('Término','date'),progress=field('Progresso (%)','number');name.maxLength=120;progress.min=0;progress.max=100;progress.value=0;const submit=el('button','Adicionar',form);submit.type='submit';const cancel=btn('Cancelar',form,reset);cancel.hidden=true;
 const extra=el('div',undefined,form);extra.className='cron-extra';function opt(label,values){const l=el('label',label,extra),i=el('select',undefined,l);for(const [v,t] of values){const o=el('option',t,i);o.value=v;}return i;}const owner=el('input',undefined,el('label','Responsável',extra));owner.maxLength=100;const priority=opt('Prioridade',[['normal','Normal'],['alta','Alta'],['baixa','Baixa']]),parent=opt('Subetapa de',[['','Nenhuma']]);const color=el('input',undefined,el('label','Cor',extra));color.type='color';color.value='#4094ad';const milestone=el('input',undefined,el('label','Marco',extra));milestone.type='checkbox';function parents(){parent.replaceChildren();const o=el('option','Nenhuma',parent);o.value='';for(const x of items){if(x.id===items[editing]?.id)continue;const o=el('option',x.name,parent);o.value=x.id;}}milestone.onchange=()=>{if(milestone.checked)end.value=start.value;};start.addEventListener('change',()=>{if(milestone.checked)end.value=start.value;});
 const depTools=el('div',undefined,body);depTools.className='orc-nav';depTools.hidden=true;btn('Dependências',tools,()=>{depTools.hidden=!depTools.hidden;form.hidden=true;draw()});const target=el('select',undefined,depTools),pred=el('select',undefined,depTools),kind=el('select',undefined,depTools);target.setAttribute('aria-label','Etapa dependente');pred.setAttribute('aria-label','Predecessora');kind.setAttribute('aria-label','Tipo de dependência');for(const [v,t] of [['FS','Término–Início'],['SS','Início–Início'],['FF','Término–Término'],['SF','Início–Término']]){const o=el('option',t,kind);o.value=v;}function link(remove){try{if(!target.value||!pred.value)throw Error('Selecione duas etapas.');const next=items.map(x=>x.id===target.value?{...x,deps:[...x.deps.filter(d=>d.id!==pred.value),...(remove?[]:[{id:pred.value,type:kind.value}])]}:x);if(store(next))draw();}catch(e){notice.textContent=e.message;}}btn('Vincular',depTools,()=>link(false));btn('Desvincular',depTools,()=>link(true));btn('Reprogramar',depTools,()=>{try{const next=api.reschedule(items),n=next.filter((x,i)=>x.start!==items[i].start).length;if(!n){notice.textContent='Nenhum conflito de datas.';return;}if(confirm('Adiar '+n+' etapa(s) para resolver conflitos?')&&store(next)){reset();draw();}}catch(e){notice.textContent=e.message;}});
 const timeTools=el('div',undefined,body);timeTools.className='orc-nav cron-time';const scales=el('select',undefined,timeTools);scales.setAttribute('aria-label','Escala temporal');for(const [v,n] of [['auto','Projeto inteiro'],['day','Dias'],['week','Semanas'],['month','Meses'],['year','Anos']]){const o=el('option',n,scales);o.value=v;}scales.onchange=()=>{scale=scales.value;anchor=null;draw()};function shift(dir){const v=api.viewport(items,scale,anchor);anchor=v.start+dir*Math.max(1,Math.floor(v.span/2));draw()}btn('‹ Período',timeTools,()=>shift(-1));btn('Hoje',timeTools,()=>{const now=new Date(),today=api.day(now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'));anchor=today-Math.floor(api.viewport(items,scale,anchor).span/2);draw()});btn('Período ›',timeTools,()=>shift(1));const mode=btn('Linha do tempo',timeTools,()=>{timeline=!timeline;mode.textContent=timeline?'Gantt':'Linha do tempo';list.scrollTop=0;draw()});
 const metrics=el('div','',body);metrics.className='cron-metrics';metrics.setAttribute('role','status');const transfer=el('div',undefined,body);transfer.className='orc-nav cron-transfer';const chosen=el('select',undefined,transfer);chosen.setAttribute('aria-label','Etapa para encaminhar');function send(page){const x=items.find(t=>t.id===chosen.value);if(!x||$('dialog').open)return;if(page==='Agendar'&&!x.milestone){notice.textContent='Selecione um marco para Agendar.';return;}if(page==='Fazer')editor('Fazer',{name:x.name,date:x.end,priority:x.priority==='alta'?'urgent':'normal'});else extendedEditor('Agendar',{name:x.name,when:new Date(x.start+'T09:00:00').getTime()});}btn('Fazer',transfer,()=>send('Fazer'));btn('Agendar',transfer,()=>send('Agendar'));const axis=el('div','',body),list=el('div',undefined,body);list.className='cron-list';list.tabIndex=0;list.setAttribute('role','region');list.setAttribute('aria-label','Etapas do cronograma');const content=el('div',undefined,list);content.className='cron-content';const nav=el('div',undefined,body);nav.className='orc-nav';
 function reset(){form.hidden=true;editing=-1;form.reset();progress.value=0;color.value='#4094ad';parents();submit.textContent='Adicionar';cancel.hidden=true;}
 function store(next){const copy=JSON.parse(JSON.stringify(data));copy.projects.find(p=>p.id===copy.current).items=next;return commit(copy);}

 form.onsubmit=e=>{e.preventDefault();try{const x=api.stage({name:name.value,start:start.value,end:end.value,progress:progress.value,owner:owner.value,priority:priority.value,color:color.value,milestone:milestone.checked,parent:parent.value||null}),next=items.slice();x.deps=editing<0?[]:items[editing].deps;x.id=editing<0?crypto.randomUUID():items[editing].id;if(editing<0)next.push(x);else next[editing]=x;if(store(next)){reset();draw();persistDraft();}}catch(e){notice.textContent=e.message;}};
 function draw(){const m=api.summary(items,day());metrics.textContent=`Progresso: ${m.progress}% · ${m.completed} concluídas · ${m.active} em andamento · ${m.pending} não iniciadas · ${m.late} atrasadas (etapas finais)`;const oldChoice=chosen.value;chosen.replaceChildren();for(const x of items){const o=el('option',x.name,chosen);o.value=x.id;}if(items.some(x=>x.id===oldChoice))chosen.value=oldChoice;for(const [sel,title] of [[target,'Dependente'],[pred,'Predecessora']]){const old=sel.value;sel.replaceChildren();const blank=el('option',title,sel);blank.value='';for(const x of items){const o=el('option',x.name,sel);o.value=x.id;}sel.value=old;}const conflicts=api.conflicts(items);const layout=api.viewport(items,scale,anchor);axis.textContent=regionalCronPeriod(layout,items.length,conflicts.length);const scroll=list.scrollTop;content.replaceChildren();const visible=timeline?items.map((x,i)=>({x,i})).sort((a,b)=>a.x.start.localeCompare(b.x.start)):items.map((x,i)=>({x,i}));visible.forEach(({x,i})=>{const r=el('div',undefined,content);r.className='cron-row';const label=el('div',(x.parent?'↳ '.repeat(Math.min(3,api.depth(x,items))):'')+(x.milestone?'◆ ':'')+x.name,r);label.title=x.name+' · '+x.owner+' · '+x.priority;label.style.paddingLeft=Math.min(3,api.depth(x,items))*6+'px';el('small',regionalDate(x.start)+' — '+regionalDate(x.end)+' · '+api.duration(x)+' d · '+x.progress+'% · '+x.priority+(x.owner?' · '+x.owner:''),label);const track=el('div',undefined,r);track.className='cron-track';const bar=el('div',undefined,track);bar.className='cron-bar';const pos=layout.rows[i];bar.style.left=Math.max(0,pos.offset)+'%';bar.style.width=Math.max(0,Math.min(100,pos.offset+pos.width)-Math.max(0,pos.offset))+'%';bar.hidden=pos.offset>=100||pos.offset+pos.width<=0;track.style.backgroundImage='repeating-linear-gradient(to right, transparent 0, transparent calc(25% - 1px), #8885 calc(25% - 1px), #8885 25%)';if(timeline){bar.hidden=true;el('span',regionalDate(x.start)+' · '+(x.milestone?'Marco':'Etapa'),track);}const fill=el('div',undefined,bar);fill.style.width=x.progress+'%';bar.style.background=x.color+'55';fill.style.background=x.color;if(x.milestone){bar.style.minWidth='9px';bar.style.width='9px';bar.style.transform='rotate(45deg)';bar.style.background=x.color;}if(x.deps.length){const text=x.deps.map(d=>items.find(y=>y.id===d.id).name+' '+d.type).join(', ');label.title+=' · Predecessoras: '+text;el('small','← '+text+(conflicts.some(c=>c.id===x.id)?' ⚠':''),label);}track.dataset.stage=x.id;track.setAttribute('aria-label',label.textContent);btn('Editar',r,()=>{form.hidden=false;depTools.hidden=true;editing=i;name.value=x.name;start.value=x.start;end.value=x.end;progress.value=x.progress;owner.value=x.owner;priority.value=x.priority;color.value=x.color;milestone.checked=x.milestone;parents();parent.value=x.parent||'';submit.textContent='Atualizar';cancel.hidden=false;name.focus();draw()});btn('Excluir',r,()=>{if(confirm('Excluir esta etapa?')&&store(items.filter((_,k)=>k!==i).map(y=>({...y,parent:y.parent===x.id?x.parent:y.parent,deps:y.deps.filter(d=>d.id!==x.id)})))){reset();draw()}});});if(!timeline){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.classList.add('cron-links');svg.setAttribute('aria-hidden','true');content.append(svg);const bounds=content.getBoundingClientRect(),tracks=new Map([...list.querySelectorAll('.cron-track')].map(e=>[e.dataset.stage,e]));for(const x of items){const dest=tracks.get(x.id);if(!dest)continue;for(const dep of x.deps){const src=tracks.get(dep.id);if(!src)continue;const a=src.getBoundingClientRect(),b=dest.getBoundingClientRect(),p=layout.rows[items.findIndex(y=>y.id===dep.id)],q=layout.rows[items.indexOf(x)],clamp=v=>Math.max(0,Math.min(100,v));const x1=a.left-bounds.left+a.width*clamp(p.offset+(['FS','FF'].includes(dep.type)?p.width:0))/100,x2=b.left-bounds.left+b.width*clamp(q.offset+(['FF','SF'].includes(dep.type)?q.width:0))/100,y1=a.top-bounds.top+a.height/2,y2=b.top-bounds.top+b.height/2;const path=document.createElementNS(ns,'path');path.setAttribute('d',`M${x1} ${y1} H${(x1+x2)/2} V${y2} H${x2} l-4 -3 m4 3 l-4 3`);path.setAttribute('stroke',conflicts.some(c=>c.id===x.id&&c.predecessor===dep.id)?'#c55860':'currentColor');path.setAttribute('fill','none');svg.append(path);}}}nav.textContent=`${items.length} etapas`;list.scrollTop=scroll;}
 const pdfPanel=el('div',undefined,body);pdfPanel.className='cron-pdf';pdfPanel.hidden=true;const pdfNav=el('div',undefined,pdfPanel);pdfNav.className='orc-nav';const format=el('select',undefined,pdfNav);format.setAttribute('aria-label','Formato PDF');for(const f of ['A4','A3']){const o=el('option',f,format);o.value=f;}let pdfPages=[],pdfIndex=0;const canvas=el('canvas',undefined,pdfPanel);canvas.setAttribute('role','img');const pdfLabel=el('span','',pdfNav);function renderPDF(){pdfIndex=Math.max(0,Math.min(pdfIndex,pdfPages.length-1));OrbitarCronPDF.preview(canvas,pdfPages[pdfIndex]);pdfLabel.textContent=(pdfIndex+1)+' / '+pdfPages.length;canvas.setAttribute('aria-label','Prévia PDF página '+pdfLabel.textContent);}function preparePDF(){pdfPages=OrbitarCronPDF.pages(active(),api,format.value,regionalDate);pdfIndex=0;renderPDF();}format.onchange=()=>{preparePDF();const next=JSON.parse(JSON.stringify(data));const p=next.projects.find(p=>p.id===next.current);p.draft={...api.draft(p.draft),format:format.value};commit(next)};btn('‹',pdfNav,()=>{pdfIndex--;renderPDF()});btn('›',pdfNav,()=>{pdfIndex++;renderPDF()});btn('Baixar PDF',pdfNav,()=>{const url=URL.createObjectURL(new Blob([OrbitarCronPDF.encode(pdfPages)],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download='Cronograma-'+active().name.replace(/[^a-zA-Z0-9À-ÿ _-]/g,'_')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});const mainParts=[tools,form,depTools,timeTools,metrics,transfer,axis,list,nav];function closePDF(){pdfPanel.hidden=true;mainParts.forEach(x=>x.hidden=false);restoreDraft();}btn('Voltar',pdfNav,closePDF);btn('PDF',tools,()=>{persistDraft();preparePDF();mainParts.forEach(x=>x.hidden=true);pdfPanel.hidden=false;});d.addEventListener('cron-reload',()=>{if(!pdfPanel.hidden)closePDF()});d.refreshRegional=()=>{draw();if(!pdfPanel.hidden){const page=pdfIndex;preparePDF();pdfIndex=page;renderPDF();}};
 const header=d.querySelector('header'),controls=header.querySelector('.window-controls');
 d.interfacePlace=place;function place(g=normal){const b=mapearGeometry(g,{width:innerWidth,height:innerHeight-64,top:appHeaderBottom()},d.getBoundingClientRect(),maximized);d.style.transform='none';for(const k of ['left','top','width','height'])d.style[k]=b[k]+'px';draw()}
 function remember(){if(d.hidden||maximized)return;const r=d.getBoundingClientRect();normal={left:r.left,top:r.top,width:r.width,height:r.height};try{localStorage.setItem(geo,JSON.stringify(normal))}catch{}}
 const max=btn('□',controls,()=>{if(!maximized)remember();maximized=!maximized;max.textContent=maximized?'❐':'□';max.setAttribute('aria-pressed',String(maximized));grip.hidden=maximized;place()});max.setAttribute('aria-label','Maximizar ou restaurar Cronografadora');controls.insertBefore(max,controls.lastElementChild);
 const grip=btn('↘',d,()=>{});grip.className='orc-grip';grip.setAttribute('aria-label','Redimensionar Cronografadora');const drag=header.onpointerdown;header.onpointerdown=e=>{if(!maximized)drag(e)};header.addEventListener('pointerup',()=>{const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width,height:r.height});remember()});header.addEventListener('pointercancel',remember);
 grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const r=d.getBoundingClientRect();grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>place({left:r.left,top:r.top,width:r.width+m.clientX-e.clientX,height:r.height+m.clientY-e.clientY});grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;remember()}};
 grip.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width+(e.key==='ArrowRight'?16:e.key==='ArrowLeft'?-16:0),height:r.height+(e.key==='ArrowDown'?16:e.key==='ArrowUp'?-16:0)});remember()};


 function persistDraft(){const next=JSON.parse(JSON.stringify(data));const p=next.projects.find(p=>p.id===next.current);p.draft={name:name.value,start:start.value,end:end.value,progress:progress.value,owner:owner.value,priority:priority.value,parent:parent.value,color:color.value,milestone:milestone.checked,editing:items[editing]?.id||'',formOpen:!form.hidden,dependenciesOpen:!depTools.hidden,scale,anchor,timeline,target:target.value,pred:pred.value,kind:kind.value,chosen:chosen.value,format:format.value};commit(next);}
 function restoreDraft(){const r=active().draft||api.draft();scale=r.scale;anchor=r.anchor;timeline=r.timeline;scales.value=scale;mode.textContent=timeline?'Gantt':'Linha do tempo';format.value=r.format;editing=items.findIndex(x=>x.id===r.editing);parents();for(const [control,key] of [[name,'name'],[start,'start'],[end,'end'],[progress,'progress'],[owner,'owner'],[priority,'priority'],[parent,'parent'],[color,'color']])control.value=r[key];milestone.checked=r.milestone;form.hidden=!r.formOpen;depTools.hidden=!r.dependenciesOpen;submit.textContent=editing<0?'Adicionar':'Atualizar';cancel.hidden=editing<0;draw();target.value=r.target;pred.value=r.pred;kind.value=r.kind;if(r.chosen)chosen.value=r.chosen;}
 body.addEventListener('input',()=>{if(pdfPanel.hidden)persistDraft()});body.addEventListener('change',()=>{if(pdfPanel.hidden)persistDraft()});body.addEventListener('click',e=>{if(e.target.closest('button')&&pdfPanel.hidden)persistDraft();});
 d.addEventListener('floating-restore',()=>place());window.addEventListener('resize',()=>{if(!d.hidden)place()});d.addEventListener('cron-reload',()=>{data=validateCronografadora(state.cronografadora);items=active().items;refresh()});refresh();place({width:900,height:580,...normal});remember();
}

function openMemorizadora(){
 recordToolOpening('Memorizadora');
 const d=floatingWindow('memorizadora-window','Memorizadora');if(d.querySelector('.memo-body'))return;
 const api=OrbitarMemorizadora,geo='orbitar-memo-geometry';let data,index=0,flipped=false,editing=null,normal={},maximized=false;
 const body=el('div',undefined,d);body.className='memo-body';const status=el('div','',body);status.setAttribute('role','status');
 try{data=api.validate(state.memorizadora)}catch(e){status.textContent=e.message;return;}
 try{normal=JSON.parse(localStorage.getItem(geo))||{}}catch{}
 const active=()=>data.decks.find(x=>x.id===data.current);
 const deckTools=el('div',undefined,body);deckTools.className='orc-nav memo-decks';const picker=el('select',undefined,deckTools);picker.setAttribute('aria-label','Baralho ativo');
 function refresh(){picker.replaceChildren();for(const x of data.decks){const o=el('option',x.name+' ('+x.cards.length+')',picker);o.value=x.id;}picker.value=data.current;}
 function change(fn){persistUI();const draft=JSON.parse(JSON.stringify(data));fn(draft);if(commit(draft)){index=0;flipped=false;restoreUI();}else refresh();}
 picker.onchange=()=>change(x=>{x.current=picker.value});
 function create(copy){const name=prompt('Nome do baralho',copy?active().name+' — cópia':'');if(!name?.trim())return;change(x=>{const id=crypto.randomUUID();x.decks.push({id,name:name.trim(),cards:copy?active().cards.map(c=>({front:c.front,back:c.back,id:crypto.randomUUID()})):[]});x.current=id;});}
 btn('Novo baralho',deckTools,()=>create(false));btn('Renomear',deckTools,()=>{const name=prompt('Nome do baralho',active().name);if(name?.trim())change(x=>{x.decks.find(d=>d.id===x.current).name=name.trim()});});btn('Duplicar',deckTools,()=>create(true));btn('Excluir baralho',deckTools,()=>{if(confirm('Excluir o baralho e todos os seus cartões?'))change(x=>{x.decks=x.decks.filter(d=>d.id!==x.current);if(!x.decks.length)x.decks=[{id:'initial',name:'Meu baralho',cards:[]}];x.current=x.decks[0].id;});});
 function storeCards(cards){const draft=JSON.parse(JSON.stringify(data));draft.decks.find(d=>d.id===draft.current).cards=cards;return commit(draft);}
 const tools=el('div',undefined,body);tools.className='orc-nav';const form=el('form',undefined,body);form.className='memo-form';form.hidden=true;
 function field(label){const l=el('label',label,form),a=el('textarea',undefined,l);a.required=true;a.maxLength=500;a.rows=3;return a;}
 const front=field('Frente / pergunta'),back=field('Verso / resposta');const submit=el('button','Salvar cartão',form);submit.type='submit';btn('Cancelar',form,()=>{front.value=back.value='';editing=null;form.hidden=true;tools.hidden=integration.hidden=false;view.hidden=filters.hidden=false;draw()});
 const filters=el('div',undefined,body);filters.className='orc-nav memo-filters';const query=el('input',undefined,filters);query.type='search';query.placeholder='Pesquisar cartões';query.setAttribute('aria-label','Pesquisar cartões');const filter=el('select',undefined,filters);filter.setAttribute('aria-label','Filtrar cartões');for(const [v,n] of [['all','Todos'],['new','Novos'],['due','Pendentes hoje'],['future','Revisão futura']]){const o=el('option',n,filter);o.value=v;}const visible=()=>api.search(active().cards,query.value,filter.value);function resetFilters(){query.value='';filter.value='all';}query.oninput=filter.onchange=()=>{index=0;flipped=false;draw()};
 const view=el('div',undefined,body);view.className='memo-view';const count=el('div','',view);const face=el('div','',view);face.className='memo-face';face.tabIndex=0;const nav=el('div',undefined,view);nav.className='orc-nav';
 const prev=btn('Anterior',nav,()=>{index--;flipped=false;draw()}),flip=btn('Mostrar resposta',nav,()=>{flipped=!flipped;draw()}),next=btn('Próximo',nav,()=>{index++;flipped=false;draw()});
 const study=el('div',undefined,body);study.className='memo-view';study.hidden=true;
 const setup=el('div',undefined,study);setup.className='orc-nav';const qtyLabel=el('label','Cartões por sessão ',setup),qty=el('input',undefined,qtyLabel);qty.type='number';qty.min=1;qty.max=1000;qty.value=20;qty.style.width='75px';const order=el('select',undefined,setup);order.setAttribute('aria-label','Ordem dos cartões');for(const [v,t] of [['seq','Sequencial'],['random','Aleatória']]){const o=el('option',t,order);o.value=v;}
 const mode=el('select',undefined,setup);mode.setAttribute('aria-label','Modo de estudo');for(const [v,t] of [['due','Revisões de hoje'],['all','Todos os cartões']]){const o=el('option',t,mode);o.value=v;}
 try{const prefs=api.studyPrefs(JSON.parse(localStorage.getItem('orbitar-memo-study')));qty.value=prefs.quantity;order.value=prefs.order;mode.value=prefs.mode;}catch{}
 function rememberStudy(){try{localStorage.setItem('orbitar-memo-study',JSON.stringify(api.studyPrefs({quantity:Number(qty.value),order:order.value,mode:mode.value})));}catch(e){status.textContent=e.message;}}
 qty.onchange=order.onchange=mode.onchange=rememberStudy;
 const studyCount=el('div','',study);studyCount.setAttribute('role','status');const studyFace=el('div','',study);studyFace.className='memo-face';studyFace.tabIndex=0;const studyNav=el('div',undefined,study);studyNav.className='orc-nav';let queue=[],ratings=[],revealed=false,running=false,studyStarted=0,studyFinished=0;
 const begin=btn('Iniciar',setup,()=>{try{queue=api.session(mode.value==='due'?api.due(active().cards):active().cards,Number(qty.value),order.value==='random');if(!queue.length)throw Error('Nenhum cartão disponível neste modo.');rememberStudy();ratings=[];revealed=false;running=true;studyStarted=Date.now();studyFinished=0;renderStudy();reveal.focus()}catch(e){studyCount.textContent=e.message}});
 const reveal=btn('Mostrar resposta',studyNav,()=>{revealed=true;renderStudy();gradeButtons[0].focus()});const gradeButtons=[['again','Não lembrei'],['hard','Difícil'],['good','Bom'],['easy','Fácil']].map(([key,label])=>btn(label,studyNav,()=>{if(!running||!revealed)return;try{const id=queue[ratings.length].id;const updated=active().cards.map(c=>c.id===id?api.rate(c,key):c);if(!storeCards(updated))return;}catch(e){status.textContent=e.message;return;}ratings.push(key);revealed=false;if(ratings.length===queue.length){running=false;studyFinished=Date.now();actionFeedback('Sessão de estudo concluída · '+active().name)}renderStudy();if(running)reveal.focus();else exitStudy.focus()}));
 const exitStudy=btn('Voltar',studyNav,()=>{if(running&&!confirm('Encerrar sessão sem concluir? As avaliações já salvas serão mantidas.'))return;closeStudy()});
 const logStudy=btn('Lançar estudo',studyNav,()=>{if(!studyFinished||$('dialog').open)return;const r=api.result(ratings);extendedEditor('Lançar',{name:'Estudar — '+active().name,when:studyFinished,studyStart:studyStarted,link:api.linkedHabit(active(),state.records)?.id||'',note:`Cartões: ${r.total}; Não lembrei: ${r.again}; Difícil: ${r.hard}; Bom: ${r.good}; Fácil: ${r.easy}`});});
 function renderStudy(){logStudy.hidden=running||!queue.length||!studyFinished;setup.hidden=running;reveal.hidden=!running||revealed;for(const b of gradeButtons)b.hidden=!running||!revealed;if(running){const c=queue[ratings.length];studyCount.textContent=`Cartão ${ratings.length+1} de ${queue.length} · ${revealed?'Resposta':'Pergunta'}`;studyFace.textContent=revealed?c.front+'\n\n'+c.back:c.front;}else if(queue.length){const r=api.result(ratings);studyCount.textContent='Sessão concluída';studyFace.textContent=`${r.total} cartões avaliados\nNão lembrei: ${r.again} · Difícil: ${r.hard}\nBom: ${r.good} · Fácil: ${r.easy}`;}else{studyCount.textContent='Configurar sessão';studyFace.textContent='Escolha a quantidade e a ordem dos cartões.';}}
 function closeStudy(){running=false;queue=[];ratings=[];studyStarted=studyFinished=0;study.hidden=true;deckTools.hidden=tools.hidden=filters.hidden=integration.hidden=false;form.hidden=true;tools.hidden=integration.hidden=false;view.hidden=filters.hidden=false;draw();studyButton.focus()}
 const studyButton=btn('Estudar',tools,()=>{if(!form.hidden&&!confirm('Descartar edição não salva?'))return;form.hidden=view.hidden=deckTools.hidden=tools.hidden=filters.hidden=integration.hidden=true;study.hidden=false;queue=[];ratings=[];running=false;renderStudy();qty.focus()});
 const integration=el('div',undefined,body);integration.className='orc-nav';
 function transferStudy(kind){if($('dialog').open)return;if(!form.hidden&&!confirm('Descartar edição não salva?'))return;const plan=api.plan(active(),day());if(kind==='Fazer')editor('Fazer',{name:plan.name,date:plan.date});else if(kind==='Agendar')extendedEditor('Agendar',{name:plan.name,when:new Date(plan.date+'T09:00:00').getTime()});else{if(state.focus){status.textContent='Já existe um ciclo de foco ativo.';return;}focusStudyPreset=plan.name;focusStudyHabitPreset=api.linkedHabit(active(),state.records)?.id||'';setFloatingState(d,'collapsed');render('Focar');}}
 for(const kind of ['Fazer','Agendar','Focar'])btn(kind,integration,()=>transferStudy(kind));
 const habitBtn=btn('Habituar',integration,()=>openMemoHabitSelector());habitBtn.setAttribute('aria-haspopup','dialog');
 function refreshHabitLink(force=false){
  const h=api.linkedHabit(active(),state.records);
  const desc=h?'Hábito vinculado: '+h.name:active().habitId?'Hábito vinculado indisponível. Escolha outro ou desvincule.':'Vincular um hábito existente ao baralho';
  const changed=habitBtn.title!==desc;habitBtn.title=desc;habitBtn.setAttribute('aria-label','Habituar — '+desc);habitBtn.classList.toggle('memo-habit-linked',!!h);
  if(force||changed){status.textContent=h?'Hábito vinculado: '+h.name:active().habitId?'Hábito vinculado indisponível.':'Cartões salvos.';status.title=status.textContent;}
 }
 function openMemoHabitSelector(){
  const deckId=data.current,deck=active(),linked=api.linkedHabit(deck,state.records);
  const modal=el('dialog',undefined,document.body);modal.className='memo-habit-picker';modal.setAttribute('aria-label','Vincular hábito');
  el('h2','Vincular hábito',modal);
  const context=el('p','Baralho: '+deck.name,modal);context.title=deck.name;context.className='memo-habit-context';
  const q=field(modal,'Pesquisar','search','');q.placeholder='Nome do hábito';
  const list=el('div',undefined,modal);list.className='memo-habit-list';
  const nav=el('div',undefined,modal);nav.className='memo-habit-nav';let selected=linked?.id||'',page=0;
  const prev=btn('Anterior',nav,()=>{page--;drawList()});const info=el('span','',nav);info.setAttribute('aria-live','polite');const next=btn('Próximo',nav,()=>{page++;drawList()});
  const feedback=el('p','',modal);feedback.className='memo-habit-feedback';feedback.setAttribute('role','status');
  const actions=el('div',undefined,modal);actions.className='memo-habit-actions';
  const confirmBtn=btn('Confirmar',actions,()=>apply(selected));btn('Cancelar',actions,()=>modal.close());const unlink=btn('Desvincular',actions,()=>apply(''));unlink.disabled=!deck.habitId;
  function drawList(){
   const rows=api.habitChoices(state.records,q.value),size=innerHeight<400?2:innerHeight<550?3:5,total=Math.max(1,Math.ceil(rows.length/size));page=Math.max(0,Math.min(page,total-1));
   list.replaceChildren();
   for(const h of rows.slice(page*size,(page+1)*size)){
    const label=el('label',undefined,list),radio=el('input',undefined,label);radio.type='radio';radio.name='memo-habit';radio.value=h.id;radio.checked=h.id===selected;
    const name=el('span',h.name,label);name.title=h.name;radio.onchange=()=>{selected=h.id;updateSelection()};
   }
   if(!rows.length)el('p',state.records.some(r=>r.page==='Habituar')?'Nenhum hábito encontrado.':'Nenhum hábito cadastrado. Crie um em Habituar.',list);
   info.textContent=(page+1)+'/'+total;prev.disabled=page===0;next.disabled=page+1>=total;updateSelection();
  }
  function updateSelection(){const h=state.records.find(r=>r.page==='Habituar'&&r.id===selected);confirmBtn.disabled=!h;feedback.textContent=h?'Selecionado: '+h.name:deck.habitId&&!linked?'Vínculo anterior indisponível.':'Escolha um hábito existente.';feedback.title=feedback.textContent;}
  function apply(id){try{const draft=api.linkHabit(data,deckId,id,state.records);if(!commit(draft)){feedback.textContent='Não foi possível salvar o vínculo. Tente novamente.';return}refreshHabitLink();modal.close()}catch(e){feedback.textContent=e.message;}}
  q.oninput=()=>{page=0;drawList()};const resize=()=>{if(modal.open)drawList()};window.addEventListener('resize',resize);
  modal.addEventListener('close',()=>{window.removeEventListener('resize',resize);modal.remove();habitBtn.focus()},{once:true});
  drawList();modal.showModal();q.focus();
 }

 btn('Indicadores',tools,()=>{const r=api.stats(active().cards);alert(`${active().name}\nCartões: ${r.total} · Novos: ${r.new} · Pendentes: ${r.pending}\nRevisões acumuladas: ${r.reviews}\nAvaliações registradas: ${r.grades.total}\nNão lembrei: ${r.grades.again} · Difícil: ${r.grades.hard} · Bom: ${r.grades.good} · Fácil: ${r.grades.easy}\nPróximos 7 dias: ${r.forecast.join(' / ')}`)});
 function edit(c){editing=c?.id||null;front.value=c?.front||'';back.value=c?.back||'';view.hidden=filters.hidden=tools.hidden=integration.hidden=true;form.hidden=false;front.focus()}
 btn('Novo cartão',tools,()=>edit(null));const editBtn=btn('Editar',tools,()=>edit(visible()[index]));const del=btn('Excluir',tools,()=>{const c=visible()[index];if(c&&confirm('Excluir este cartão?')){if(storeCards(active().cards.filter(x=>x.id!==c.id))){flipped=false;draw()}}});
 const moveTarget=el('select',undefined,filters);moveTarget.setAttribute('aria-label','Baralho de destino');const moveBtn=btn('Mover cartão',filters,()=>{const c=visible()[index];if(!c||!moveTarget.value)return;if(!confirm('Mover cartão preservando suas revisões?'))return;try{if(commit(api.move(data,data.current,moveTarget.value,c.id))){flipped=false;draw()}}catch(e){status.textContent=e.message}});
 function commit(value){const old=state.memorizadora;try{state.memorizadora=api.validate(value);if(!save())throw Error('Falha ao salvar.');data=state.memorizadora;refreshHabitLink(true);return true}catch(e){if(old===undefined)delete state.memorizadora;else state.memorizadora=old;status.textContent=e.message;return false}}
 form.onsubmit=e=>{e.preventDefault();try{const old=active().cards.find(x=>x.id===editing);const c=api.card({id:editing||crypto.randomUUID(),front:front.value,back:back.value,...(old?.review&&old.front===front.value.trim()&&old.back===back.value.trim()?{review:old.review}:{})});const cards=editing?active().cards.map(x=>x.id===editing?c:x):[...active().cards,c];if(storeCards(cards)){resetFilters();index=cards.findIndex(x=>x.id===c.id);flipped=false;form.hidden=true;tools.hidden=integration.hidden=false;view.hidden=filters.hidden=false;front.value=back.value='';editing=null;draw();persistUI();actionFeedback('Cartão salvo · '+active().name)}}catch(e){status.textContent=e.message}};
 face.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!flip.disabled)flip.click()}};face.onclick=()=>{if(!flip.disabled)flip.click()};
 d.refreshHabitLink=refreshHabitLink;d.refreshRegional=()=>{if(!running)draw()};function draw(){refresh();refreshHabitLink();const list=visible(),target=moveTarget.value;moveTarget.replaceChildren();for(const d of data.decks.filter(d=>d.id!==data.current)){const o=el('option',d.name,moveTarget);o.value=d.id;}if([...moveTarget.options].some(o=>o.value===target))moveTarget.value=target;index=Math.max(0,Math.min(index,list.length-1));const c=list[index];moveBtn.disabled=!c||!moveTarget.value;moveTarget.disabled=!moveTarget.options.length;if(moveTarget.disabled){const o=el('option','Sem outro baralho',moveTarget);o.value='';}count.textContent=c?`${index+1} / ${list.length} · ${flipped?'Verso':'Frente'}`:'Nenhum cartão encontrado';count.textContent+=' · '+api.due(active().cards).length+' para revisar hoje';if(c?.review)count.textContent+=' · Próxima: '+regionalDate(c.review.due*86400000,validatePreferences(state.preferences),{utc:true});face.textContent=c?(flipped?c.back:c.front):'Nenhum cartão corresponde aos filtros.';prev.disabled=index===0;next.disabled=index>=list.length-1;flip.disabled=editBtn.disabled=del.disabled=!c;flip.textContent=flipped?'Mostrar pergunta':'Mostrar resposta';}
 const header=d.querySelector('header'),controls=header.querySelector('.window-controls');
 d.interfacePlace=place;function place(g=normal){const b=mapearGeometry(g,{width:innerWidth,height:innerHeight-64,top:appHeaderBottom()},d.getBoundingClientRect(),maximized);d.style.transform='none';for(const k of ['left','top','width','height'])d.style[k]=b[k]+'px';}
 function remember(){if(d.hidden||maximized)return;const r=d.getBoundingClientRect();normal={left:r.left,top:r.top,width:r.width,height:r.height};try{localStorage.setItem(geo,JSON.stringify(normal))}catch{}}
 const max=btn('□',controls,()=>{if(!maximized)remember();maximized=!maximized;max.textContent=maximized?'❐':'□';max.setAttribute('aria-pressed',String(maximized));grip.hidden=maximized;place()});max.setAttribute('aria-label','Maximizar ou restaurar Memorizadora');controls.insertBefore(max,controls.lastElementChild);
 const grip=btn('↘',d,()=>{});grip.className='orc-grip';grip.setAttribute('aria-label','Redimensionar Memorizadora');const drag=header.onpointerdown;header.onpointerdown=e=>{if(!maximized)drag(e)};header.addEventListener('pointerup',()=>{remember();place()});
 grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const r=d.getBoundingClientRect();grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>place({left:r.left,top:r.top,width:r.width+m.clientX-e.clientX,height:r.height+m.clientY-e.clientY});grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;remember()}};
 grip.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width+(e.key==='ArrowRight'?16:e.key==='ArrowLeft'?-16:0),height:r.height+(e.key==='ArrowDown'?16:e.key==='ArrowUp'?-16:0)});remember()};
 d.addEventListener('floating-restore',()=>{place();refreshHabitLink()});window.addEventListener('resize',()=>{if(!d.hidden)place()});function persistUI(){const snapshot={front:front.value,back:back.value,editing:editing||'',query:query.value,filter:filter.value,index,flipped,screen:!form.hidden?'form':!study.hidden?'study':'view',quantity:qty.value,order:order.value,mode:mode.value,target:moveTarget.value,queue,ratings,revealed,running,studyStarted,studyFinished};try{const next=api.validate({...data,ui:{...data.ui,[data.current]:snapshot}});const old=state.memorizadora;state.memorizadora=next;if(save())data=next;else state.memorizadora=old;}catch(e){status.textContent=e.message;}}
 function restoreUI(){const x=data.ui?.[data.current];index=x?.index??0;flipped=x?.flipped??false;editing=x?.editing||null;front.value=x?.front??'';back.value=x?.back??'';query.value=x?.query??'';filter.value=x?.filter??'all';if(x){qty.value=x.quantity;order.value=x.order;mode.value=x.mode;}queue=x?.queue??[];ratings=x?.ratings??[];revealed=x?.revealed??false;running=x?.running??false;studyStarted=x?.studyStarted??0;studyFinished=x?.studyFinished??0;form.hidden=x?.screen!=='form';study.hidden=x?.screen!=='study';deckTools.hidden=!study.hidden;tools.hidden=integration.hidden=view.hidden=filters.hidden=!form.hidden||!study.hidden;draw();if(x?.target&&[...moveTarget.options].some(o=>o.value===x.target))moveTarget.value=x.target;renderStudy();}
 d.addEventListener('submit',persistUI);d.addEventListener('input',persistUI);d.addEventListener('change',persistUI);d.addEventListener('click',persistUI);d.addEventListener('keydown',persistUI);d.addEventListener('memo-reload',()=>{data=api.validate(state.memorizadora);restoreUI()});
 d.ressignificarResource=(mode,ref)=>{
  if(!form.hidden||!study.hidden||running)return false;
  const target=ref?.containerId||data.current,deck=data.decks.find(x=>x.id===target);
  if(!deck||mode==='open'&&ref?.itemId&&!deck.cards.some(c=>c.id===ref.itemId))return false;
  const saved=data.ui?.[target];if(target!==data.current&&saved&&saved.screen!=='view')return false;
  if(target!==data.current){change(x=>{x.current=target});if(data.current!==target||!form.hidden||!study.hidden)return false;}
  if(mode==='new'){edit(null);persistUI();return true;}
  resetFilters();index=ref?.itemId?visible().findIndex(x=>x.id===ref.itemId):0;flipped=false;draw();persistUI();return true;
 };restoreUI();place({width:650,height:480,...normal});remember();
}

function openConversora(){
 recordToolOpening('Conversora');
 const d=floatingWindow('conversora-window','Conversora');if(d.querySelector('.converter-body'))return;
 const api=OrbitarConversora,geo='orbitar-conversora-geometry';let normal={},maximized=false;try{normal=JSON.parse(localStorage.getItem(geo))||{}}catch{}
 const body=el('div',undefined,d);body.className='converter-body';
 function field(label,tag){const l=el('label',label,body),x=el(tag,undefined,l);return x;}
 const category=field('Categoria','select'),value=field('Valor','input'),from=field('De','select'),to=field('Para','select');value.inputMode='decimal';value.maxLength=80;
 const precision=field('Algarismos significativos','select'),notation=field('Notação','select');for(let i=1;i<=15;i++){const o=el('option',String(i),precision);o.value=String(i);}for(const [k,n] of [['auto','Automática'],['decimal','Decimal'],['scientific','Científica']]){const o=el('option',n,notation);o.value=k;}
 const nav=el('div',undefined,body);nav.className='orc-nav';const result=el('output','',body);result.setAttribute('aria-live','polite');
 function options(select,values){select.replaceChildren();for(const k of values){const o=el('option',k,select);o.value=k;}}
 options(category,Object.keys(api.units));function unitOptions(){const u=Object.keys(api.units[category.value]);options(from,u);options(to,u);to.selectedIndex=1;}
 function read(){return {...state.conversora,category:category.value,from:from.value,to:to.value,value:value.value,precision:Number(precision.value),notation:notation.value};}
 function draw(){try{result.textContent=value.value.trim()?api.format(api.convert(read()),Number(precision.value),notation.value)+' '+to.value:'Informe um valor.';}catch(e){result.textContent=e.message;}}
 function commit(){const old=state.conversora;state.conversora=api.validate(read());if(!save()){state.conversora=old;result.textContent='Não foi possível salvar a conversão.';return false;}draw();return true;}
 function restore(){let v;try{v=api.validate(state.conversora)}catch{v=api.validate(null)}category.value=v.category;unitOptions();from.value=v.from;to.value=v.to;value.value=v.value;precision.value=String(v.precision??validateToolSettings(state.toolSettings).converterPrecision);notation.value=v.notation??validateToolSettings(state.toolSettings).converterNotation;draw();}
 category.onchange=()=>{unitOptions();commit()};from.onchange=to.onchange=precision.onchange=notation.onchange=value.oninput=commit;
 btn('Inverter unidades',nav,()=>{const a=from.value;from.value=to.value;to.value=a;commit()});btn('Limpar',nav,()=>{value.value='';commit()});
 const collection=el('div',undefined,body);collection.className='orc-nav';collection.hidden=true;let kind='history',page=0;
 function persist(next){const old=state.conversora;state.conversora=api.validate(next);if(!save()){state.conversora=old;result.textContent='Não foi possível salvar.';return false;}return true;}
 function showCollection(k,restoring=false){if(!restoring&&k!=='actions'&&!persist({...read(),panel:k,page:0}))return;kind=k;page=restoring?(state.conversora?.page??0):0;collection.hidden=false;for(const x of body.children)if(x!==collection)x.hidden=true;drawCollection();}
 function closeCollection(restoring=false){if(!restoring&&!persist({...read(),panel:'main',page:0}))return;collection.hidden=true;for(const x of body.children)if(x!==collection)x.hidden=false;draw();}
 function drawCollection(){collection.replaceChildren();if(kind==='all'){drawAll();return;}if(kind==='actions'){el('strong','Enviar conversão',collection);el('span',api.actionText(read()).name,collection);for(const action of ['Fazer','Capturar','Lançar'])btn(action,collection,()=>transfer(action));btn('Voltar',collection,()=>closeCollection());return;}const rows=state.conversora?.[kind]||[];page=Math.max(0,Math.min(page,Math.ceil(rows.length/3)-1));el('strong',kind==='history'?'Histórico':'Favoritos',collection);for(const [i,x] of rows.slice(page*3,page*3+3).entries()){const row=el('div',undefined,collection);row.className='converter-entry';const label=kind==='history'?x.value+' '+x.from+' = '+api.format(api.convert(x),x.precision??12,x.notation??'auto')+' '+x.to:x.category+' — '+x.from+' → '+x.to;el('span',label,row);btn('Usar',row,()=>{const next={...state.conversora,...x,precision:x.precision??12,notation:x.notation??'auto',value:kind==='favorites'?value.value:x.value};if(persist(next)){restore();closeCollection();}});btn('Excluir',row,()=>{if(!confirm('Excluir este registro?'))return;const next={...state.conversora,[kind]:rows.filter((_,j)=>j!==page*3+i)};next.page=Math.max(0,Math.min(page,Math.ceil(next[kind].length/3)-1));if(persist(next)){page=next.page;drawCollection();}});}if(!rows.length)el('p','Nenhum registro.',collection);const controls=el('div',undefined,collection);btn('‹',controls,()=>{if(persist({...read(),page:page-1})){page--;drawCollection()}}).disabled=page===0;el('span',` ${page+1}/${Math.max(1,Math.ceil(rows.length/3))} `,controls);btn('›',controls,()=>{if(persist({...read(),page:page+1})){page++;drawCollection()}}).disabled=(page+1)*3>=rows.length;btn('Voltar',controls,()=>closeCollection());}
 btn('Registrar',nav,()=>{try{if(persist(api.record(read(),'history'))){result.textContent='Registrado: '+api.format(api.convert(read()),Number(precision.value),notation.value)+' '+to.value;actionFeedback('Conversão registrada')}}catch(e){result.textContent=e.message;}});
 btn('Favoritar',nav,()=>{try{if(persist(api.record(read(),'favorites'))){result.textContent='Combinação favorita salva.';actionFeedback(result.textContent)}}catch(e){result.textContent=e.message;}});
 function drawAll(){el('strong','Conversões simultâneas',collection);el('span',value.value+' '+from.value+' — '+category.value,collection);let rows=[];try{rows=api.simultaneous(read());}catch(e){el('p',e.message,collection);}page=Math.max(0,Math.min(page,Math.ceil(rows.length/3)-1));for(const x of rows.slice(page*3,page*3+3)){const row=el('div',undefined,collection);row.className='converter-entry';el('span',x.unit+' — '+(x.error||api.format(x.value,Number(precision.value),notation.value)),row);btn('Usar',row,()=>{to.value=x.unit;if(commit())closeCollection();}).disabled=!!x.error;}const controls=el('div',undefined,collection);btn('‹',controls,()=>{if(persist({...read(),page:page-1})){page--;drawCollection()}}).disabled=page===0;el('span',` ${page+1}/${Math.max(1,Math.ceil(rows.length/3))} `,controls);btn('›',controls,()=>{if(persist({...read(),page:page+1})){page++;drawCollection()}}).disabled=(page+1)*3>=rows.length;btn('Voltar',controls,()=>closeCollection());}
 function transfer(page){if($('dialog').open)return;try{const payload=api.actionText(read());if(page==='Fazer')editor(page,{name:payload.name,date:day()});else extendedEditor(page,{...payload,...(page==='Lançar'?{minutes:0,progress:0}: {})});}catch(e){result.textContent=e.message;}}
 btn('Enviar para ações',nav,()=>{try{api.actionText(read());showCollection('actions');}catch(e){result.textContent=e.message;}});
 btn('Todas as unidades',nav,()=>showCollection('all'));
 btn('Histórico',nav,()=>showCollection('history'));btn('Favoritos',nav,()=>showCollection('favorites'));
 const header=d.querySelector('header'),controls=header.querySelector('.window-controls');
 d.interfacePlace=place;function place(g=normal){const b=mapearGeometry(g,{width:innerWidth,height:innerHeight-64,top:appHeaderBottom()},d.getBoundingClientRect(),maximized);d.style.transform='none';for(const k of ['left','top','width','height'])d.style[k]=b[k]+'px';}
 function remember(){if(d.hidden||maximized)return;const r=d.getBoundingClientRect();normal={left:r.left,top:r.top,width:r.width,height:r.height};try{localStorage.setItem(geo,JSON.stringify(normal))}catch{}}
 const max=btn('□',controls,()=>{if(!maximized)remember();maximized=!maximized;max.textContent=maximized?'❐':'□';max.setAttribute('aria-pressed',String(maximized));grip.hidden=maximized;place()});max.setAttribute('aria-label','Maximizar ou restaurar Conversora');controls.insertBefore(max,controls.lastElementChild);
 const grip=btn('↘',d,()=>{});grip.className='orc-grip';grip.setAttribute('aria-label','Redimensionar Conversora');const drag=header.onpointerdown;header.onpointerdown=e=>{if(!maximized)drag(e)};header.addEventListener('pointerup',()=>{remember();place()});
 grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const r=d.getBoundingClientRect();grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>place({left:r.left,top:r.top,width:r.width+m.clientX-e.clientX,height:r.height+m.clientY-e.clientY});grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;remember()}};
 grip.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=d.getBoundingClientRect();place({left:r.left,top:r.top,width:r.width+(e.key==='ArrowRight'?16:e.key==='ArrowLeft'?-16:0),height:r.height+(e.key==='ArrowDown'?16:e.key==='ArrowUp'?-16:0)});remember()};
 d.addEventListener('floating-restore',()=>place());window.addEventListener('resize',()=>{if(!d.hidden)place()});function restorePanel(){restore();const panel=state.conversora?.panel;if(['history','favorites','all'].includes(panel))showCollection(panel,true);else closeCollection(true);}d.addEventListener('converter-reload',restorePanel);restorePanel();place({width:560,height:490,...normal});remember();
}

// Capture after existing tool-specific geometry handlers complete.
var restoringInterface=false;
if(typeof window!=='undefined'&&typeof document!=='undefined'){
window.addEventListener('pointerup',()=>captureInterfaceWindows());
window.addEventListener('keyup',()=>captureInterfaceWindows());
window.addEventListener('pagehide',captureInterfaceWindows);
document.addEventListener('click',()=>queueMicrotask(captureInterfaceWindows));
if(!storageInvalid)restoreInterfaceWindows();
}

let vaultSession=null,vaultPending=null,sessionPassword=null;
async function prepareImportedVault(next){
 const session=storageInvalid||(typeof state!=='undefined'&&!state.orbitVault&&typeof vaultSession!=='undefined'&&!vaultSession)?await newVaultSession():await ensureVault();
 if(next.orbitVault){
  try{return await OrbitVault.unlock(next.orbitVault,sessionPassword);}catch{}
  const password=await vaultPassword('Senha do backup',false,{cancellable:true,description:'Informe a senha geral do Orbitar usada para proteger as credenciais deste arquivo, não o PIN de Ressignificar.'});
  if(password===null){const error=Error('Abertura cancelada.');error.code='ORBITAR_BACKUP_CANCELLED';throw error;}
  const imported=await OrbitVault.unlock(next.orbitVault,password);
  // Keep the current login password; re-encrypt imported credentials.
  next.orbitVault=await OrbitVault.seal(imported.keys,session.key,session.salt);
  return {...session,keys:imported.keys};
 }
 const keys=validateOrbitCredentials(next.orbitCredentials);
 next.orbitVault=await OrbitVault.seal(keys,session.key,session.salt);
 next.orbitCredentials={};return {...session,keys};
}
// Shared compact password geometry and lifecycle; callers own distinct credentials.
function passwordWindow(title,{cancellable=false,id=''}={}){
 const dialog=el('dialog',undefined,document.body);dialog.className='vault-login orbitar-password-window';if(id)dialog.id=id;
 dialog.setAttribute('aria-label',title);
 const head=el('header',undefined,dialog);head.className='orbitar-password-head';el('strong',title,head);
 const form=el('form',undefined,dialog);form.className='orbitar-password-body';form.autocomplete='off';
 const dismiss=()=>{for(const i of form.querySelectorAll('input'))i.value='';if(dialog.open)dialog.close();dialog.remove();};
 const cancel=()=>{if(cancellable)dialog.requestPasswordCancel?.();};
 if(cancellable){const x=btn('×',head,cancel);x.className='orbitar-password-close';x.setAttribute('aria-label','Fechar '+title);}
 dialog.oncancel=e=>{e.preventDefault();cancel();};
 return {dialog,form,dismiss};
}
function fitGeneralPassword(input){
 const refresh=()=>{const pin=/^[0-9]{0,8}$/.test(input.value);input.classList.toggle('orbitar-secret-pin',pin);input.classList.toggle('orbitar-secret-long',!pin);};
 input.addEventListener('input',refresh);refresh();return refresh;
}
function vaultPassword(title,creating=false,{cancellable=false,description=''}={}){return new Promise(resolve=>{
 const {dialog,form,dismiss}=passwordWindow(title,{cancellable});
 if(description)el('p',description,form);
 const i=field(form,creating?'PIN de 4 a 8 dígitos ou senha de 12+ caracteres':'Senha geral do Orbitar','password','');
 i.required=true;i.autocomplete=creating?'new-password':'current-password';fitGeneralPassword(i);
 const row=el('div',undefined,form);row.className='orbitar-password-footer';
 const submit=el('button',creating?'Criar':cancellable?'Confirmar':'Entrar',row);submit.type='submit';
 let ended=false;const finish=v=>{if(ended)return;ended=true;dismiss();resolve(v);};
 if(cancellable){dialog.requestPasswordCancel=()=>finish(null);btn('Cancelar',row,()=>finish(null));}
 const reveal=btn('Mostrar',row,()=>{i.type=i.type==='password'?'text':'password';reveal.textContent=i.type==='password'?'Mostrar':'Ocultar';});
 form.onsubmit=e=>{e.preventDefault();finish(i.value);};dialog.showModal();i.focus();
});}
async function newVaultSession(){const password=await vaultPassword('Criar senha',true);const session=await OrbitVault.create(password);sessionPassword=password;return session;}
async function ensureVault(){if(vaultSession)return vaultSession;if(vaultPending)return vaultPending;vaultPending=(async()=>{for(;;){try{if(state.orbitVault){const password=await vaultPassword('Entrar no Orbitar');vaultSession=await OrbitVault.unlock(state.orbitVault,password);sessionPassword=password;}else{vaultSession=await newVaultSession();vaultSession.keys=validateOrbitCredentials(state.orbitCredentials);const old=state.orbitCredentials;state.orbitVault=await OrbitVault.seal(vaultSession.keys,vaultSession.key,vaultSession.salt);state.orbitCredentials={};if(!save()){state.orbitVault=null;state.orbitCredentials=old;throw Error('Falha ao salvar');}}return vaultSession;}catch(e){vaultSession=null;alert('Não foi possível desbloquear ou salvar o cofre. '+e.message);}}})();try{return await vaultPending;}finally{vaultPending=null;}}
async function finishOrbitarStartup(){
 let watchdog;
 try{
  if(navigator.onLine!==false&&!document.documentElement.classList.contains('orbitar-phone')){
   const deadline=new Promise(resolve=>{watchdog=setTimeout(resolve,4500)});
   await Promise.race([(async()=>{await window.orbitarSplash?.()})(),deadline]);
  }
 }catch(e){console.warn('Abertura indisponível');}
 finally{clearTimeout(watchdog);document.querySelectorAll('.orbitar-splash').forEach(d=>d.remove())}
 dailyReminderStartupFinished=true;
 if(!storageInvalid&&!document.documentElement.classList.contains('orbitar-phone')){const unlocked=ensureVault();if(unlocked?.then)unlocked.then(()=>{syncPeriodizadora(true);if(typeof refreshDailyReminders==='function')refreshDailyReminders()}).catch(()=>{});}
}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',finishOrbitarStartup);
async function writeVault(k,v){const session=await ensureVault();const next=validateOrbitCredentials({...session.keys,[k]:v});const envelope=await OrbitVault.seal(next,session.key,session.salt);const old=state.orbitVault,legacy=state.orbitCredentials;state.orbitVault=envelope;state.orbitCredentials={};if(!save()){state.orbitVault=old;state.orbitCredentials=legacy;throw Error('Não foi possível salvar o cofre.');}session.keys=next;return true;}
const orbitSessionKeys={get:k=>vaultSession?.keys[k]||state.orbitCredentials?.[k],set:writeVault,delete:k=>writeVault(k,'')};let orbitSessionEndpoint='';if(typeof window!=='undefined'){window.orbitProviderKey=async provider=>{if(!['gemini','groq','openrouter','openai','anthropic','custom'].includes(provider))return '';if(state.orbitVault||Object.keys(state.orbitCredentials||{}).length){await ensureVault();if(!state.orbitVault)await writeVault(provider,vaultSession.keys[provider]||'');}return orbitSessionKeys.get(provider)||''};window.orbitProviderEndpoint=()=>orbitSessionEndpoint;}
if(typeof window!=='undefined'){window.orbitPetFocus=()=>state.focus?.phase==='focus';window.orbitPetRest=()=>Boolean(state.focus?.phase==='rest'&&!state.focus.paused&&validateActionPrefs(state.actionPrefs).restVisual!=='nenhum');window.orbitPetUpdate=v=>{const old=state.aiPrefs;state.aiPrefs=validateAIPrefs({...old,...v});if(!save())state.aiPrefs=old;};window.orbitAIPrefs=()=>validateAIPrefs(state.aiPrefs);window.orbitContextPreview=(question)=>{const p=validateAIPrefs(state.aiPrefs);return p.enabled&&p.context!=='off'&&p.provider!=='demo'?window.OrbitArchitecture.analyticalContext(state,question,globalThis.OrbitarTemporal):'';};}
// A autorização do cofre não é autorização geral de IA. Só o trecho confirmado
// chega aqui, sem snapshot, conversa anterior, título ou IDs.
function privateOrbitConnection(){
 const p=validateAIPrefs(state.aiPrefs);
 return {enabled:p.enabled,provider:p.provider,model:p.model,name:p.name,endpoint:p.provider==='custom'?orbitSessionEndpoint:''};
}
async function askPrivateOrbit({stage,excerpt,connection,signal}){
 const sameConnection=()=>JSON.stringify(privateOrbitConnection())===JSON.stringify(connection);
 if(!sameConnection()||!connection.enabled||openBusy||backupBusy||updateApplying)throw Error('Configuração ou arquivo em alteração. Reabra a consulta.');
 signal?.throwIfAborted();
 if(!ressignificarBridge?.isUnlocked())throw Error('Cofre privado bloqueado.');
 const apiKey=await window.orbitProviderKey(connection.provider);
 signal?.throwIfAborted();
 if(!sameConnection()||!ressignificarBridge?.isUnlocked()||openBusy||backupBusy||updateApplying)throw Error('Consulta privada encerrada.');
 // snapshot verifica a versão do cofre sem transmitir ou usar o domínio.
 ressignificarBridge.snapshot();
 return window.OrbitArchitecture.requestReflection({provider:connection.provider,model:connection.model,name:connection.name,endpoint:connection.endpoint,apiKey,stage,excerpt,signal});
}
function passwordSettingsWindow(){
 const old=$('password-settings-window');if(old?.open)return;
 const {dialog,form:f,dismiss}=passwordWindow('Senha do Orbitar',{cancellable:true,id:'password-settings-window'});
 f.classList.add('password-settings');let busy=false;
 const current=field(f,'Senha atual','password',''),next=field(f,'Nova senha','password',''),repeat=field(f,'Confirmar senha','password','');
 current.autocomplete='current-password';next.autocomplete=repeat.autocomplete='new-password';const inputs=[current,next,repeat],fits=inputs.map(i=>{i.required=true;return fitGeneralPassword(i);});
 el('p','PIN de 4 a 8 dígitos ou senha de 12 ou mais caracteres.',f).className='orbitar-password-note';
 const msg=el('p','',f);msg.setAttribute('role','status');msg.className='orbitar-password-status';
 const row=el('div',undefined,f);row.className='orbitar-password-footer';
 const submit=el('button','Salvar',row);submit.type='submit';
 const cancel=()=>{if(!busy)dismiss();};dialog.requestPasswordCancel=cancel;btn('Cancelar',row,cancel);
 const show=btn('Mostrar',row,()=>{const visible=current.type==='password';for(const i of inputs)i.type=visible?'text':'password';show.textContent=visible?'Ocultar':'Mostrar';});
 btn('Bloquear',row,()=>{if(!busy)location.reload();});
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;if(next.value!==repeat.value){msg.textContent='As senhas não coincidem.';return;}busy=true;for(const control of f.querySelectorAll('button,input'))control.disabled=true;try{
  const session=await ensureVault();await OrbitVault.unlock(state.orbitVault,current.value);const replacement=await OrbitVault.create(next.value);
  replacement.keys=session.keys;const envelope=await OrbitVault.seal(replacement.keys,replacement.key,replacement.salt);const previous=state.orbitVault;state.orbitVault=envelope;
  if(!save()){state.orbitVault=previous;throw Error('Falha ao salvar.');}
  vaultSession=replacement;sessionPassword=next.value;f.reset();for(const i of inputs)i.type='password';fits.forEach(fit=>fit());show.textContent='Mostrar';msg.textContent='Senha alterada.';
 }catch(e){msg.textContent='Não foi possível alterar a senha. Verifique os campos.';}finally{busy=false;for(const control of f.querySelectorAll('button,input'))control.disabled=false;}};
 dialog.showModal();current.focus();
}
function aiSettingsWindow(){const d=floatingWindow('ai-settings-window','Inteligência');d.querySelector('.ai-settings')?.remove();const b=el('div',undefined,d);b.className='floating-body ai-settings';const p=validateAIPrefs(state.aiPrefs);const check=(label,value)=>{const l=el('label',undefined,b),i=el('input',undefined,l);i.type='checkbox';i.checked=value;l.append(document.createTextNode(' '+label));return i;};const enabled=check('Ativar Orbit',p.enabled),provider=choice(b,'Provedor',[['demo','Demonstração'],['gemini','Gemini'],['groq','Groq'],['openrouter','OpenRouter'],['openai','OpenAI'],['anthropic','Anthropic'],['custom','Personalizado'],['local','IA do navegador']],p.provider),model=field(b,'Modelo','text',p.model),voice=check('Voz automática',p.voice),context=choice(b,'Contexto',[['off','Desativado'],['manual','Manual'],['session','Sessão']],p.context);model.maxLength=120;const key=field(b,'Chave API','password',vaultSession?.keys[p.provider]||'');const endpoint=field(b,'Endpoint HTTPS personalizado (sessão)','text',orbitSessionEndpoint);key.autocomplete='off';const privacy=el('p','As chaves são protegidas por senha mestra no cofre AES-256-GCM. Backups podem incluir o cofre criptografado conforme a preferência de Privacidade, nunca as chaves em texto aberto. O navegador envia mensagens ao provedor selecionado; não há proteção de servidor. Use uma chave dedicada e limitada.',b);const msg=el('p','',b);msg.setAttribute('role','status');const list=el('select',undefined,b);list.setAttribute('aria-label','Modelos disponíveis');list.hidden=true;list.onchange=()=>{if(list.value)model.value=list.value;};let revision=0;const clearModels=()=>{revision++;list.hidden=true;list.replaceChildren();};const discover=btn('Modelos',b,async()=>{const seq=++revision;list.hidden=true;msg.textContent='Consultando modelos…';try{const items=await window.OrbitArchitecture.geminiModels(key.value.trim());if(seq!==revision)return;list.replaceChildren();el('option','Selecione um modelo',list).value='';for(const m of items)el('option',m.label+' — '+m.id,list).value=m.id;list.hidden=!items.length;list.value=model.value;msg.textContent=items.length?items.length+' modelos de conversa (filtro conservador). Clique em Testar para confirmar acesso e compatibilidade. Gratuidade não garantida.':'Nenhum modelo estável de conversa encontrado. Você pode informar um modelo manualmente e testar.';}catch(e){if(seq===revision)msg.textContent=e.message;}});const localButton=btn('Preparar IA local',b,async()=>{msg.textContent='Verificando modelo integrado…';try{msg.textContent='IA local: '+await window.OrbitArchitecture.prepareLocal();}catch(e){msg.textContent=e.message;}});const sync=()=>{localButton.hidden=provider.value!=='local';key.parentElement.hidden=provider.value==='local';discover.hidden=provider.value!=='gemini';endpoint.parentElement.hidden=provider.value!=='custom';};provider.addEventListener('change',()=>{clearModels();key.value=vaultSession?.keys[provider.value]||'';model.value='';msg.textContent='';sync();});key.addEventListener('input',clearModels);sync();for(const node of [key.parentElement,endpoint.parentElement,discover,list,msg,localButton])b.insertBefore(node,voice.parentElement);const name=field(b,'Nome','text',p.name);name.maxLength=32;const range=(label,key,min,max,step)=>{const i=field(b,label,'number',p[key]);i.min=min;i.max=max;i.step=step;return i;};const motion=range('Movimentos (%)','motion',0,100,1),expression=range('Expressões (%)','expression',0,100,1),rate=range('Velocidade da fala','rate',0.6,1.5,0.1),frequency=range('Frequência das reações (%)','frequency',0,100,1),idle=range('Repouso (segundos)','idle',5,600,1);const restore=btn('Restaurar',b,()=>{const d=validateAIPrefs();for(const [k,i] of Object.entries({name,motion,expression,rate,frequency,idle}))i.value=d[k];});const testButton=btn('Testar',b,async()=>{msg.textContent='Testando…';try{await window.OrbitArchitecture.request({provider:provider.value,model:model.value,apiKey:key.value.trim(),endpoint:endpoint.value.trim(),messages:[{role:'user',text:'Responda apenas OK.'}],allowed:['neutro']});msg.textContent='Resposta de teste recebida.';}catch(e){msg.textContent=e.message;}});b.insertBefore(testButton,voice.parentElement);const forget=btn('Esquecer',b,async()=>{try{await orbitSessionKeys.delete(provider.value);key.value='';msg.textContent='Chave removida.';}catch(e){msg.textContent=e.message;}});const saveButton=btn('Salvar',b,async()=>{const old=state.aiPrefs;state.aiPrefs=validateAIPrefs({enabled:enabled.checked,provider:provider.value,model:model.value,voice:voice.checked,context:context.value,name:name.value,motion:motion.valueAsNumber,expression:expression.valueAsNumber,rate:rate.valueAsNumber,frequency:frequency.valueAsNumber,idle:idle.valueAsNumber});if(Object.keys(state.orbitCredentials||{}).length){try{await ensureVault();await writeVault(provider.value,key.value.trim()||vaultSession.keys[provider.value]||'');}catch(e){state.aiPrefs=old;msg.textContent=e.message;return;}}if(!save()){state.aiPrefs=old;msg.textContent='Não foi possível salvar.';return;}if(typeof window!=='undefined')window.dispatchEvent(new Event('orbit-prefs'));try{if(['gemini','groq','openrouter','openai','anthropic','custom'].includes(provider.value)){if(state.orbitVault&&!vaultSession)throw Error('Desbloqueie o cofre antes de alterar chaves.');if(key.value.trim()||vaultSession)await orbitSessionKeys.set(provider.value,key.value.trim());}}catch(e){msg.textContent=e.message;return;}orbitSessionEndpoint=endpoint.value.trim();msg.textContent='Configuração salva.';});const section=(title,nodes)=>{const group=el('fieldset',undefined,b);group.className='ai-group';el('legend',title,group);for(const node of nodes)group.append(node);return group;};
const connection=section('Conexão',[enabled.parentElement,provider.parentElement,key.parentElement,endpoint.parentElement,model.parentElement,discover,list,localButton,testButton,forget,msg,privacy]);connection.classList.add('ai-connection');
const preferences=section('Preferências',[voice.parentElement,context.parentElement,name.parentElement,motion.parentElement,expression.parentElement,rate.parentElement,frequency.parentElement,idle.parentElement,restore]);preferences.classList.add('ai-preferences');
for(const i of [enabled,voice])i.parentElement.classList.add('ai-check');
for(const node of [enabled.parentElement,provider.parentElement,key.parentElement,endpoint.parentElement,model.parentElement,list,msg,privacy,voice.parentElement,context.parentElement,name.parentElement])node.classList.add('ai-wide');
privacy.classList.add('ai-privacy');msg.classList.add('ai-status');const footer=el('div',undefined,b);footer.className='ai-footer';footer.append(saveButton);const tabs=el('div',undefined,b);tabs.className='ai-tabs';b.prepend(tabs);const show=(which)=>{b.dataset.panel=which;for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.panel===which));};for(const [id,label] of [['connection','Conexão'],['preferences','Preferências']]){const button=btn(label,tabs,()=>show(id));button.dataset.panel=id;}show('connection');}

// Compact NetReviews: uses the existing collector and persisted history.
function mountNetReviewsCompact(){const host=document.querySelector('.header-tools');if(!host)return;const b=btn('',host,()=>panel.hidden?open():close());const orbit=host.querySelector('.orbit-launch');if(orbit)host.insertBefore(b,orbit);b.id='nr-compact-toggle';b.title='NetReviews';b.setAttribute('aria-label','NetReviews');b.setAttribute('aria-expanded','false');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19h18M5 15l5-6 4 3 5-8"/></svg>';const panel=el('div',undefined,document.body);panel.id='nr-compact';panel.hidden=true;const score=el('div','—',panel);score.className='nr-compact-score';const full=btn('NetReviews',panel,()=>{const w=$('netreviews-window');if(w)w.classList.remove('nr-compact-collector');openNetReviews();close(false);});let owned=false;function place(){const r=b.getBoundingClientRect();panel.style.left=Math.max(0,Math.min(innerWidth-120,r.right-120))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-120,r.bottom+6))+'px';}function open(){panel.hidden=false;b.setAttribute('aria-expanded','true');place();const w=$('netreviews-window');owned=!w||w.hidden;if(owned){openNetReviews();$('netreviews-window').classList.add('nr-compact-collector');b.focus();}const records=state.netreviews?.records||[];const n=OrbitarNetReviews.computeScore(records.slice(-OrbitarNetReviews.DEFAULT_ENDPOINTS.length));score.textContent=n?n.score.toLocaleString('pt-BR'):'—';}function close(stop=true){panel.hidden=true;b.setAttribute('aria-expanded','false');const w=$('netreviews-window');if(w&&owned&&stop&&w.classList.contains('nr-compact-collector')){w.classList.remove('nr-compact-collector');setFloatingState(w,'closed');}owned=false;}document.addEventListener('nr-measurement',e=>{score.textContent=e.detail.score.toLocaleString('pt-BR');});document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!b.contains(e.target))close();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){close();b.focus();}});window.addEventListener('resize',place);}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',mountNetReviewsCompact);

// Periodizadora: uma grade é a fonte das próximas ocorrências, nunca de XP.
function periodState(){return OrbitarPeriodizadora.validate(state.periodizadora,state.tags.map(t=>t.id))}
function periodCommit(value,{quiet=false,now=Date.now()}={}){
 const old=state.periodizadora,records=state.records,focus=state.focus;
 try{
  const next=OrbitarPeriodizadora.validate(value,state.tags.map(t=>t.id));
  const projected=OrbitarPeriodizadora.reconcile(next,records,now);
  if(JSON.stringify(next)===JSON.stringify(old)&&JSON.stringify(projected)===JSON.stringify(records))return true;
  state.periodizadora=next;state.records=projected;
  if(focus?.link&&!projected.some(r=>r.id===focus.link))state.focus={...focus,link:''};
  if(!save())throw Error('Não foi possível salvar a grade.');
 }catch(e){state.periodizadora=old;state.records=records;state.focus=focus;if(!quiet)actionFeedback(e.message,'error');return false}
 // A falha de uma visualização não desfaz uma gravação já confirmada.
 try{refreshCommittedViews({background:quiet});if(!quiet)actionFeedback('Grade salva.');}catch{}
 return true;
}
var periodLastDay='';
function syncPeriodizadora(force=false){
 if(!state.periodizadora||storageInvalid||!dailyReminderStartupFinished||!vaultSession)return;
 const today=day();if(!force&&today===periodLastDay)return;
 if(periodCommit(state.periodizadora,{quiet:true}))periodLastDay=today;
}
function openPeriodizadora(){
 recordToolOpening('Periodizadora');
 const d=floatingWindow('periodizadora-window','Periodizadora');
 if(d.querySelector('.period-body'))return;
 const P=OrbitarPeriodizadora,body=el('div',undefined,d);body.className='period-body';
 let gradeId='',anchor=day(),page=0,periodMode='grade';
 const toolbar=el('div',undefined,body);toolbar.className='period-toolbar';
 const selector=el('select',undefined,toolbar);selector.setAttribute('aria-label','Grade semanal');
 btn('Nova grade',toolbar,()=>gradeEditor());
 const edit=btn('Editar',toolbar,()=>gradeEditor(grade()));
 const copy=btn('Duplicar',toolbar,()=>gradeEditor(grade(),true));
 const suspend=btn('Suspender',toolbar,()=>{const g=grade();if(g)replaceGrade({...g,active:!g.active})});
 const remove=btn('Excluir',toolbar,()=>{const g=grade();if(!g||!confirmRecordDelete('Excluir esta grade? Sessões registradas e ocorrências em andamento serão preservadas.'))return;const data=periodState();if(periodCommit({...data,grades:data.grades.filter(x=>x.id!==g.id)})){gradeId='';page=0;draw()}});
 const nav=el('div',undefined,body);nav.className='period-toolbar period-week-nav';
 const gradeMode=btn('Grade',nav,()=>{periodMode='grade';page=0;draw()});gradeMode.className='period-mode';
 const weekMode=btn('Semana',nav,()=>{periodMode='week';page=0;draw()});weekMode.className='period-mode';
 const weekPrev=btn('←',nav,()=>shift(-7));weekPrev.setAttribute('aria-label','Semana anterior');
 const todayButton=btn('Hoje',nav,()=>{anchor=day();page=0;draw()});
 const weekTitle=el('strong','',nav);
 const weekNext=btn('→',nav,()=>shift(7));weekNext.setAttribute('aria-label','Próxima semana');
 const add=btn('Adicionar',nav,()=>slotEditor(null,anchor));
 const print=btn('Imprimir',nav,printWeek);
 const summary=el('p','',body);summary.className='period-summary';summary.setAttribute('aria-live','polite');
 const grid=el('div',undefined,body);grid.className='period-grid-host';
 const footer=el('div',undefined,body);footer.className='period-footer';
 const prev=btn('Anterior',footer,()=>{page=Math.max(0,page-1);draw()});
 const count=el('span','',footer);count.setAttribute('aria-live','polite');
 const next=btn('Próximo',footer,()=>{page++;draw()});
 const details=el('p','',body);details.className='period-legend';
 const weekdayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
 const fullDays=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
 const grade=()=>periodState().grades.find(g=>g.id===gradeId);
 const selectedWeek=()=>P.week(anchor,validatePreferences(state.preferences).week);
 const shift=n=>{anchor=P.move(anchor,n);page=0;draw()};
 const perPage=()=>Math.max(1,Math.min(5,Math.floor((innerHeight-appHeaderBottom()-300)/57)));
 function revealSlot(id){
  periodMode='grade';const g=grade(),dates=selectedWeek();
  const positions=dates.map(k=>P.templateEntries(g,k).findIndex(e=>e.slotId===id)).filter(i=>i>=0);
  page=positions.length?Math.floor(Math.min(...positions)/perPage()):0;draw();
 }
 selector.onchange=()=>{gradeId=selector.value;page=0;draw()};
 function replaceGrade(g){
  const data=periodState(),exists=data.grades.some(x=>x.id===g.id);
  if(!periodCommit({...data,grades:exists?data.grades.map(x=>x.id===g.id?g:x):[...data.grades,g]}))return false;
  gradeId=g.id;page=0;draw();return true;
 }
 function form(title){
  const modal=$('dialog');modal.replaceChildren();el('h2',title,modal);
  const f=el('form',undefined,modal);f.className='compact-editor period-form';
  const error=el('p','',f);error.className='period-error';error.setAttribute('role','alert');
  return {modal,f,error};
 }
 function formButtons(f,modal){const row=el('div',undefined,f);row.className='editor-buttons';el('button','Salvar',row).type='submit';btn('Cancelar',row,()=>modal.close());return row}
 function gradeEditor(g=null,duplicate=false,afterSave=null){
  const {modal,f,error}=form(duplicate?'Duplicar grade':g?'Editar grade':'Nova grade');
  const n=field(f,'Nome','text',g?(g.name+(duplicate?' — cópia':'')):'');n.required=true;n.maxLength=100;
  const range=el('div',undefined,f);range.className='period-fields';
  const from=field(range,'Vigência a partir de','date',g?.from||day()),until=field(range,'Até (opcional)','date',g?.until||'');from.required=true;
  formButtons(f,modal);
  f.onsubmit=e=>{e.preventDefault();try{
   const fresh=g&&!duplicate?periodState().grades.find(x=>x.id===g.id):g;
   if(g&&!fresh)throw Error('A grade não existe mais.');
   const value={id:g&&!duplicate?g.id:crypto.randomUUID(),name:n.value,from:from.value,until:until.value,active:duplicate?false:g?.active??true,skip:duplicate?[]:fresh?.skip||[],slots:duplicate?fresh.slots.map(s=>({...s,id:crypto.randomUUID()})):fresh?.slots||[]};
   P.validate({grades:[value],excluded:[]});if(replaceGrade(value)){modal.close();if(afterSave)afterSave();}else error.textContent='Não foi possível salvar.';
  }catch(err){error.textContent=err.message}};
  if(duplicate)el('p','A cópia começa suspensa para não duplicar compromissos.',f).className='muted';
  modal.showModal();
 }
 function slotEditor(s=null,k=anchor,reflection=false){
  const g=grade();if(!g)return;
  const {modal,f,error}=form(s?'Editar atividade':'Nova atividade');
  const n=field(f,'Nome','text',s?.name||(reflection?'Reflexão':''));n.required=true;n.maxLength=100;
  const kind=choice(f,'Tipo',[['activity','Atividade'],['break','Intervalo']],s?.kind||'activity');
  const range=el('div',undefined,f);range.className='period-fields';
  const start=field(range,'Horário de início','time',s?.start||(reflection?'':'19:00')),end=field(range,'Horário de término','time',s?.end||(reflection?'':'19:40'));start.required=end.required=true;
  const length=el('p','',f);length.className='period-summary';
  function updateLength(){try{const t=P.interval({start:start.value,end:end.value},k);length.textContent=t.end>t.start?'Duração: '+duration(t.end-t.start)+(end.value<start.value?' · termina no dia seguinte':''):'Informe horários diferentes.'}catch{length.textContent='Informe horários válidos.'}}
  start.oninput=end.oninput=updateLength;updateLength();
  const days=el('fieldset',undefined,f);el('legend','Repetir nos dias',days);const boxes=el('div',undefined,days);boxes.className='period-days';
  const checks=regionalWeek().map(i=>{const label=el('label',undefined,boxes),c=el('input',undefined,label);c.type='checkbox';c.value=i;c.checked=(s?.days||(reflection?[]:[P.weekday(k)])).includes(i);el('span',weekdayNames[i],label);return c});
  const alarm=choice(f,'Lembrete',[['','Sem alerta no sistema'],['0','No início'],['5','5 min antes'],['10','10 min antes'],['15','15 min antes'],['30','30 min antes'],['60','1 hora antes']],s?.alert==null?'':String(s.alert));
  const tags=tagPicker(f,s?.tagIds||[]);
  const buttons=formButtons(f,modal);
  if(s)btn('Excluir',buttons,()=>{if(!confirmRecordDelete('Excluir esta atividade de toda a grade?'))return;const fresh=periodState().grades.find(x=>x.id===g.id);if(fresh&&replaceGrade({...fresh,slots:fresh.slots.filter(x=>x.id!==s.id)}))modal.close()});
  f.onsubmit=e=>{e.preventDefault();try{
   const fresh=periodState().grades.find(x=>x.id===g.id);if(!fresh)throw Error('A grade não existe mais.');
   if(start.value===end.value)throw Error('Início e término devem ser diferentes.');
   const indexes=checks.filter(x=>x.checked).map(x=>Number(x.value));if(!indexes.length)throw Error('Selecione pelo menos um dia da semana.');
   const slot={id:s?.id||crypto.randomUUID(),name:n.value,kind:kind.value,start:start.value,end:end.value,days:indexes,tagIds:tags(),alert:alarm.value===''?null:Number(alarm.value)};
   const value={...fresh,slots:s?fresh.slots.map(x=>x.id===s.id?slot:x):[...fresh.slots,slot]};
   P.validate({grades:[value],excluded:[]});if(replaceGrade(value)){modal.close();revealSlot(slot.id);}else error.textContent='Não foi possível salvar.';
  }catch(err){error.textContent=err.message}};modal.showModal();
 }
 function dayEditor(k){
  const g=grade();if(!g)return;
  const modal=$('dialog');modal.replaceChildren();el('h2',fullDays[P.weekday(k)]+(periodMode==='week'?' · '+regionalDate(k):''),modal);
  const controls=el('div',undefined,modal);controls.className='period-day-actions';
  btn('Adicionar atividade',controls,()=>{modal.close();slotEditor(null,k)});
  if(periodMode==='week'){btn(g.skip.includes(k)?'Reativar dia':'Suspender dia',controls,()=>{const fresh=grade();if(!fresh)return;const skip=fresh.skip.includes(k)?fresh.skip.filter(x=>x!==k):[...fresh.skip,k];if(replaceGrade({...fresh,skip}))modal.close()});
  const excluded=periodState().excluded.filter(id=>g.slots.some(s=>P.key(s,k)===id));
  if(excluded.length)btn('Restaurar ocorrências',controls,()=>{const data=periodState();if(periodCommit({...data,excluded:data.excluded.filter(id=>!excluded.includes(id))})){modal.close();draw()}});}
  const target=choice(modal,'Copiar atividades deste dia para',regionalWeek().filter(i=>i!==P.weekday(k)).map(i=>[String(i),fullDays[i]]));
  btn('Copiar',modal,()=>{const fresh=grade();if(!fresh)return;const from=P.weekday(k),to=Number(target.value);if(replaceGrade({...fresh,slots:fresh.slots.map(s=>s.days.includes(from)?{...s,days:[...new Set([...s.days,to])]}:s)}))modal.close()});
  btn('Fechar',modal,()=>modal.close());modal.showModal();
 }
 function inspect(e){
  const g=grade(),slot=g?.slots.find(s=>s.id===e.slotId);if(!slot)return;
  const modal=$('dialog');modal.replaceChildren();el('h2',slot.name,modal);
  el('p',(periodMode==='grade'?fullDays[P.weekday(e.date)]:regionalDate(e.date))+' · '+regionalClock(slot.start)+' — '+regionalClock(slot.end)+(slot.end<slot.start?' (+1 dia)':''),modal);
  el('p',slot.kind==='break'?'Intervalo · não gera ação nem XP':'Atividade · '+duration(periodMode==='grade'?P.nominalDuration(e):e.end-e.start),modal);
  const record=periodMode==='week'?state.records.find(r=>r.id===e.id):null;if(record){
   const status=orbitStatusOptions().find(x=>x[0]===orbitCardStatus(record,e.date,state.records))?.[1]||'Pendente';
   el('p','Agendar · '+status,modal);
  }
  const buttons=el('div',undefined,modal);buttons.className='period-day-actions';
  btn('Editar recorrência',buttons,()=>{modal.close();slotEditor(slot,e.date)});
  if(record)btn('Ir para',buttons,()=>{modal.close();setFloatingState(d,'closed');openOrbitalControl(record,e.date)});
  btn('Fechar',buttons,()=>modal.close());modal.showModal();
 }
 function draw(){
  const data=periodState();if(!data.grades.some(g=>g.id===gradeId))gradeId=data.grades[0]?.id||'';
  selector.replaceChildren();if(!data.grades.length)el('option','Nenhuma grade',selector).value='';for(const g of data.grades)el('option',g.name+(g.active?'':' · suspensa'),selector).value=g.id;selector.value=gradeId;
  const g=grade(),dates=selectedWeek(),template=periodMode==='grade',days=dates.map(k=>template?P.templateEntries(g,k):P.entries(data,k,{gradeId})),bad=template?P.templateConflicts(g,dates):P.conflicts(data,dates);
  for(const b of [edit,copy,suspend,remove,add,print])b.disabled=!g;suspend.textContent=g?.active?'Suspender':'Reativar';
  gradeMode.setAttribute('aria-pressed',String(template));weekMode.setAttribute('aria-pressed',String(!template));
  for(const b of [weekPrev,todayButton,weekNext])b.hidden=template;
  weekTitle.textContent=template?'Modelo semanal':regionalDate(dates[0])+' — '+regionalDate(dates[6]);
  grid.replaceChildren();
  if(!g){summary.textContent='Crie uma grade para começar.';details.textContent='';count.textContent='0 / 0';prev.disabled=next.disabled=true;return}
  const all=days.flat(),planned=all.filter(e=>e.kind==='activity').reduce((n,e)=>n+(template?P.nominalDuration(e):e.end-e.start),0);
  const actual=P.summary(state.records,dates[0],dates[6],gradeId).actualMs;
  const collisionCount=all.filter(x=>bad.has(x.id)).length;
  summary.textContent=(g.active?'':'Grade suspensa · ')+all.filter(x=>x.kind==='activity').length+' atividade(s) · '+(template?'Carga semanal: ':'Programado: ')+duration(planned)+(template?'':' · Realizado: '+duration(actual))+' · '+collisionCount+' com conflito';
  const limit=perPage();
  const pages=Math.max(1,Math.ceil(Math.max(...days.map(a=>a.length))/limit));page=Math.min(page,pages-1);
  const table=el('table',undefined,grid);table.className='period-grid';const head=el('thead',undefined,table),hr=el('tr',undefined,head);
  dates.forEach(k=>{const th=el('th',undefined,hr);th.scope='col';const b=btn(weekdayNames[P.weekday(k)]+(template?'':' '+regionalDate(k,validatePreferences(state.preferences),{precision:'short'})),th,()=>dayEditor(k));b.title=fullDays[P.weekday(k)]+' — opções do dia';if(!template&&k===day())b.classList.add('period-today');if(!template&&g.skip.includes(k)){b.classList.add('period-skipped');b.title+=' · suspenso'}});
  const tbody=el('tbody',undefined,table);
  const visible=Math.min(limit,Math.max(1,Math.max(...days.map(a=>a.length))-page*limit));
  for(let i=0;i<visible;i++){const tr=el('tr',undefined,tbody);days.forEach((rows,j)=>{const td=el('td',undefined,tr),e=rows[page*limit+i];if(!e){if(i===0&&page===0)el('span',!template&&g.skip.includes(dates[j])?'Suspenso':'—',td).className='period-empty';return}
   const b=btn('',td,()=>inspect(e));b.className='period-slot';b.classList.toggle('period-break',e.kind==='break');b.classList.toggle('period-conflict',bad.has(e.id));const clock=regionalClock(e.startClock)+'–'+regionalClock(e.endClock)+(e.endClock<e.startClock?' +1':'');el('small',clock,b);el('strong',e.name,b);b.title=clock+' · '+e.name+(bad.has(e.id)?' · conflito de horários':'');b.setAttribute('aria-label',b.title);
   const tag=state.tags.find(t=>e.tagIds.includes(t.id));if(tag)b.style.setProperty('--period-tag',tag.color);
  })}
  count.textContent=(page+1)+' / '+pages;prev.disabled=page===0;next.disabled=page>=pages-1;
  details.textContent=template?'Vigência: '+regionalDate(g.from)+(g.until?' até '+regionalDate(g.until):' · sem término')+' · Grade exibe todos os horários recorrentes. Use Semana para as ocorrências datadas.':'Clique no dia para opções; na atividade para editar ou abrir a ficha. Horários sobrepostos entre grades ativas são sinalizados.';
 }
 function printWeek(){
  const g=grade();if(!g)return;const dates=selectedWeek(),data=periodState(),template=periodMode==='grade';
  const sheet=el('section',undefined,document.body);sheet.className='report-print-sheet';
  el('h1',g.name+' — Periodizadora',sheet);el('p',(template?'Grade semanal · Vigência: '+regionalDate(g.from)+(g.until?' até '+regionalDate(g.until):' · sem término'):regionalDate(dates[0])+' — '+regionalDate(dates[6]))+(g.active?'':' · suspensa'),sheet);
  for(const k of dates){el('h2',fullDays[P.weekday(k)]+(template?'':' · '+regionalDate(k)),sheet);const rows=template?P.templateEntries(g,k):P.entries(data,k,{gradeId});if(!rows.length)el('p',!template&&g.skip.includes(k)?'Dia suspenso':'Sem atividades',sheet);for(const e of rows)el('p',regionalClock(e.startClock)+' — '+regionalClock(e.endClock)+(e.endClock<e.startClock?' (+1 dia)':'')+' · '+e.name+(e.kind==='break'?' (intervalo)':''),sheet)}
  document.body.classList.add('printing-data-report');try{window.print()}finally{document.body.classList.remove('printing-data-report');sheet.remove()}
 }
 function place(g){const w=Math.min(innerWidth-24,Math.max(520,g?.width||1000)),left=Math.max(8,Math.min(innerWidth-w-8,g?.left??(innerWidth-w)/2));d.style.width=w+'px';d.style.transform='none';d.style.left=left+'px';d.style.top=Math.max(appHeaderBottom()+8,Math.min(g?.top??appHeaderBottom()+16,innerHeight-d.offsetHeight-8))+'px';}
 d.ressignificarResource=(mode,ref)=>{
  if($('dialog').open)return false;
  const data=periodState();
  if(ref){const g=data.grades.find(x=>x.id===ref.containerId);if(!g||mode==='open'&&ref.itemId&&!g.slots.some(x=>x.id===ref.itemId))return false;gradeId=g.id;page=0;periodMode='grade';draw();}
  if(mode==='new'){if(grade())slotEditor(null,anchor,true);else gradeEditor(null,false,()=>slotEditor(null,anchor,true));}
  else if(ref?.itemId)revealSlot(ref.itemId);
  return true;
 };
 d.interfacePlace=place;d.refreshRegional=()=>{draw();place()};d.refreshPeriod=()=>{if(!d.hidden){draw();place()}};
 d.addEventListener('period-reload',()=>{gradeId='';anchor=day();page=0;periodMode='grade';draw();place()});
 d.addEventListener('floating-restore',()=>{draw();place()});
 window.addEventListener('resize',()=>{if(!d.hidden){draw();place()}});
 const max=toolMaxButton(d,()=>{const expanded=max.getAttribute('aria-pressed')==='true';max.setAttribute('aria-pressed',String(!expanded));max.textContent=expanded?'□':'❐';place({width:expanded?1000:innerWidth-24});});
 draw();place();
}
